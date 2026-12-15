"""Load the earned Atta save from node tests/nutrition.js --save file.json."""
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


    def nursery():
        click('#stores [data-act="stores"]')
        expect(p.locator('#panel')).to_contain_text('Nursery')

    try:
        p.set_default_timeout(15000)
        p.goto(URL)
        expect(p.locator('#pauseLabel')).to_be_visible()
        nursery()
        snap('choice')
        act('nutrition:large')
        expect(p.locator('#panel')).to_contain_text('2 meals')
        act('feed')
        click('#speed')
        click('#speed')
        click('#pause')
        p.wait_for_function('debugGame().protein===1')
        click('#pause')
        nursery()
        expect(p.locator('#panel')).to_contain_text('Fed by Worker 01')
        snap('first')
        act('close')
        act('menu','#clock')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        nursery()
        expect(p.locator('#panel')).to_contain_text('1 more meal')
        if phone:
            act('nutrition:ordinary')
            expect(p.locator('#panel')).to_contain_text('240s to emerge')
            assert p.evaluate('debugGame().protein===1 && debugGame().stats.fed===1')
            snap('cancel')
        else:
            act('feed')
            click('#speed')
            click('#speed')
            click('#pause')
            p.wait_for_function('debugGame().brood.some(b=>b.stage==="growing")')
            click('#pause')
            nursery()
            snap('growing')
            expect(p.locator('#panel')).to_contain_text('Growing larva')
            act('close')
            click('#pause')
            p.wait_for_function('debugGame().ants.some(a=>a.career.frame?.raised)',timeout=180000)
            snap('large')
            assert p.evaluate('debugGame().ants.find(a=>a.career.frame?.raised).career.nurses.length===2')
        assert not errors,errors
        print('PASS',tag,flush=True)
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
