"""Replay a hand-drawn public bend across conquest, cold restart and recapture.
Run after npm run build. Pass a directory to retain local screenshots.
"""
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
    def capture(name):
        if shots:page.screenshot(path=shots/(name+'.png'))
    def get(ctx,t):
        tick(t)
        r=ctx.request.get(root+'state',headers=headers)
        s=r.json()
        assert r.ok and s['tick']==t,s.get('error')
        return s
    def post(ctx,t,**cmd):
        tick(t)
        if cmd:cmd['key']=get(ctx,t)['me']['orderKey']
        r=ctx.request.post(root+('order' if cmd else 'join'),headers=headers,data=cmd)
        s=r.json()
        assert r.ok and s['tick']==t,s.get('error')
        return s
    def launch(ctx,t,site):
        post(ctx,t)
        post(ctx,t,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
        return post(ctx,t,type='found',to=site)['me']['id']
    def send(target):
        with page.expect_response('**/api/order') as receipt:target.click()
        s=receipt.value.json()
        assert receipt.value.ok,s.get('error')
        return s
    def worker(s):
        return next(f for f in s['grounds'] if f['id']==27)['workers'][1]
    def gate(s):
        return next(n for n in s['nodes'] if n['id']==28)
    def bend(extra=0):
        canvas=page.locator('.ff-field canvas')
        canvas.scroll_into_view_if_needed()
        rect=canvas.bounding_box()
        with page.expect_response('**/api/order') as receipt:
            page.mouse.click(round(rect['x']+rect['width']*(712+extra)/900),round(rect['y']+rect['height']*76/410))
        state=receipt.value.json()
        assert receipt.value.ok,state.get('error')
        assert worker(state)['leg']['to']==point
        return state
    def bring(t):
        tick(t+3)
        send(page.locator('[data-food="2"]'))
        tick(t+14)
        teach=page.locator('[data-teach]')
        expect(teach).to_be_enabled()
        earned=send(teach)
        assert worker(earned)['route']==[point,seed]
        assert worker(earned)['trips']==1
        return earned
    headers={'X-Ants-Region':'2'}
    point,seed={'x':712,'y':76},{'x':712,'y':205}
    errors=[]
    a,b=[browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce') for _ in range(2)]
    for ctx in [a,b]:ctx.set_default_timeout(120_000)
    tick(0)
    with server(tmp) as port:
        root=f'http://127.0.0.1:{port}/api/'
        owner=launch(a,0,28)
        page=frontier(a,port,errors)
        control(page,'ground:28').first.click()
        expect(page.locator('.sf-former')).to_be_hidden()
        bend()
        capture('00-first-turn')
        bring(0)
        page.close()
        rival=launch(b,14,32)
        post(a,120,type='rear',source='mixed',to=28)
        post(a,211,type='claim',to=27,**{'from':28})
        post(a,211,type='claim',to=9,**{'from':28})
        post(b,211,type='claim',to=28,**{'from':32})
        lost=get(a,223)
        assert gate(lost)['owner']==rival
        assert 'points' not in lost['me']['milestones']['loss']['trail']
        victor=get(b,223)
        assert worker(victor) is None
        assert all('trail' not in e for e in victor['me']['milestones'].values())
    tick(255)
    with server(tmp,port):
        for _ in range(2):post(a,255,type='claim',to=28,**{'from':27})
        restored=get(a,269)
        assert gate(restored)['owner']==owner
        assert worker(restored) is None
        assert restored['me']['milestones']['loss']['trail']['points']==[{'x':825,'y':56},point,seed]
        page=frontier(a,port,errors)
        control(page,'history').click()
        revisit=control(page,'trailhead:28:2')
        expect(page.locator('.f-book')).to_contain_text('Worker 2 held the post')
        revisit.scroll_into_view_if_needed()
        capture('01-record')
        # Keep this exact link attached while the clock in its book changes.
        held=revisit.element_handle()
        revisit.hover()
        page.mouse.down()
        tick(270)
        expect(page.locator('.f-book')).to_contain_text('00:04:30 world time.')
        assert held.evaluate('el=>el.isConnected && document.activeElement===el && el.matches(":hover")')
        page.mouse.up()
        toggle=page.locator('[data-former]')
        expect(toggle).to_have_text('Hide old trail')
        expect(page.locator('[data-teach]')).to_be_disabled()
        toggle.click()
        expect(toggle).to_have_text('Show old trail')
        toggle.click()
        expect(toggle).to_have_attribute('aria-pressed','true')
        restored=get(a,270)
        assert worker(restored) is None
        capture('02-old-turn')
        move=bend(4)
        assert gate(move)['guard']==gate(restored)['guard']-1
        assert worker(move)['leg']['end']==273
        assert not worker(move)['auto']
        bring(270)
        expect(toggle).to_be_hidden()
        assert worker(get(a,315))['leg']['to']==point
        both=get(b,315)
        assert 'route' not in worker(both)
        assert all('trail' not in e for e in both['me']['milestones'].values())
        assert worker(get(a,329))['earned']==2
        tick(387)
        family=page.locator('.sf-family')
        expect(family).to_be_visible()
        if not family.evaluate('e=>e.open'):family.locator('summary').click()
        choice=page.locator('[data-mate="mixed"]')
        expect(choice).to_be_enabled()
        choice.scroll_into_view_if_needed()
        capture('03-mature')
        rear=send(choice)
        assert gate(rear)['family']['brood']['generation']==1
        assert rear['me']['stock']==72 and gate(rear)['guard']==10
        assert not errors,errors
        print('PASS lost custom turn, paid recapture, hand-led the new crew, taught and reared',flush=True)
    for ctx in [a,b]:ctx.close()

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
