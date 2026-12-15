"""Pass Sierra Grove age 55 from tests/litter-run.js. Play the vent with touch and keyboard."""
from pathlib import Path
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright, expect
from shutil import which

args=ArgumentParser(description=__doc__)
args.add_argument("save",type=Path)
args.add_argument("--screenshots",type=Path)
opt=args.parse_args()
if opt.screenshots:
    opt.screenshots.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
url='http://localhost'
state={'cookies':[], 'origins':[{'origin':url,'localStorage':[
    {'name':'ants-of-earth.1','value':opt.save.read_text()}]}]}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for width,height in [(390,844),(1280,720)]:
        mobile=width<500
        errors=[]
        page=browser.new_page(viewport={'width':width,'height':height},is_mobile=mobile,
                              has_touch=mobile,storage_state=state)
        page.route(url+'/',lambda r:r.fulfill(path=root/'dist'/'Ants-of-Earth.html'))
        page.set_default_timeout(120000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        def snap(name):
            if opt.screenshots:
                page.screenshot(path=opt.screenshots/f'{name}-{width}.jpg')
        def hit(item):
            if mobile:
                page.locator(item).tap()
            else:
                page.locator(item).click()
        expect(page.locator('#goal')).to_contain_text('Pull wet litter')
        snap('ready')
        if mobile:
            page.touchscreen.tap(309,440)
        else:
            page.keyboard.press('l')
        assert page.evaluate('debugGame().ecology.pull===debugGame().player')
        hit('#speed')
        hit('#speed')
        hit('#pause')
        page.wait_for_function('debugGame().ecology.vented>3.5')
        snap('drag')
        page.wait_for_function('debugGame().ecology.secured')
        hit('#pause')
        expect(page.locator('#goal')).to_contain_text('Teach an early start')
        snap('cleared')
        if mobile:
            pos=page.evaluate('worldToScreen(debugGame().ecology.leaf)')
            page.touchscreen.tap(pos['x'],pos['y']-46)
        else:
            page.keyboard.press('l')
        assert page.evaluate('debugGame().ecology.practice')
        hit('#pause')
        page.wait_for_function('debugGame().ecology.success')
        assert not errors,errors
        print(width,'vent pulled, shift taught and protein secured',flush=True)
        page.close()
    browser.close()
