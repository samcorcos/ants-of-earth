"""Earn saves with node tests/sunrise-run.js DIR. Build, then run this file DIR [SHOTS]."""
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from threading import Event,Thread
from time import monotonic
from playwright.sync_api import expect,sync_playwright
from frontier import control,order,server

yard=Path(argv[1])
shots=Path(argv[2]) if len(argv)>2 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=120_000)

def play(browser,tmp,loss):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def read(t):
        tick(t)
        for _ in range(5):
            with page.expect_response('**/api/state') as received:
                pass
            state=received.value.json()
            if state['tick']==t:return state
        raise AssertionError('No update at '+str(t))
    def worker(state):
        return next(f for f in state['grounds'] if f['id']==27)['workers'][1]
    def gate(state):
        return next(n for n in state['nodes'] if n['id']==28)
    def send(button):
        with page.expect_response('**/api/order') as receipt:button.click()
        assert receipt.value.ok,receipt.value.json().get('error')
        return receipt.value.json()
    def capture(tag):
        if shots:page.screenshot(path=shots/(tag+'.png'))
    tick(0)
    with server(tmp) as port:
        origin=f'http://127.0.0.1:{port}'
        errors=[]
        def offer(save,small=False):
            storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save.read_text()}]}]}
            profile=browser.new_context(storage_state=storage,viewport={'width':1366,'height':768},reduced_motion='reduce')
            profile.set_default_timeout(160_000)
            page=profile.new_page()
            commands=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:commands.append(r.post_data_json) if '/api/' in r.url and r.method=='POST' else None)
            page.goto(origin)
            page.locator('#territory').click()
            page.locator('[data-act="sharedFlight"]').click()
            assert not commands
            control(page,'join').click()
            note=page.locator('[data-willow-note]')
            expect(note).to_have_text('The bend from your Willow Creek peach trail.')
            if small:page.set_viewport_size({'width':390,'height':844})
            control(page,'region:2:marker').click()
            return profile,page,note,commands
        profile,page,note,commands=offer(yard/('direct-68.json' if loss else 'shelter-2.json'))
        expect(note).to_have_text('At Ford, compare your Willow Creek peach trail.')
        if not loss:
            note.scroll_into_view_if_needed()
            capture('00-landing')
        founded=order(page,'settle:28')
        assert founded['me']['stock']==12 and worker(founded) is None
        assert commands[0]=={} and sorted(commands[1])==['actions','key','species','type']
        assert sorted(commands[2])==['key','to','type']
        before=read(106 if loss else 60)
        button=page.locator('.sf-willow button')
        panel=page.locator('.sf-comparison')
        button.hover()
        handle=button.element_handle()
        page.mouse.down()
        with page.expect_response('**/api/state') as poll:pass
        assert poll.value.ok and handle.evaluate('e=>e.isConnected && e.matches(":hover")')
        page.mouse.up()
        expect(panel).to_be_visible()
        expect(panel).to_contain_text('Flood took the peach' if loss else 'Peach delivered to the nest')
        expect(panel).to_contain_text('flood takes the load')
        expect(panel).to_contain_text('13s round trip')
        assert panel.evaluate('''e=>{
            const [a,b]=e.querySelectorAll('svg')
            return [a,b].every(svg=>svg.clientHeight>80&&svg.clientWidth>135)&&
                a.getAttribute('viewBox')===b.getAttribute('viewBox')&&
                a.querySelector('polyline').outerHTML===b.querySelector('polyline').outerHTML
        }''')
        direct=page.locator('[data-food="2"]')
        ledge=page.locator('[data-river] button')
        expect(direct).to_be_in_viewport()
        expect(ledge).to_be_in_viewport()
        assert len(commands)==3 and worker(before) is None
        if loss:
            expect(panel).to_contain_text('about 8s')
            capture('03-wait')
            # Let the normal 750ms poll and real input run through the
            # predicted change. The public clock runs at 1x for this part.
            stop=Event()
            start=monotonic()
            def run():
                for t in range(1,30):
                    if stop.wait(max(0,start+t-monotonic())):return
                    tick(106+t)
            clock=Thread(target=run)
            clock.start()
            try:
                expect(panel).to_contain_text('4s to pickup · 10s round trip',timeout=18_000)
                expect(panel).not_to_contain_text('Recheck Seed')
                expect(direct).to_be_in_viewport()
                capture('04-now')
                sent=send(direct)
            finally:
                stop.set()
                clock.join()
            left=sent['tick']
            assert 114<=left<120,left
            assert worker(sent)['leg']['end']==left+4
            assert gate(sent)['guard']==gate(before)['guard']-1
            expect(button).to_be_hidden()
            finish=read(left+10)
            assert len(worker(finish)['route'])==1
            print('Straight departure at',left,'during high water, home at',left+10,flush=True)
        else:
            capture('00-willow')
            page.set_viewport_size({'width':390,'height':844})
            panel.evaluate('e=>e.scrollIntoView({block:"start"})')
            assert page.locator('#frontier').evaluate('e=>e.scrollWidth<=e.clientWidth')
            assert panel.locator('svg').evaluate_all('els=>els.every(e=>e.clientWidth>135&&e.clientHeight>80)')
            expect(direct).to_be_in_viewport()
            expect(ledge).to_be_in_viewport()
            capture('01-small')
            sent=send(ledge)
            assert gate(sent)['guard']==gate(before)['guard']-1
            assert worker(sent)['leg']['to']=={'x':712,'y':107}
            expect(button).to_be_hidden()
            read(64)
            expect(ledge).to_have_text('Take east cache')
            assert worker(send(ledge))['leg']['end']==67
            finish=read(74)
            assert len(worker(finish)['route'])==2
            capture('02-stored')
            print('Ledge at 60, east seed order at 64 and home at 74',flush=True)
        assert worker(finish)['earned']==1
        assert all(sorted(c)==['action','ground','key','to','type','x','y'] and c['action']=='move'
                   for c in commands[3:])
        profile.close()
        if not loss:
            # A second independent account has a real Willow flood on
            # its record. Only Heron remains available at this bend.
            profile,page,note,commands=offer(yard/'direct-68.json',True)
            expect(note).to_contain_text('Heron reaches the seed without crossing')
            expect(control(page,'settle:28')).to_have_count(0)
            expect(control(page,'settle:32')).to_be_visible()
            note.scroll_into_view_if_needed()
            assert page.locator('#frontier').evaluate('e=>e.scrollWidth<=e.clientWidth')
            capture('05-occupied')
            rival=order(page,'settle:32')
            assert rival['me']['id']!=founded['me']['id']
            assert 'route' not in worker(rival)
            read(103)
            expect(page.locator('.sf-willow')).to_have_count(0)
            sent=send(page.locator('[data-food="2"]'))
            def heron(state):
                return next(f for f in state['grounds'] if f['id']==27)['workers'][3]
            assert heron(sent)['leg']['end']==107
            assert heron(read(112))['earned']==1
            capture('06-heron')
            profile.close()
            print('Ford occupied. Heron took the south bank at 103 and returned by 112',flush=True)
        assert not errors,errors

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:
        for loss in [False,True]:
            with TemporaryDirectory() as folder:play(browser,Path(folder),loss)
    except Exception:
        if shots:
            for ctx in browser.contexts:
                for page in ctx.pages:page.screenshot(path=shots/'error.png')
        raise
    finally:browser.close()
