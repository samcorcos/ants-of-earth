"""After building, pass two campaign-run saves, trail and trail --alternate.

Chromium walks the first worker route and selects each shift. Four authenticated
HTTP contexts then replay attacks against a restored DB. Only the clock is set.
"""
from json import loads
from pathlib import Path
from shutil import which, copyfile
from tempfile import TemporaryDirectory
from sys import argv

from playwright.sync_api import sync_playwright, expect
import frontier as game
from frontier import control, order, frontier


def play(browser, tmp, standard, alternate, shots=None):
    errors = []
    def tick(t):
        clock = tmp/'next'
        clock.write_text(str(1000000+t))
        clock.replace(tmp/'clock')

    def home(save=None,cookies=None):
        storage = {'cookies':cookies or [],'origins':[]}
        if save:
            storage['origins'].append({'origin':base,'localStorage':[
                {'name':'ants-of-earth.1','value':save.read_text()}]})
        ctx=browser.new_context(viewport={'width':1280,'height':720},storage_state=storage)
        ctx.set_default_navigation_timeout(90000)
        return ctx

    def invite(ctx,save,job):
        # A generic post-summer colony can have the same first delivery
        # clock as a winner. Never seed that fallback on these profiles.
        raw=save.read_text()
        assert any(item['name']=='ants-of-earth.1' and item['value']==raw
                   for origin in ctx.storage_state()['origins'] if origin['origin']==base
                   for item in origin['localStorage']),f'Missing {job} winner at game origin'
        fixture=loads(raw)['realm']
        assert fixture['species']=='trail' and fixture['won'] and fixture['finale']['status']=='won'
        assert fixture['finale']['id']==job,(save,job,fixture['finale']['id'])
        first=next(n for n in fixture['nodes'] if n['id']=='home')['sim']['history']['firsts']['store']['time']
        page=ctx.new_page()
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(base+'/')
        identity="""() => {
            const w=debugWorld()
            const home=w.nodes.find(n=>n.id==='home').sim
            return [w.species,w.won,w.finale?.status,w.finale?.id,w.active,home.history.firsts.store.time]
        }"""
        expected=['trail',True,'won',job,fixture['active'],first]
        actual=page.evaluate(identity)
        assert actual==expected,(save,expected,actual)
        page.locator('#brand').click()
        page.locator('#panel [data-act="frontier"]').click()
        dialog=page.locator('#frontier')
        expect(dialog).to_contain_text('The living road' if job=='roads' else 'The last crossing')
        expect(dialog).to_contain_text(f'FIRST DELIVERY AT {int(first)//60}:{int(first)%60:02d}')
        print('Invitation',job,fixture['active'],f'{first:.2f}s',flush=True)
        capture(page,job+'-invitation.png')
        return page

    def api(ctx,kind=None,**args):
        def send(command,route='order'):
            reply = ctx.request.post(base+'/api/'+route, headers={'X-Ants-Region':'home'}, data=command)
            assert reply.ok, reply.text()
            return reply.json()
        if kind=='join':
            return send({},'join')
        current = ctx.request.get(base+'/api/state', headers={'X-Ants-Region':'home'}).json()
        if not kind:
            return current
        return send(dict(type=kind,key=current['me']['orderKey'],**args))

    def found(ctx,n):
        api(ctx,'join')
        for action in ['forage','defend','defend','nurse','nurse','nurse']:
            api(ctx,'yard',action=action)
        return api(ctx,'found',to=n)['me']['id']

    def capture(page,filename):
        if shots:
            page.screenshot(path=shots/filename)

    tick(0)
    with game.server(tmp, seed=2) as port:
        base = f'http://127.0.0.1:{port}'
        a,b,c,d = home(alternate),home(),home(),home()
        page=invite(a,alternate,'roads')
        private = page.evaluate('JSON.stringify(debugWorld())')
        sent = []
        page.on('request', lambda req:sent.append(req.post_data_json) if req.url.endswith('/api/order') else None)
        order(page,'join')
        control(page,'region:4').click()
        me = order(page,'settle:50')['me']['id']
        assert [cmd['type'] for cmd in sent]==['lesson','found']
        assert set(sent[0])=={'type','key','species','actions'}
        assert sent[0]['actions']==['forage','defend','defend','nurse','nurse','nurse']
        assert sent[0]['species']=='trail'
        assert set(sent[1])=={'type','key','to'}
        partner=found(b,23)
        local=found(c,51)
        remote=found(d,22)
        control(page,'fieldBack').click()
        order(page,'offer:'+str(partner))
        neighbor = frontier(b,port,errors)
        order(neighbor,'accept:'+str(me))
        control(page,'cross:23').click()
        order(page,'trade')
        control(page,'return').click()
        control(page,'ground:50').click()
        with page.expect_response('**/api/order') as walking:
            page.locator('[data-food="1"]').click()
        assert walking.value.ok
        tick(10)
        with page.expect_response('**/api/order') as taught:
            page.locator('[data-teach]').click()
        assert taught.value.ok
        expect(control(page,'practice:roads')).to_have_count(0)
        # A tick or another player's order reaches the UI via a later poll.
        # Give loaded browser workers time to receive it without advancing the clock.
        poll_timeout=30000
        tick(60)
        expect(control(page,'practice:roads')).to_be_enabled(timeout=poll_timeout)
        tick(202)
        expect(control(page,'practice:relay')).to_be_disabled(timeout=poll_timeout)
        expect(page.locator('[data-shifts]')).to_contain_text('No automatic departure')
        capture(page,'waiting.png')
        tick(300)
        control(page,'fieldBack').click()
        order(page,'offer:'+str(partner))
        control(page,'ground:50').click()
        relay=control(page,'practice:relay')
        expect(relay).to_be_disabled()
        blocked=relay.element_handle()
        order(neighbor,'accept:'+str(me))
        expect(relay).to_be_enabled(timeout=poll_timeout)
        assert not blocked.evaluate('el => el.isConnected')
        control(page,'fieldBack').click()
        order(neighbor,'policy:harvest')
        order(page,'policy:harvest')
        control(page,'leave').click()
        assert page.evaluate('JSON.stringify(debugWorld())')==private
        page.close()
        neighbor.close()
        cookies=a.cookies()
        a.close()
    copyfile(tmp/'region.db',tmp/'choice.db')
    for job, save in [('roads',alternate),('relay',standard)]:
        tick(300)
        copyfile(tmp/'choice.db',tmp/'region.db')
        with game.server(tmp, port, seed=2):
            a=home(save,cookies)
            page=invite(a,save,job)
            private=page.evaluate('JSON.stringify(debugWorld())')
            assert order(page,'join')['me']['id']==me
            assert page.evaluate('JSON.stringify(debugWorld())')==private
            chosen=control(page,'practice:'+job)
            expect(chosen).to_be_enabled()
            expect(chosen).to_have_class('f-primary')
            expect(control(page,'practice:relay')).to_contain_text('3 guards + 3 stock')
            expect(page.locator('[data-shifts]')).to_contain_text('leave 9 guards')
            expect(chosen).to_be_in_viewport(ratio=1)
            expect(control(page,'practice:relay')).to_be_in_viewport(ratio=1)
            expect(control(page,'practice:roads')).to_be_in_viewport(ratio=1)
            capture(page,job+'.png')
            posted=[]
            page.on('request',lambda req:posted.append(req.post_data_json) if req.url.endswith('/api/order') else None)
            active=order(page,'practice:'+job)
            assert active['me']['job']['job']==job
            assert len(posted)==1 and set(posted[0])==({'type','job','from','key'}|({'to','partner'} if job=='relay' else set()))
            page.close()
        copyfile(tmp/'region.db',tmp/'active.db')
        for near in [True,False]:
            tick(300)
            copyfile(tmp/'active.db',tmp/'region.db')
            with game.server(tmp, port, seed=2):
                assert api(a)['me']['job']['job']==job
                if near:
                    tick(310)
                    api(a,'raid',**{'from':50,'to':51})
                    for i in range(2):
                        api(c,'claim',**{'from':51,'to':50})
                    tick(321)
                    dest=next(n for n in api(c)['nodes'] if n['id']==50)
                    assert dest['owner']==(me if job=='roads' else local)
                else:
                    tick(315)
                    s=api(a)
                    assert s['me']['stock']==(63 if job=='relay' else 66)
                    assert sum(r['type']=='trade' and r['owner']==me for r in s['routes'])==int(job=='relay')
                    tick(518)
                    api(b,'claim',**{'from':23,'to':19})
                    tick(534)
                    for i in range(2):
                        api(d,'claim',**{'from':22,'to':23})
                    tick(548)
                    dest=next(n for n in api(d)['nodes'] if n['id']==23)
                    assert dest['owner']==(partner if job=='relay' else remote)
                print(job,'near' if near else 'far',dest['name'],dest['owner'],dest['guard'],flush=True)
        a.close()
    assert not errors, errors
    for ctx in [b,c,d]:
        ctx.close()


if __name__=='__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser,Path(tmp),Path(argv[1]),Path(argv[2]),Path(argv[3]) if len(argv)>3 else None)
        finally:
            browser.close()
