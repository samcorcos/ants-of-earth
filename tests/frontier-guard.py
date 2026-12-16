"""Click the final defense decision after a paid two-client opening over HTTP.
Use ANTS_TEST_SUMMER for an existing earned yard and pass a screenshot directory.
"""
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright
from frontier import control,frontier,server,prepare_yard,order

shots=Path(argv[1]) if len(argv)>1 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=150_000)

def play(browser,tmp,plan):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def capture(label):
        if shots:page.screenshot(path=shots/(plan+'-'+label+'.png'))
    def crew(state):
        return next(f for f in state['grounds'] if f['id']==27)['workers'][1]
    def gate(state):
        return next(n for n in state['nodes'] if n['id']==28)
    def see(t):
        tick(t)
        for _ in range(8):
            with page.expect_response('**/api/state') as receipt:
                pass
            assert receipt.value.ok
            state=receipt.value.json()
            if state['tick']==t:return state
        raise AssertionError('Missing server tick')
    tick(0)
    with server(tmp) as port:
        a,b=[browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce') for _ in range(2)]
        for ctx in [a,b]:ctx.set_default_timeout(150_000)
        orders={}
        def post(ctx,t,**cmd):
            tick(t)
            path='order' if cmd else 'join'
            if cmd:cmd['key']=orders[ctx]
            r=ctx.request.post(f'http://127.0.0.1:{port}/api/'+path,data=cmd,
                               headers={'X-Ants-Region':'2'},timeout=90_000)
            s=r.json()
            assert r.ok,s.get('error')
            assert s['tick']==t
            orders[ctx]=s['me']['orderKey']
            return s
        def launch(ctx,t,site):
            post(ctx,t)
            post(ctx,t,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
            return post(ctx,t,type='found',to=site)['me']['id']
        def move(t,x,y):
            return post(a,t,type='forage',to=28,ground=27,action='move',x=x,y=y)
        errors=[]
        def inspect_locator(p,tag):
            panel=p.locator('.f-basin')
            panel.scroll_into_view_if_needed()
            assert panel.evaluate('''e=>{
              const box=e.querySelector('.f-basin-map').getBoundingClientRect()
              const svg=e.querySelector('svg')
              const targets=[[563,158.5],[274.205,219.83]]
              if(!getComputedStyle(svg).backgroundImage.includes('data:image/webp'))return false
              if(e.scrollWidth>e.clientWidth+1)return false
              return [...e.querySelectorAll('.f-basin-map button')].every((pin,i)=>{
                const r=pin.getBoundingClientRect()
                return Math.abs((r.x+r.width/2-box.x)/box.width*650-targets[i][0])<1 &&
                  Math.abs((r.y+r.height/2-box.y)/box.height*280+70-targets[i][1])<1
              })
            }''')
            if shots:p.screenshot(path=shots/(tag+'.png'))
        def heron():
            # The second player sees the two real anchors before spending.
            q=b.new_page()
            q.on('pageerror',lambda e:errors.append(str(e)))
            prepare_yard(q)
            q.goto(f'http://127.0.0.1:{port}/')
            q.locator('#territory').click()
            q.locator('[data-act="sharedFlight"]').click()
            control(q,'join').click()
            expect(q.locator('.f-basin')).to_contain_text('Soft mud · firms in 17s')
            expect(q.locator('.f-basin')).to_contain_text('Low water · rises in 47s')
            inspect_locator(q,'opening')
            pin=control(q,'region:1:marker')
            pin.hover()
            handle=pin.element_handle()
            q.mouse.down()
            with q.expect_response('**/api/state') as poll:
                pass
            assert poll.value.ok
            assert handle.evaluate('el=>el.isConnected && el.matches(":hover") && document.activeElement===el')
            q.mouse.up()
            expect(control(q,'settle:15')).to_be_visible()
            q.set_viewport_size({'width':390,'height':844})
            inspect_locator(q,'lake-small')
            control(q,'region:2').click()
            expect(control(q,'browse:28')).to_be_visible()
            expect(control(q,'settle:28')).to_have_count(0)
            q.set_viewport_size({'width':1366,'height':768})
            inspect_locator(q,'river')
            result=order(q,'settle:32')
            assert result['me']['stock']==12
            orders[b]=result['me']['orderKey']
            q.close()
            return result['me']['id']
        ours=launch(a,0,28)
        move(0,712,107)
        move(3,712,205)
        tick(13)
        theirs=heron() if plan=='delay' else launch(b,13,32)
        post(a,13,type='forage',to=28,ground=27,action='teach')
        for t in [120,210]:post(a,t,type='rear',to=28,source='mixed')
        post(a,210,type='claim',to=27,**{'from':28})
        move(210,712,107)
        post(b,212 if plan=='delay' else 211,type='claim',to=28,**{'from':32})
        tick(212 if plan=='recall' else 213)
        page=frontier(a,port,errors)
        if plan=='delay':
            expect(page.locator('.f-basin')).to_contain_text('High water · falls in 27s')
            inspect_locator(page,'region-now')
            control(page,'region:1:marker').click()
            expect(page.locator('.f-grid h2').first).to_have_text('Folsom Lake')
            control(page,'region:2:bank').click()
            expect(page.locator('.f-grid h2').first).to_have_text('American River')
        control(page,'atlas').click()
        card=page.locator('[data-public-trail]')
        expect(card).to_contain_text('Field worker 2')
        expect(card).to_contain_text('Home before pickup')
        prediction='1s before the claim' if plan=='delay' else 'With 4 guards, Ford falls'
        if plan!='recall':expect(card).to_contain_text(prediction)
        card.scroll_into_view_if_needed()
        size=card.locator('svg').bounding_box()
        assert size['height']>=68 and size['width']>=150,size
        capture('map')
        if plan=='recall':
            # Hold Follow while the attack timer changes on the live Atlas.
            follow=card.locator('button')
            expect(card).to_contain_text('Incoming claim in 11s')
            follow.hover()
            handle=follow.element_handle()
            page.mouse.down()
            see(213)
            expect(card).to_contain_text('Incoming claim in 10s')
            expect(card).to_contain_text(prediction)
            assert handle.evaluate('el=>el.isConnected && el.matches(":hover") && document.activeElement===el')
            page.mouse.up()
        else:card.locator('button').click()
        report=page.locator('.sf-report')
        expect(report).to_contain_text('One guard short now')
        expect(report).to_contain_text('Home before pickup')
        expect(report).to_contain_text(prediction)
        expect(page.locator('[data-river] button')).to_have_text('Take east cache')
        expect(page.locator('[data-home]')).to_have_text('Home')
        expect(page.locator('[data-home]')).to_be_in_viewport()
        capture('choice')
        pick='[data-home]' if plan=='recall' else '[data-river] button'
        with page.expect_response('**/api/order') as receipt:
            page.locator(pick).click()
        assert receipt.value.ok
        worker=crew(see(219))
        if plan=='recall':
            assert not worker['away']
            expect(report).not_to_contain_text('One guard short')
        else:
            assert worker['leg']['end']==223 and worker['load']==3
            expect(report).to_contain_text('Gate tie' if plan=='take' else 'Due 1s before')
        capture('return')
        end=see(224)
        if plan=='take':
            assert gate(end)['owner']==theirs and not crew(end)
            detail='Field worker 2 was due home that second.'
            assert detail in end['me']['milestones']['loss']['text']
            peer=b.request.get(f'http://127.0.0.1:{port}/api/state',headers={'X-Ants-Region':'2'})
            assert peer.ok and detail not in peer.text()
            expect(page.locator('#frontier main')).to_contain_text('changed hands')
        else:
            assert gate(end)['owner']==ours and gate(end)['guard']==0
            assert gate(end)['family']['brood']['generation']==2
            expect(page.locator('.ff-goal')).to_contain_text('sixth guard to leave. 0 here now.')
            if plan=='recall':expect(report).to_contain_text('Back at the gate.')
        capture('outcome')
        assert not errors,errors
        print('PASS',plan,'Ford held' if gate(end)['owner']==ours else 'Ford taken',flush=True)
        for ctx in [a,b]:ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:
        for plan in ['take','recall','delay']:
            with TemporaryDirectory() as folder:play(browser,Path(folder),plan)
    except Exception:
        if shots:
            for ctx in browser.contexts:
                for page in ctx.pages:page.screenshot(path=shots/'error.png')
        raise
    finally:browser.close()
