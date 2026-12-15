"""Use a qualified Trail save from campaign-run.js for a real Atlas detour and reload."""
from argparse import ArgumentParser
from hashlib import sha256
import json
import re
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

    def visit(place):
        act('site:'+place,'.places')
        act('visit:'+place)
        act('campaign','#clock')

    def missions():
        act('menu','#clock')
        act('missions')

    try:
        p.goto(URL)
        expect(p.locator('#pauseLabel')).to_be_visible()
        missions()
        expect(p.locator('.ending')).to_contain_text('30s until a worker starves')
        expect(p.locator('.ending .ending-ledger')).to_contain_text('Mojave Wash')
        snap('choice')
        act('ending:relay-desert-coast')
        r=p.evaluate('debugWorld().finale.relay')
        assert p.locator('#panel').evaluate('el=>el.scrollTop')==0
        snap('trial')
        act('campaign','.ending')
        expect(p.locator('#earth')).to_have_attribute('aria-label',re.compile('.*closed to convoys.*'))
        snap('closed')
        visit(r['via'])
        act('site:desert','.places')
        expect(p.locator('[data-act="supply:desert"]')).to_contain_text('50s')
        act('supply:desert')
        visit('creek')
        act('site:coast','.places')
        expect(p.locator('[data-act="supply:coast"]')).to_contain_text('25s')
        act('supply:coast')
        snap('dispatch')
        act('close')
        act('menu','#clock')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('debugWorld().finale.relay')==r
        assert p.evaluate('debugWorld().trips.filter(t=>t.kind==="supply").length')>=2
        click('#speed')
        click('#speed')
        click('#pause')
        p.wait_for_function('debugWorld().won',timeout=90000)
        click('#pause')
        missions()
        expect(p.locator('.ending')).to_contain_text('Mojave Wash ↔ Monterey Dunes')
        snap('won')
        act('close')
        act('menu','#clock')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        act('campaign','#clock')
        visit('coast')
        act('site:desert','.places')
        expect(p.locator('[data-act="supply:desert"]')).to_contain_text('25s')
        snap('new-trail')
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
