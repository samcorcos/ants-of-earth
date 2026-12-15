"""Play the qualified Harvester save from campaign-run.js seed --seed 42 --qualified."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
URL='http://localhost/'


def trial(browser,html,save,phone,folder):
    tag='phone' if phone else 'desktop'
    size=(390,844) if phone else (1366,768)
    p=browser.new_page(viewport=dict(zip(('width','height'),size)),is_mobile=phone,has_touch=phone)
    p.route(URL,lambda route:route.fulfill(body=html,content_type='text/html'))
    p.add_init_script("if(!localStorage.getItem('ants-of-earth.1'))localStorage.setItem('ants-of-earth.1',"+json.dumps(save)+")")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))

    def snap(label):
        if folder:
            p.screenshot(path=folder/(tag+'-'+label+'.png'))

    def click(selector):
        el=p.locator(selector+':visible').first
        el.tap() if phone else el.click()

    def act(action,area='#panel'):
        click(area+f' [data-act="{action}"]')

    def missions():
        act('menu','#clock')
        act('missions')

    try:
        p.set_default_timeout(15000)
        p.goto(URL)
        expect(p.locator('#pauseLabel')).to_be_visible()
        missions()
        expect(p.locator('.ending')).to_contain_text('nine seeds')
        snap('choice')
        act('ending:mill')
        snap('granaries')
        act('ending:tray-creek-6')
        expect(p.locator('.ending')).to_contain_text('3 of 9 seeds left')
        act('ending:tray-creek-return')
        expect(p.locator('.ending')).to_contain_text('9 of 9 seeds left')
        act('ending:tray-home-6')
        act('ending:tray-creek-3')
        expect(p.locator('.ending')).to_contain_text('0 of 9 seeds left')
        snap('prepared')
        act('close')
        act('menu','#clock')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('debugWorld().finale.rations.slots.length')==2
        for _ in range(3):
            click('#speed')
        click('#pause')
        # Ripe meals can outlast victory. Let the one-minute shelf clear.
        p.wait_for_function('debugWorld().won && debugWorld().tick - debugWorld().finale.start >= 3600',timeout=180000)
        click('#pause')
        missions()
        expect(p.locator('.ending')).to_contain_text('meals · 2 nests')
        snap('won')
        act('close')
        act('campaign','#clock')
        act('site:home','.places')
        act('visit:home')
        act('campaign','#clock')
        act('lineages')
        click('summary:has-text("Damp shelf")')
        act('lineage:shelf-3')
        expect(p.locator('#panel')).to_contain_text('3 seeds · ready in')
        snap('post')
        act('lineage:shelf-return')
        assert p.evaluate('!debugGame().lineage.economy.tray')
        assert not errors, errors
        print('PASS',tag,p.evaluate('debugWorld().finale.record'),flush=True)
    except Exception:
        snap('error')
        print(p.locator('body').inner_text()[:1000])
        raise
    finally:
        p.close()


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('save',type=Path)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--build',type=Path,default=ROOT/'dist/Ants-of-Earth.html')
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    build=args.build.read_bytes()
    print('Build',sha256(build).hexdigest(),flush=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for phone in (False,True):
            trial(browser,build,args.save.read_text(),phone,args.screenshots)
        browser.close()
