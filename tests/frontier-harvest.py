"""Build the client then run python3 tests/frontier-harvest.py on loopback."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, order, qualify, server


def run(browser, tmp):
    profiles = [browser.new_context(viewport={'width':1280,'height':720}) for _ in range(3)]
    errors = []

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def worker(page, selector):
        with page.expect_response('**/api/order') as event:
            page.locator(selector).click()
        assert event.value.ok,event.value.json()

    tick(0)
    with server(tmp,seed=42) as port:
        left, hub, right = pages = [frontier(p,port,errors) for p in profiles]
        people = [qualify(p,site,1)['id'] for p,site in zip(pages,[17,18,19])]
        for page, site in zip(pages,[17,18,19]):
            control(page,'ground:'+str(site)).click()
            worker(page,'[data-food]:not([data-food="0"])')
        tick(12)
        for page in pages:
            worker(page,'[data-teach]')
            control(page,'fieldBack').click()
        for i in [0,2]:
            order(hub,'offer:'+str(people[i]))
            order(pages[i],'accept:'+str(people[1]))
        offer=f'harvestWatch:offer:17-18-19-{people[0]}-{people[2]}'
        expect(hub.locator('#frontier')).to_contain_text('even offline')
        state=order(hub,offer)
        token=str(state['me']['harvest']['id'])
        for page in [left,right]:
            expect(page.locator('#frontier')).to_contain_text('two guards per call')
            state=order(page,'harvestWatch:join:'+token)
        assert state['me']['harvest']['signed']==12
        for page in pages:
            page.close()

    tick(142)
    with server(tmp,port):
        hub=frontier(profiles[1],port,errors)
        expect(hub.locator('#frontier')).to_contain_text('Six on watch')
        control(hub,'site:14').click()
        order(hub,'claim')
        control(hub,'site:14').click()
        order(hub,'claim')
        state=order(hub,'harvestWatch:keep:'+token)
        assert state['me']['seized']['tick']==142
        assert not state['deals']
        hub.close()

    tick(160)
    with server(tmp,port):
        left=frontier(profiles[0],port,errors)
        expect(left.locator('#frontier')).to_contain_text('took the watch pledged to')
        control(left,'book').click()
        expect(left.locator('.f-book')).to_contain_text('took the six guards for itself')
        left.close()
    assert not errors,errors
    for context in profiles:
        context.close()
    print('Three taught trails, explicit terms, offline muster, seizure and public record survived restart.')


if __name__=='__main__':
    with sync_playwright() as pw, TemporaryDirectory() as temp:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        run(browser,Path(temp))
        browser.close()
