"""npm run build && python tests/frontier-field.py [--evidence /tmp/trails].

Fork a real two-player siege at t=56. Only the defender's intervention
changes across the three runs. The server clock replaces waiting. Commands,
authentication, observation and recovery all use the shipped browser client.
"""
import argparse
import json
import sqlite3
from subprocess import run
from time import monotonic
from pathlib import Path
from shutil import copyfile, which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, qualify, server


def test_field(browser, tmp, out):
    errors, log = [], []
    contexts = [browser.new_context(viewport={'width': 1280, 'height': 720}) for _ in range(2)]
    branch = 'shared'

    def tick(t):
        clock = tmp/'next'
        clock.write_text(str(1000000+t))
        clock.replace(tmp/'clock')

    def snapshot(name):
        with sqlite3.connect(tmp/'region.db') as db:
            world = json.loads(db.execute('SELECT data FROM region').fetchone()[0])
        if out:
            # Export only simulation state, excluding session hashes and receipts.
            (out/(name+'.json')).write_text(json.dumps(world, indent=1))
        return world['nodes'][2]

    def capture(page, name):
        if out:
            page.screenshot(path=out/(name+'.png'))

    def record_walk(page):
        page.locator('[data-replay]').click()
        if not out or not which('ffmpeg'):
            return
        # Sample the actual Chromium viewport during a replay. No orders or
        # state changes are needed. Frame duration includes capture latency.
        frames=[]
        start=monotonic()
        while monotonic()-start<5.3:
            at=monotonic()-start
            path=tmp/f'frame-{len(frames):04}.jpg'
            page.screenshot(path=path,quality=89,type='jpeg')
            frames.append((at,path))
            page.wait_for_timeout(35)
        sequence=tmp/'sequence.txt'
        sequence.write_text(''.join(f"file '{path.name}'\nduration {t1-t0:.5f}\n"
                                   for (t0,path),(t1,_) in zip(frames,frames[1:]))+
                            f"file '{frames[-1][1].name}'\n")
        run(['ffmpeg','-v','error','-y','-f','concat','-i',sequence,'-vf','fps=24',
             '-pix_fmt','yuv420p','-threads','2','-c:v','libx264','-movflags','+faststart',
             out/'scout.mp4'],check=True)

    def watch(response):
        if response.url.endswith(('/api/order','/api/join')):
            cmd=response.request.post_data_json
            cmd.pop('key', None)
            data=response.json()
            assert response.ok, (cmd,data)
            log.append({'branch':branch,'time':data['tick'],'player':data['me']['id'],
                        'command':cmd or {'type':'join'}})

    for ctx in contexts:
        ctx.on('response',watch)
        ctx.set_default_timeout(15000)

    def clients():
        return [frontier(ctx,port,errors) for ctx in contexts]

    def take_site(page):
        control(page,'site:3').click()
        return order(page,'claim')

    def wait_guards(page,count):
        expect(control(page,'site:3').locator('span')).to_contain_text(str(count),timeout=12000)

    tick(0)
    with server(tmp) as port:
        attacker,defender=clients()
        one=qualify(attacker,4)
        two=qualify(defender,3)
        assert one['id']!=two['id']
        tick(45)
        take_site(attacker)
        state=take_site(attacker)
        assert sum(r['to']==3 and r['type']=='claim' for r in state['routes'])==2
        tick(56)
        wait_guards(defender,1)
        capture(defender,'01-siege')
        attacker.close()
        defender.close()

    before=snapshot('checkpoint')
    assert before['guard']==1 and before['owner']==two['id']
    assert before['siegeUntil']>56
    for branch,steps,add,cost in [('unattended',[],0,0),('moss',[1,2,3,6],3,3),('root',[4,5,6],5,6)]:
        scenario=tmp/branch
        scenario.mkdir()
        copyfile(tmp/'region.db',scenario/'region.db')
        # The same two contexts retain their cookies after every restart.
        (scenario/'clock').symlink_to(tmp/'clock')
        tick(56)
        with server(scenario,port):
            attacker,defender=clients()
            wait_guards(defender,1)
            if steps:
                control(defender,'field:3').first.click()
                expect(control(defender,'teach')).to_be_disabled()
                capture(defender,branch+'-begin')
                for i,step in enumerate(steps):
                    if branch=='root':
                        with defender.expect_response(lambda r: r.url.endswith('/api/order')) as result:
                            defender.keyboard.press(['s','d','w'][i])
                        state=result.value.json()
                        expect(defender.locator('#f-connection')).to_have_text('Connected')
                    else:
                        state=order(defender,'scout:'+str(step))
                    n=next(n for n in state['nodes'] if n['id']==3)
                    assert n['detour']['path']==[0]+steps[:i+1]
                    if out:
                        defender.wait_for_timeout(575)
                        capture(defender,branch+'-step'+str(i+1))
                expect(control(defender,'teach')).to_be_enabled()
                stock=state['me']['stock']
                taught=order(defender,'teach')
                nest=next(n for n in taught['nodes'] if n['id']==3)
                assert nest['detour']['taught'] and nest['detour']['uses']==1
                assert taught['me']['stock']==stock-cost
                assert nest['guard']==1+add
                if out:
                    defender.wait_for_timeout(950)
                    capture(defender,branch+'-relief')
                expect(defender.locator('.ff-status')).to_contain_text('Trail taught')
            defender.close()
            tick(90)
            next_attack=take_site(attacker)
            target=next(n for n in next_attack['nodes'] if n['id']==3)
            assert 'detour' not in target, 'Opponent learned the private scout path'
            tick(101)
            held=branch=='root'
            expected=two['name'] if held else 'Yours'
            expect(control(attacker,'site:3')).to_contain_text(expected,timeout=12000)
            capture(attacker,branch+'-result')
            attacker.close()
        with server(scenario,port):
            attacker,defender=clients()
            expect(control(attacker,'site:3')).to_contain_text(expected)
            expect(control(defender,'site:3')).to_contain_text('Yours' if held else one['name'])
            expect(defender.locator('#f-who')).to_have_text(two['name'])
            if held:
                control(defender,'field:3').first.click()
                expect(defender.locator('.ff-path')).to_have_text('Nest → Pebbles → Root → Stores')
                expect(defender.locator('.ff-saved')).to_contain_text('1')
                capture(defender,'root-reconnected')
                count=len(log)
                record_walk(defender)
                assert len(log)==count, 'Replay posted a command'
                control(defender,'fieldBack').click()
                # Outpost orders are independent of the scout. Toggle while
                # time is stopped, after establishing the matched result.
                assert order(defender,'outpost:on')['me']['outpost']
                assert not order(defender,'outpost:off')['me']['outpost']
            attacker.close()
            defender.close()
        with sqlite3.connect(scenario/'region.db') as db:
            saved=json.loads(db.execute('SELECT data FROM region').fetchone()[0])
        if out:
            (out/(branch+'-save.json')).write_text(json.dumps(saved,indent=1))
        n=saved['nodes'][2]
        assert n['owner']==(two['id'] if held else one['id'])
        if held:
            assert n['detour']['path']==[0]+steps and n['detour']['taught']
        else:
            assert not n.get('detour')
        if held:
            # Let a second autonomous trip run while the defender is away.
            tick(135)
            with server(scenario,port):
                attacker=frontier(contexts[0],port,errors)
                wait_guards(attacker,6)
                attacker.close()
            with sqlite3.connect(scenario/'region.db') as db:
                away=json.loads(db.execute('SELECT data FROM region').fetchone()[0])
            assert away['nodes'][2]['detour']['uses']==2
            if out:
                (out/'root-away.json').write_text(json.dumps(away,indent=1))
        print(branch,'guards before last assault',1+add,'owner after restart',n['owner'],flush=True)
    if out:
        (out/'commands.json').write_text(json.dumps(log,indent=1))
    assert not errors, errors
    for ctx in contexts:
        ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--evidence',type=Path)
    out=parser.parse_args().evidence
    if out:
        out.mkdir(exist_ok=True,parents=True)
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        test_field(browser,Path(folder),out)
        browser.close()
