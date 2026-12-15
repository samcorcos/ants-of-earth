"""Scout after Worker 02 returns. Join her or let her finish exploring."""
from earned_tools import show_all
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright,expect

url='http://localhost'
save=Path(argv[1]).read_text()
screens=Path(argv[2]) if len(argv)>2 else None
if screens:screens.mkdir(exist_ok=True,parents=True)
expect.set_options(timeout=25000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(1536,864),(1280,720)]:
        errors=[]
        initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
        p=b.new_page(viewport={'width':w,'height':h},storage_state=initial)
        p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        show_all(p)
        def snap(name):
            if screens:p.screenshot(path=screens/(name+'-'+str(w)+'.png'))
        def click(selector):
            p.locator(selector).first.click()
        expect(p.locator('#pauseLabel')).to_be_visible()
        p.keyboard.press('o')
        p.locator('#standing>summary').click()
        click('#panel [data-act^="opening:scout-"]')
        click('#pause')
        lift='#opening [data-act^="joinScout:"]'
        expect(p.locator(lift)).to_be_visible(timeout=60000)
        click('#pause')
        snap('offer')
        if w==1536:
            p.keyboard.press('l')
            assert p.evaluate('debugGame().opening.lift.back.length')==0
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            expect(p.locator('#opening')).to_contain_text('0/2')
            click('#pause')
            expect(p.locator('#opening')).to_contain_text('Both loads home',timeout=110000)
            snap('receipt')
            assert p.evaluate('debugGame().opening.lift.back.length')==2
            print('PASS keyboard, paired lift, reload and two physical deposits',flush=True)
        else:
            click('#opening [data-act="opening:pass"]')
            expect(p.locator(lift)).to_have_count(0)
            assert p.evaluate('debugGame().opening.active')
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            assert p.evaluate('debugGame().opening.passed')
            snap('scout')
            print('PASS continued search after reload',flush=True)
        assert not errors,errors
        p.close()
    b.close()
