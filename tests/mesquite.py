"""Play the qualified Wood ant save from campaign-run.js guard --seed 42 --qualified."""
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
        expect(p.locator('.ending')).to_contain_text('The wild stem')
        snap('choice')
        act('ending:guard')
        expect(p.locator('.ending')).to_contain_text('scout the wild stem')
        post=p.locator('.ending [data-act="ending:watch-1"]')
        if post.is_disabled():
            if p.evaluate('debugWorld().active')!='desert':
                act('visit:desert','.ending')
                missions()
            assert p.evaluate('debugGame().mesquite.posts===0')
            expect(post).to_be_disabled()
            act('workers','.ending')
            worker=p.evaluate("debugGame().ants.find(a=>!a.rival&&a.role==='general'&&!a.load).id")
            act(f'inspect:{worker}')
            act(f'role:{worker}:guard')
            missions()
        expect(post).to_be_enabled()
        act('ending:watch-1')
        act('ending:watch-harvest')
        snap('posted')
        if p.evaluate('debugWorld().active')!='desert':
            act('visit:desert','.ending')
            missions()
        assert p.evaluate('debugGame().mesquite.posts===1 && debugGame().mesquite.thin')
        click('.ending [data-act^="watch:"]')
        assert p.evaluate('!debugGame().mesquite.report')
        click('#speed')
        click('#pause')
        p.wait_for_function('debugGame().mesquite?.held >= 6',timeout=90000)
        click('#pause')
        snap('field')
        missions()
        expect(p.locator('.ending')).to_contain_text('6 aphids')
        snap('witness')
        act('close')
        act('menu','#clock')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('debugGame().mesquite?.posts===1 && debugGame().mesquite.thin')
        click('#speed')
        click('#pause')
        p.wait_for_function('debugGame().mesquite?.report?.hunters >= 1',timeout=90000)
        snap('hunt')
        p.wait_for_function('debugWorld().won',timeout=90000)
        click('#pause')
        missions()
        expect(p.locator('.ending')).to_contain_text('driven off')
        snap('won')
        act('close')
        act('campaign','#clock')
        act('lineages')
        act('lineage:wood-watch-0')
        assert p.evaluate('debugGame().mesquite.posts===0')
        act('lineage:wood-watch-1')
        assert p.evaluate('debugGame().mesquite.posts===1')
        snap('post')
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
