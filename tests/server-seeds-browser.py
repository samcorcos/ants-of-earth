"""After npm run build. Three profiles contest Peach and a worker rescues the next crop."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from sys import argv

from playwright.sync_api import expect,sync_playwright
from frontier import frontier,order,control,qualify,server


def test(browser,tmp):
    errors=[]

    def tick(t):
        stamp=tmp/'next'
        stamp.write_text(str(1_000_000+t))
        stamp.replace(tmp/'clock')

    def claim(page):
        control(page,'site:6').click()
        expect(control(page,'claim')).to_be_enabled(timeout=20000)
        return order(page,'claim')

    def forage(page,selector):
        with page.expect_response(lambda r:r.url.endswith('/api/order')) as call:
            page.locator(selector).click()
        assert call.value.ok,call.value.text()
        return call.value.json()

    def where(state):
        return next(n for n in state['nodes'] if n['id']==6)

    tick(0)
    homes=[browser.new_context(viewport={'width':1280,'height':820}) for _ in range(3)]
    with server(tmp) as port:
        a,b,c=[frontier(ctx,port,errors) for ctx in homes]
        qualify(a,6)
        a.close()
        qualify(b,5)
        holder=qualify(c,7)
        tick(45)
        claim(b)
        claim(b)
        tick(90)
        claim(b)
        b.close()
        tick(102)
        claim(c)
        claim(c)
        tick(114)
        expect(control(c,'site:6')).to_contain_text('Yours',timeout=15000)
        control(c,'site:6').click()
        control(c,'ground:6').click()
        expect(c.locator('.sf-meadow')).to_contain_text('standing crop')
        expect(c.locator('.sf-meadow')).to_contain_text('elaiosome')
        forage(c,'[data-scatter]')
        forage(c,'[data-food="2"]')
        tick(122)
        expect(c.locator('.sf-meadow')).to_contain_text('Seeded',timeout=15000)
        s=forage(c,'[data-teach]')
        assert where(s)['ground']['until']==180
        assert s['field']['workers'][1]['earned']==0
        if len(argv)>1:c.screenshot(path=argv[1])
        c.close()
    with server(tmp,port):
        c=frontier(homes[2],port,errors)
        expect(control(c,'site:6')).to_contain_text('Yours',timeout=15000)
        control(c,'site:6').click()
        control(c,'ground:6').click()
        expect(c.locator('.sf-meadow')).to_contain_text('Seeded')
        tick(180)
        with c.expect_response(lambda r:r.url.endswith('/api/state') and r.json().get('tick')==180) as update:
            pass
        state=update.value.json()
        assert state['me']['id']==holder['id']
        assert state['me']['milestones']['seed']['site']==6
        site=where(state)
        assert site['owner']==2 and site['yield']==4 and 'ground' not in site,site
        expect(c.locator('#frontier')).to_contain_text('changed hands')
        assert not errors,errors
        print('PASS three human landings, two takeovers, seed scatter, SQLite restart and Sable inherits restored forage')
    for ctx in homes:ctx.close()


if __name__=='__main__':
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        test(b,Path(folder))
        b.close()
