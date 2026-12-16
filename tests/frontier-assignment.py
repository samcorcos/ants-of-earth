"""Run after building, with optional screenshot directory.

Earn the Vancouver Verge decision using authenticated orders. Restore it
twice. In Chromium compare keeping a forager to switching her back out.
"""
from pathlib import Path
from shutil import copyfile, which
from sys import argv
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, server


def play(browser, tmp, shots):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def api(profile, kind=None, **args):
        request=profile.request
        headers={'X-Ants-Region':'home'}
        if kind=='join':
            reply=request.post(base+'/api/join',headers=headers,data={})
        else:
            reply=request.get(base+'/api/state',headers=headers)
            if kind:
                assert reply.ok,reply.text()
                data={'type':kind,'key':reply.json()['me']['orderKey'],**args}
                reply=request.post(base+'/api/order',headers=headers,data=data)
        assert reply.ok,reply.text()
        return reply.json()

    def found(profile,site):
        api(profile,'join')
        for action in ['forage','defend','defend','nurse','nurse','nurse']:
            api(profile,'yard',action=action)
        api(profile,'found',to=site)

    errors=[]
    a,b=browser.new_context(),browser.new_context()
    a.set_default_navigation_timeout(90000)
    tick(0)
    with server(tmp,seed=46) as port:
        base=f'http://127.0.0.1:{port}'
        found(a,53)
        found(b,50)
        api(a,'forage',to=53,action='move',x=800,y=330)
        tick(10)
        api(a,'forage',to=53,action='teach')
        tick(120)
        api(a,'practice',job='roads',**{'from':53})
        api(a,'rear',to=53,source='shade')
        tick(180)
        api(a,'rear',to=53,source='sun')
        api(a,'practice',job='off')
        tick(195)
        api(b,'forage',to=50,action='move',x=240,y=60)
        tick(200)
        api(b,'forage',to=50,action='move',x=400,y=205)
        tick(210)
        worker=api(a,'practice',job='roads',**{'from':53})['shore']['workers'][1]
        assert worker['runs']==1 and worker['cohort']['generation']==1
        print('Trained',worker['runs'],worker['trips'])
    copyfile(tmp/'region.db',tmp/'decision.db')

    def click(action):
        with page.expect_response('**/api/order') as event:
            action()
        response=event.value
        assert response.ok,response.text()
        return response.json()['shore']['workers'][1]

    def capture(name):
        if shots:
            page.screenshot(path=shots/f'{width}-{name}.png')

    for keep,width,height in [(True,1366,768),(False,1024,720)]:
        tick(210)
        copyfile(tmp/'decision.db',tmp/'region.db')
        with server(tmp,port,46):
            page=frontier(a,port,errors)
            page.set_viewport_size({'width':width,'height':height})
            control(page,'ground:53').click()
            duty=page.locator('.sf-assignment')
            button=duty.locator('button')
            band=page.locator('.sf-band')
            expect(page.locator('.sf-tide')).to_have_text('Wet (Bloom) · Runoff drains in 90s')
            expect(page.locator('[data-teach]')).to_have_text('Trail taught')
            expect(band).to_have_text('Field worker 2 · 1 taught delivery')
            expect(duty).to_contain_text('30s to choose')
            expect(duty).to_contain_text('Worker 2 takes 8s wet · 11s dry')
            expect(duty).to_contain_text('Worker 3 takes 11s wet · 8s dry')
            expect(button).to_have_text('Keep Worker 2')
            print(width,'Choice',button.bounding_box(),duty.inner_text())
            capture('decision')
            expect(button).to_be_in_viewport(ratio=1)
            assert click(button.click)['keptFor']==2
            expect(button).to_have_text('Switch to Worker 3')
            if not keep:
                assert 'keptFor' not in click(lambda:button.press('Enter'))
                expect(button).to_have_text('Keep Worker 2')
            tick(240)
            expected='Worker 2 stays through generation 2' if keep else 'Worker 3 takes the next trip'
            expect(duty).to_contain_text(expected,timeout=30000)
            expect(button).to_be_hidden()
            capture('mature')
            tick(270)
            api(b,'forage',to=50,action='teach')
            runner=click(page.locator('[data-food="0"]').click)
            assert runner['leg']['end']==270+(8 if keep else 11)
            assert runner['cohort']['generation']==(1 if keep else 2)
            expect(band).to_contain_text('Field worker 2' if keep else 'Field worker 3')
            capture('wet')
            page.close()
            tick(345)
            api(a,'forage',to=53,action='move',x=400,y=205)
            tick(379)
            own=api(a)['shore']['workers'][1]
            rival=api(b)['shore']['workers'][0]
            assert [rival['earned'],own['earned']]==([8,10] if keep else [12,6])
            print(width,'Keep',keep,'earned',own['earned'],'rival',rival['earned'])
    assert not errors,errors
    a.close()
    b.close()


if __name__=='__main__':
    with TemporaryDirectory() as tmp,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser,Path(tmp),Path(argv[1]) if len(argv)>1 else None)
        finally:
            browser.close()
