"""Run after building. Two actual profiles. Same save before the return flight."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from contextlib import closing
from sqlite3 import connect
from playwright.sync_api import sync_playwright, expect
from frontier import frontier, server, qualify, control, order

def run(browser,tmp):
    profiles = [browser.new_context(viewport={'width':1280,'height':720}) for _ in range(2)]
    errors=[]
    def tick(t):
        (tmp/'time').write_text(str(1000000+t))
        (tmp/'time').replace(tmp/'clock')
    def copy(src,dst):
        with closing(connect(tmp/src)) as a,closing(connect(tmp/dst)) as b:
            a.backup(b)
    def act(page,selector):
        with page.expect_response('**/api/order') as event:
            page.locator(selector).click()
        assert event.value.ok,event.value.json()
    tick(0)
    with server(tmp) as port:
        for i,site in enumerate([2,13]):
            page=frontier(profiles[i],port,errors)
            qualify(page,site,i)
            page.close()
    copy('region.db','base.db')
    for plant in [False,True]:
        copy('base.db','region.db')
        tick(3600)
        with server(tmp,port):
            page=frontier(profiles[0],port,errors)
            page.locator('.f-list summary').filter(has_text='Inspect').click()
            control(page,'landing:51:4').click()
            expect(page.locator('#frontier')).to_contain_text('Pay 8 stock')
            sign=order(page,'resettle:51:10-7')
            assert sign['me']['stock']==60
            expect(page.locator('.sf-meadow')).to_contain_text('Rain may reclaim')
            if plant:
                act(page,'[data-scatter]')
            act(page,'[data-food]:not([data-food="0"])')
            tick(3620)
            if plant:
                expect(page.locator('.sf-meadow')).to_contain_text('Seed delivered')
            page.close()
        tick(4200)
        with server(tmp,port):
            page=frontier(profiles[0],port,errors)
            if plant:
                expect(page.locator('#frontier')).to_contain_text('Seed delivered')
            else:
                expect(page.locator('#frontier')).to_contain_text('Rain took Vancouver Pool')
            print('Scatter',plant,'survived',plant,flush=True)
            page.close()
    assert not errors,errors
    for c in profiles:c.close()

if __name__=='__main__':
    with TemporaryDirectory() as d,sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'))
        run(b,Path(d))
        b.close()
