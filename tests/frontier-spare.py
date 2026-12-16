"""Use the real Harvest control after an earned flight and a cold server restart."""
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright
from frontier import control,frontier,server

shots=Path(argv[1]) if len(argv)>1 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=120_000)

def play(browser,tmp):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def capture(tag):
        if shots:page.screenshot(path=shots/(tag+'.png'))
    def worker(s,index=1):
        return next(f for f in s['grounds'] if f['id']==27)['workers'][index]
    a,b=[browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce') for _ in range(2)]
    for ctx in (a,b):ctx.set_default_timeout(120_000)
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
    def found(ctx,t,to):
        post(ctx,t)
        post(ctx,t,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
        post(ctx,t,type='found',to=to)
    def forage(ctx,t,**order):
        return post(ctx,t,type='forage',to=28 if ctx==a else 32,ground=27,**order)
    def world():
        if control(page,'fieldBack').count():control(page,'fieldBack').click()
        control(page,'atlas').click()
        card=page.locator('[data-public-trail]')
        card.scroll_into_view_if_needed()
        return card
    def inspect_pins(width):
        page.set_viewport_size({'width':width,'height':844 if width<700 else 768})
        earth=page.locator('.f-world')
        earth.scroll_into_view_if_needed()
        hit=earth.evaluate('''e=>{
            if(getComputedStyle(e.querySelector('svg')).overflowX!=='hidden')
                throw Error('Wrapped ocean crossing leaks outside the map')
            const buttons=[...e.querySelectorAll('button')]
            const pins=buttons.map(el=>{
                const r=el.getBoundingClientRect()
                return [r.x+r.width/2,r.y+r.height/2,r.width/2]
            })
            for(const [i,[x,y,r]] of pins.entries()){
                if(r<12||x<r||x+r>innerWidth)throw Error('Clipped pin '+(i+1))
                for(let j=0;j<i;j++){
                    const [u,v,t]=pins[j]
                    if(Math.hypot(x-u,y-v)<r+t)throw Error('Overlapping pins '+(i+1)+' '+(j+1))
                }
                if(document.elementFromPoint(x,y)?.closest('button')!==buttons[i])
                    throw Error('Blocked pin '+(i+1))
            }
            const [x,y]=pins[2],[u,v]=pins[5],dist=Math.hypot(u-x,v-y)
            return [x+8*(u-x)/dist,y+8*(v-y)/dist]
        }''')
        if width<=390:capture('atlas-'+str(width))
        if width==390:
            # Hold the side nearest Veracruz while the trail forecast changes.
            pin=earth.locator('[data-front="region:2"]')
            page.mouse.move(*hit)
            page.mouse.down()
            expect(pin).to_be_focused()
            held=pin.element_handle()
            tick(183)
            expect(card).to_contain_text(text)
            assert held.evaluate('el=>el.isConnected && el.matches(":hover") && document.activeElement===el')
            page.mouse.up()
            expect(page.locator('.f-grid h2').first).to_have_text('American River')
            world()
    tick(0)
    with server(tmp) as port:
        found(a,0,28)
        forage(a,0,action='move',x=712,y=107)
        forage(a,3,action='move',x=712,y=205)
        forage(a,13,action='teach')
        found(b,13,32)
        post(a,120,type='rear',to=28,source='mixed')
        forage(a,128,action='move',x=594,y=32)
        forage(a,133,action='move',x=435,y=190)
        forage(a,152,action='teach')
        post(a,152,type='policy',policy='harvest')
    tick(182)
    errors=[]
    with server(tmp,port) as port:
        post(b,182)
        page=frontier(a,port,errors)
        card=world()
        text='Worker 2 via ledge · 13s round trip now. Misses the fallen fruit check in 12s.'
        expect(card).to_contain_text('Back by the fallen fruit check in 13s.')
        for size in [320,390,651,961,1366]:inspect_pins(size)
        expect(card).to_contain_text(text)
        card.scroll_into_view_if_needed()
        capture('before')
        card.locator('button').click()
        hint=page.locator('.sf-orders')
        expect(hint).to_contain_text(text)
        goal=page.locator('.ff-goal')
        expect(goal).to_contain_text('The crew knows the path to the fallen fruit')
        toggle=page.locator('[data-duty]')
        expect(toggle).to_have_text('Follow colony policy')
        hint.scroll_into_view_if_needed()
        expect(toggle).to_be_in_viewport()
        capture('decision')
        with page.expect_response('**/api/order') as receipt:
            toggle.click()
        assert receipt.value.ok
        orders[a]=receipt.value.json()['me']['orderKey']
        assert worker(receipt.value.json())['leg']['to']=={'x':712,'y':107}
        expect(toggle).to_contain_text('Stop following')
        expect(goal).to_have_text('Spare trail · Heading to the east seed site. Primary trail · fallen fruit.')
        card=world()
        expect(card).to_contain_text('Following spare · East seed via the ledge')
        capture('turn')
        tick(189)
        expect(card.locator('circle[fill="white"]')).to_have_attribute('cy','205')
        capture('loaded')
        card.locator('button').click()
        expect(goal).to_have_text('Spare trail · Bringing a load home from the east seed site. Primary trail · fallen fruit.')
        goal.scroll_into_view_if_needed()
        capture('spare-message')
        card=world()
        trip=forage(b,197,action='move',x=594,y=378)
        assert 'paths' not in worker(trip)
        claim=forage(b,worker(trip,3)['leg']['end'],action='move',x=435,y=190)
        assert worker(claim,3)['leg']['end']==209
        post(a,210,type='rear',to=28,source='mixed')
        tick(226)
        peer=b.request.get(f'http://127.0.0.1:{port}/api/state',headers={'X-Ants-Region':'2'})
        assert peer.ok and worker(peer.json(),3)['earned']==4
        forage(b,227,action='teach')
        post(a,280,type='rear',to=28,source='mixed')
        tick(355)
        fates='Full pantry. A daughter costs 8 stock + 2 guards. Worker 4 could take the ledge in 5s.'
        expect(card).to_contain_text(fates)
        capture('later')
        card.locator('button').click()
        expect(hint).to_contain_text(fates)
        expect(goal).not_to_contain_text('Spare trail')
        details=page.locator('.sf-family')
        if not details.evaluate('e=>e.open'):
            details.locator('summary').click()
        mate=details.locator('[data-mate="mixed"]')
        expect(mate).to_be_enabled()
        expect(details).to_contain_text('Spend 8 stock and 2 guards now')
        mate.scroll_into_view_if_needed()
        capture('pay')
        with page.expect_response('**/api/order') as receipt:
            mate.click()
        assert receipt.value.ok and receipt.value.json()['me']['stock']==72
        expect(hint).not_to_contain_text('Full pantry')
        tick(360)
        card=world()
        expect(card).to_contain_text('Field worker 4')
        expect(card).to_contain_text('Following spare · East seed via the ledge')
        capture('successor')
        assert not errors,errors
        print('PASS Harvest at 183, fruit lost to Heron and Worker 4 on the same ledge',flush=True)
    for ctx in (a,b):ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:
        with TemporaryDirectory() as folder:play(browser,Path(folder))
    except Exception:
        if shots:
            for ctx in browser.contexts:
                for page in ctx.pages:page.screenshot(path=shots/'error.png')
        raise
    finally:browser.close()
