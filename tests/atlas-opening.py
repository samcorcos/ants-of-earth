"""Verify the Atlas gives the field objective before it promotes expansion."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect
from argparse import ArgumentParser
parser=ArgumentParser()
parser.add_argument('--screenshots',type=Path)
a=parser.parse_args()
root=Path(__file__).resolve().parents[1]
build=(root/'dist/Ants-of-Earth.html').read_bytes()
if a.screenshots:a.screenshots.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    for width,height in [(1280,800),(390,844)]:
        p=b.new_page(viewport={'width':width,'height':height},has_touch=width<450)
        p.set_default_timeout(18000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('http://localhost/',lambda route:route.fulfill(body=build,content_type='text/html'))
        p.goto('http://localhost/')
        def snap(label):
            if a.screenshots:p.screenshot(path=a.screenshots/(str(width)+'-'+label+'.png'))
        panel=p.locator('#panel')
        p.keyboard.press('Escape')
        panel.locator('[data-act="showAll"]').click()
        p.keyboard.press('Escape')
        p.keyboard.press('b')
        expect(panel).to_contain_text('CAMPAIGN TIME')
        expect(panel).to_contain_text('Find the first meal')
        expect(panel.locator('[data-act="defend:home"]')).not_to_be_visible()
        snap('home')
        panel.locator('summary',has_text='Standing orders').click()
        expect(panel.locator('[data-act="defend:home"]')).to_be_visible()
        p.keyboard.press('Escape')
        p.keyboard.press('Escape')
        expect(panel.locator('[data-act="restart"]')).to_be_in_viewport()
        snap('menu')
        panel.locator('[data-act="restart"]').click()
        panel.locator('[data-act="established"]').click()
        expect(panel.locator('h2',has_text='Choose a daughter nest')).to_be_visible(timeout=60000)
        snap('flight')
        panel.locator('.dispatch [data-act="site:garden"]').first.click()
        expect(panel.locator('[data-act="found:0"]')).to_be_visible()
        assert not errors,errors
        print('PASS',width,'first meal, standing orders, menu and flight')
        p.close()
    b.close()
