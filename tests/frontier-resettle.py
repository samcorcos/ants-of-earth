"""Launched by node tests/frontier-spare-day.js --browser [screenshots]."""
from json import load
from pathlib import Path
from shutil import copyfile, which
from sys import argv, stdin
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from frontier import control, frontier, order, server

shots=Path(argv[1]) if len(argv)>1 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=240_000)

def play(browser,case,tmp):
    site=case['site']
    name='Azores Bluff' if site==120 else 'Azores Verge'
    def tick(d):
        (tmp/'next').write_text(str(1_000_000+case['t']+d))
        (tmp/'next').replace(tmp/'clock')
    def capture(tag):
        if shots:page.screenshot(path=shots/(str(site)+'-'+tag+'.png'))
    tick(0)
    copyfile(case['path'],tmp/'region.db')
    errors=[]
    with server(tmp) as port:
        def profile(which):
            context=browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce')
            context.set_default_timeout(240_000)
            key,value=case[which].split('=',1)
            context.add_cookies([dict(name=key,value=value,domain='127.0.0.1',path='/api',httpOnly=True,sameSite='Strict')])
            return context
        ctx=profile('cookie')
        page=frontier(ctx,port,errors)
        expect(page.locator('.f-grid')).to_contain_text('took Heron, your last nest')
        offer=control(page,'landing:'+str(site)+':9')
        menu=page.locator('details').filter(has=offer)
        if not menu.evaluate('e=>e.open'): menu.locator('summary').click()
        offer.click()
        prompt=page.get_by_text(case['prompt'],exact=True)
        expect(prompt).to_be_visible()
        accept=page.locator('[data-front^="resettle:"]')
        if site==113:page.set_viewport_size({'width':390,'height':844})
        accept.evaluate("b=>b.scrollIntoView({block:'center'})")
        expect(accept).to_have_text('Rebuild '+name+' · 20 stock')
        assert accept.evaluate('''b=>{
          const box=b.getBoundingClientRect()
          const links=b.parentElement.querySelectorAll('[data-front^="cross:"]')
          return box.left>=0&&box.right<=innerWidth&&
            [...links].every(link=>link.getBoundingClientRect().top>=box.bottom)
        }''')
        expect(accept).to_be_enabled()
        expect(prompt).to_be_in_viewport()
        capture('choose')
        if site==113:
            # The cost, destination and sponsor are unchanged while the
            # harvest counts down. Keep the pressed control in place.
            accept.hover()
            held=accept.element_handle()
            page.mouse.down()
            tick(1)
            expect(page.locator('.f-grid')).to_contain_text('Next harvest in 9s')
            assert held.evaluate('el=>el.isConnected && document.activeElement===el && el.matches(":hover")')
            with page.expect_response('**/api/order') as charge:page.mouse.up()
            state=charge.value.json()
            assert charge.value.ok and state['tick']==case['t']+1
        else:state=order(page,accept.get_attribute('data-front'))
        assert state['me']['returnSite']['site']==site
        assert state['me']['stock']==60
        field=state['grounds'][0]
        assert field['id']==case['ground']
        assert (111 in field['sites'])==(site==120)
        expect(page.locator('.ff-field h2')).to_have_text(name)
        for target in (page.locator('[data-scatter]'), page.locator('.ff-buttons button').filter(has_text='Seed').last):
            with page.expect_response('**/api/order') as receipt: target.click()
            assert receipt.value.ok
        running=receipt.value.json()['grounds'][0]
        worker=running['workers'][running['sites'].index(site)]
        assert worker['away'] and worker['scatter']
        assert worker['leg']['to']=={'x':712 if site==120 else 188,'y':205}
        if site==120:
            pool=profile('peer')
            def rival(action,**params):
                root=f'http://127.0.0.1:{port}/api/'
                headers={'X-Ants-Region':'9'}
                key=pool.request.get(root+'state',headers=headers).json()['me']['orderKey']
                cmd=dict(key=key,type='forage',to=111,ground=111,action=action,**params)
                response=pool.request.post(root+'order',headers=headers,data=cmd)
                assert response.ok,response.json().get('error')
                return response.json()
            rival('move',x=188,y=205)
            rival('scatter',enabled=True)
        tick(7 if site==120 else 14)
        expect(page.locator('.sf-report')).to_contain_text('Viable seed scattered')
        canvas=page.locator('.ff-field canvas')
        if site==120:page.locator('[data-pack]').click()
        canvas.scroll_into_view_if_needed()
        capture('seed')
        if site==120:
            turn=field['steps'][5]
            box=canvas.bounding_box()
            with page.expect_response('**/api/order') as turn_order:
                canvas.click(position={'x':box['width']*turn['x']/900,'y':box['height']*turn['y']/410})
            assert turn_order.value.ok
            leg=turn_order.value.json()['grounds'][0]['workers'][5]['leg']
            assert leg['end']==case['t']+13 and not leg.get('blocked')
            tick(10)
            arriving=rival('move',x=435,y=190)['grounds'][0]['workers']
            assert arriving[0]['leg']['end']==case['t']+19
            assert 'queue' not in arriving[5]
            tick(13)
            with page.expect_response('**/api/order') as chase:
                page.locator('[data-food="0"]').click()
            assert chase.value.ok
            win=chase.value.json()['grounds'][0]['workers'][5]['leg']
            assert win['end']==case['t']+18 and not win.get('blocked')
            capture('race')
            tick(40)
            expect(page.locator('.sf-report')).to_contain_text('Seed head delivered')
            capture('won')
            pool.close()
            control(page,'fieldBack').click()
            control(page,'atlas').click()
            globe=page.locator('.f-world')
            expect(globe.locator('svg')).to_have_css('overflow-x','hidden')
            expect(page.locator('[data-public-trail]')).to_contain_text('Azores Bluff')
            globe.scroll_into_view_if_needed()
            capture('world')
        assert not errors, errors
        print('PASS',name,case['prompt'],'Rebuilt and scattered seed.',flush=True)
        ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:
        for case in load(stdin):
            with TemporaryDirectory() as folder:play(browser,case,Path(folder))
    except Exception:
        if shots:
            for ctx in browser.contexts:
                for page in ctx.pages:page.screenshot(path=shots/'error.png')
        raise
    finally:browser.close()
