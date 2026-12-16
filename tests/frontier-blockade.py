"""Two profiles contest one taught trail across a loss and two restarts.
After building run python3 tests/frontier-blockade.py [--screenshots DIR] [--evidence DIR].
"""
from argparse import ArgumentParser
from base64 import b64decode
from contextlib import contextmanager
import json
import sqlite3
from subprocess import run
from time import time
from pathlib import Path
from shutil import copyfile, which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, server


def play(browser, tmp, shots, evidence):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1280, 'height': 780}) for _ in range(2)]

    branch = 'shared'
    commands, outcomes, clips, sequence = [], [], [], []

    def watch(response):
        if not response.url.endswith(('/api/order', '/api/join')):
            return
        data = response.json()
        assert response.ok
        # Only game inputs, never a cookie, order key, receipt or session hash.
        command = {k:v for k,v in response.request.post_data_json.items()
                   if k in ('type', 'from', 'to', 'path', 'step', 'rally')}
        commands.append(dict(branch=branch, tick=data['tick'], player=data['me']['id'],
                             command=command or {'type':'join'}))

    def outcome(name):
        if not evidence:
            return
        with sqlite3.connect(tmp/'region.db') as db:
            w = json.loads(db.execute('SELECT data FROM region').fetchone()[0])
        site = w['nodes'][2]
        outcomes.append(dict(branch=branch, name=name, tick=w['tick'], owner=site['owner'],
                             guard=site['guard'], trail=site.get('detour'),
                             colonies=[{k:p[k] for k in ('id','stock','qualified','home')}
                                       for p in w['players'] if not p['ai']]))

    if evidence:
        for profile in profiles:
            profile.on('response', watch)

    @contextmanager
    def film(page, name):
        if not evidence:
            yield
            return
        # Preserve Chromium's frame timestamps during the actual commands.
        # Omit setup and restarts between clips, never speed up a walk.
        session = page.context.new_cdp_session(page)
        frames = []
        def save(event):
            filename = f'clip-{len(clips)}-{len(frames)}.jpg'
            (tmp/filename).write_bytes(b64decode(event['data']))
            frames.append((event['metadata']['timestamp'],filename))
            session.send('Page.screencastFrameAck', {'sessionId':event['sessionId']})
        session.on('Page.screencastFrame',save)
        session.send('Page.startScreencast',{'format':'jpeg','quality':88,'everyNthFrame':2})
        try:
            page.wait_for_timeout(800)
            yield
            page.wait_for_timeout(1600)
        finally:
            session.send('Page.stopScreencast')
            session.detach()
        assert frames, name
        frames.sort()
        end = time()
        clips.append(dict(branch=branch,name=name,seconds=round(end-frames[0][0],3),frames=len(frames)))
        for (at,path),(until,_) in zip(frames,frames[1:]+[(end,None)]):
            sequence.append(f"file '{path}'\nduration {max(.001,until-at):.5f}\n")

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def capture(page, name):
        if shots:
            page.wait_for_timeout(650)
            page.screenshot(path=shots/(name+'.png'))

    def enter(index):
        return frontier(profiles[index], port, errors)

    def observe(page, second):
        # Read a live client poll rather than submitting a dummy order.
        with page.expect_response('**/api/state',timeout=20000) as reply:
            tick(second)
        state=reply.value.json()
        if state['tick']<second:
            with page.expect_response('**/api/state',timeout=20000) as next_reply:
                pass
            state=next_reply.value.json()
        assert state['tick']==second
        return state

    def dispatch(page, action):
        control(page,'site:3').click()
        return order(page,action)

    def teach(page, path):
        for step in path:
            order(page,'scout:'+str(step))
            if evidence:
                page.wait_for_timeout(650)
        return order(page,'teach')

    def gate(state):
        return next(n for n in state['nodes'] if n['id']==3)

    tick(0)
    with server(tmp) as port:
        a,b=enter(0),enter(1)
        for page, path, site in [(a,'afantnnnn',4),(b,'bpbntbbnn',3)]:
            control(page,'trial').click()
            for step in path:
                control(page,'stride:'+step).click()
            order(page,'yardRun')
            control(page,'site:'+str(site)).click()
            founded=order(page,'found')
        defender=founded['me']
        control(b,'field:3').first.click()
        teach(b,[4,5,6])
        tick(60)
        for action in ['watch','claim','claim']:
            state=dispatch(a,action)
            assert 'detour' not in gate(state)
        tick(71)
        expect(b.locator('.ff-status')).to_contain_text('Root blocked',timeout=15000)
        expect(b.locator('.ff-totals')).to_contain_text('2 guards')
        with film(b,'Root blocked'):
            capture(b,'blocked')
        outcome('checkpoint')
        b.close()
        a.close()
    copyfile(tmp/'region.db',tmp/'cut.db')
    for recover in [False,True]:
        branch = 'detour' if recover else 'offline'
        copyfile(tmp/'cut.db',tmp/'region.db')
        tick(71)
        with server(tmp,port):
            a=enter(0)
            if recover:
                b=enter(1)
                expect(control(b,'sweep:3')).to_contain_text('1 guard + 1 stock')
                control(b,'field:3').first.click()
                with film(b,'Moss'):
                    order(b,'recall')
                    if evidence:
                        b.wait_for_timeout(1500)
                    state=teach(b,[1,2,3,6])
                outcome('first delivery')
                assert gate(state)['guard']==5 and state['me']['stock']==21
                capture(b,'moss')
                b.close()
            tick(105)
            dispatch(a,'claim')
            state=observe(a,116)
            if recover:
                assert 'detour' not in gate(state)
            else:
                # The new owner sees its own fresh, untaught trail.
                assert gate(state)['detour']['path']==[0]
                assert gate(state)['detour']['uses']==0
            b=enter(1)
            if not recover:
                assert gate(state)['owner']==state['me']['id']
                expect(b.locator('.f-grid')).to_contain_text('A scout blocked Root')
                with film(b,'Rose gate lost'):
                    capture(b,'lost')
                outcome('loss')
                control(b,'region:1').click()
                control(b,'site:13').click()
                expect(control(b,'rally')).to_be_enabled()
                saved=order(b,'rally')
                assert saved['me']['home']==defender['home'] and saved['me']['qualified']
                assert saved['me']['relief']==1
                outcome('resettled')
                print('Root cut, foothold lost, sanctuary intact, returned with relief',flush=True)
            else:
                assert gate(state)['owner']==defender['id'] and gate(state)['guard']==0
                control(b,'field:3').first.click()
                expect(b.locator('.ff-status')).to_contain_text('Root opens by the next relief')
                capture(b,'switch')
                with film(b,'Prepare Root'):
                    order(b,'recall')
                    if evidence:
                        b.wait_for_timeout(1500)
                    state=teach(b,[4,5,6])
                outcome('Root taught during recovery')
                assert gate(state)['detour']['readyAt']==146
                assert gate(state)['detour']['uses']==1
            b.close()
            if recover:
                tick(150)
                state=dispatch(a,'claim')
                assert gate(state)['guard']==5
                outcome('second delivery')
                state=observe(a,161)
                assert gate(state)['owner']==defender['id']
            a.close()
    with server(tmp,port):
        a=enter(0)
        rival=observe(a,161)
        assert gate(rival)['owner']==defender['id'] and 'detour' not in gate(rival)
        b=enter(1)
        state=observe(b,161)
        assert state['me']['home']==defender['home']
        assert gate(state)['detour']['uses']==2 and state['me']['stock']==21
        control(b,'field:3').first.click()
        expect(b.locator('.ff-saved')).to_contain_text('Relief trips · 2')
        expect(b.locator('.ff-path')).to_contain_text('Pebbles → Root')
        with film(b,'After restart'):
            capture(b,'survived')
        outcome('after restart')
        print('Moss then Root, two real deliveries, both attacks held, trail persisted',flush=True)
    assert not errors,errors
    for ctx in profiles:
        ctx.close()
    if evidence:
        assert commands and len(outcomes)==7
        (evidence/'trace.json').write_text(json.dumps(dict(seed=42,commands=commands,
            outcomes=outcomes,clips=clips),indent=2))
        manifest = tmp/'frames.txt'
        manifest.write_text(''.join(sequence)+sequence[-1].splitlines(keepends=True)[0])
        run(['ffmpeg','-v','error','-y','-f','concat','-i',manifest,'-filter_threads','1',
             '-vf','fps=24','-pix_fmt','yuv420p','-threads','1','-c:v','libx264','-preset','veryfast',
             '-movflags','+faststart',evidence/'blockade.mp4'],check=True)


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--evidence',type=Path)
    options=parser.parse_args()
    if options.evidence:
        if not which('ffmpeg'):
            parser.error('--evidence requires ffmpeg')
        options.evidence.mkdir(parents=True,exist_ok=True)
        options.screenshots=options.screenshots or options.evidence
    if options.screenshots:
        options.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        play(browser,Path(folder),options.screenshots,options.evidence)
        browser.close()
