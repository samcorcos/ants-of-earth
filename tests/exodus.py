"""Build and pass a sighting save from tests/exodus-run.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = 'http://localhost'
parser = ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--screenshots',type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True,parents=True)
state={'cookies': [], 'origins': [{'origin': url, 'localStorage': [
    {'name':'ants-of-earth.1','value':args.save.read_text()}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width,height in [(1280,720),(390,844)]:
        mobile = width<900
        errors=[]
        page=browser.new_page(viewport={'width':width,'height':height},
                              has_touch=mobile,is_mobile=mobile,storage_state=state)
        page.set_default_timeout(120000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route(url+'/',lambda route:route.fulfill(path=root/'dist'/'Ants-of-Earth.html'))
        def snap(name):
            if args.screenshots:
                page.screenshot(path=args.screenshots/f'{name}-{width}.jpg',quality=86)
        def tap(action):
            page.locator(f'[data-act="{action}"]:visible').first.tap()
        page.goto(url+'/')
        expect(page.locator('#goal')).to_contain_text('Red queen')
        snap('sighting')
        if mobile:
            tap('orders')
            tap('groupPanel')
        else:
            page.keyboard.press('p')
        button=page.get_by_role('button',name='Intercept queen escort')
        expect(button).to_be_visible()
        snap('party')
        button.tap() if mobile else button.click()
        assert page.evaluate('debugGame().group.mode === "intercept"')
        page.reload()
        assert page.evaluate('debugGame().group.mode === "intercept"')
        for _ in range(2):
            page.locator('#speed').click()
        page.locator('#pause').click()
        page.wait_for_function('!debugGame().rival.exodus')
        assert page.evaluate('!!debugGame().rival.deferred && !debugGame().rival.moved')
        snap('turn')
        assert not errors,errors
        print(width,'visible escort, group order, restored and turned back',flush=True)
        page.close()
    browser.close()
