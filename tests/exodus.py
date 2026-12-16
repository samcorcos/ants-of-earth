"""Pass a sighting from tests/exodus-run.js or tests/red-gate-run.js --sighting."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
url = 'http://localhost'
parser = ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--build',type=Path,default=root/'dist'/'Ants-of-Earth.html')
parser.add_argument('--desktop',action='store_true',help='Use only the 1280 × 720 screen')
parser.add_argument('--flood',action='store_true',help='Replay the flood with two and four escorts')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True,parents=True)
state={'cookies': [], 'origins': [{'origin': url, 'localStorage': [
    {'name':'ants-of-earth.1','value':args.save.read_text()}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    screens = [(1280,720)] if args.desktop else [(1280,720),(390,844)]
    parties = [2,4] if args.flood else [None]
    for (width,height),count in [(size,n) for size in screens for n in parties]:
        mobile = width<900
        errors=[]
        page=browser.new_page(viewport={'width':width,'height':height},
                              has_touch=mobile,is_mobile=mobile,storage_state=state)
        page.set_default_timeout(120000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route(url+'/',lambda route:route.fulfill(path=args.build))
        def snap(name):
            if args.screenshots:
                if count:
                    name=f'{name}-{count}'
                page.screenshot(path=args.screenshots/f'{name}-{width}.jpg',quality=86)
        def tap(action):
            page.locator(f'[data-act="{action}"]:visible').first.tap()
        page.goto(url+'/')
        expect(page.locator('#goal')).to_contain_text('Flood · Red queen' if args.flood else 'Red queen')
        snap('sighting')
        if mobile:
            tap('orders')
            tap('groupPanel')
        else:
            page.keyboard.press('p')
        if count:
            size=page.locator(f'[data-act="group:size-{count}"]:visible').first
            size.tap() if mobile else size.click()
        button=page.get_by_role('button',name='Intercept queen escort')
        expect(button).to_be_visible()
        snap('party')
        button.tap() if mobile else button.click()
        assert page.evaluate('debugGame().group.mode === "intercept"')
        page.reload()
        assert page.evaluate('debugGame().group.mode === "intercept"')
        if count:
            assert page.evaluate('debugGame().group.members.length') == count
        for _ in range(2):
            page.locator('#speed').click()
        page.locator('#pause').click()
        page.wait_for_function('!debugGame().rival.exodus')
        if count == 2:
            assert page.evaluate('debugGame().rival.moved?.food === 13 && !debugGame().rival.deferred')
            assert page.evaluate('debugGame().events.some(e=>e.text.includes("queen went underground"))')
        else:
            assert page.evaluate('!!debugGame().rival.deferred && !debugGame().rival.moved')
        snap('turn')
        assert not errors,errors
        print(width, count or 'default', 'intercept order restored, Red',
              'settled' if count==2 else 'turned back', flush=True)
        page.close()
    browser.close()
