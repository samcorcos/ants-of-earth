"""Desktop held pickup and two ways to route a loaded forager around Red."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = root / 'dist' / 'Ants-of-Earth.html'
url = 'http://localhost'
save = check_output(['node', 'tests/bend-run.js'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': url,'localStorage': [
    {'name':'ants-of-earth.1', 'value': save}]}]}

def trial(browser, mode):
    page = browser.new_page(viewport={'width':1280,'height':720},
                            storage_state=None if mode=='pickup' else state)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'/', lambda r:r.fulfill(path=html))
    page.set_default_timeout(90000)
    page.goto(url)
    key = page.keyboard
    if mode=='pickup':
        key.down('d')
        page.wait_for_function('debugGame().ants[0].x>1450')
        key.up('d')
        key.down('w')
        page.wait_for_function('debugGame().ants[0].y<1120')
        key.press('e')
        # Keep steering held long enough to override the order on old builds.
        page.wait_for_function('debugGame().ants[0].load==="sugar"')
        key.up('w')
    else:
        before=page.evaluate('debugGame().ants[0].career.delivered')
        assert 'Shift' in page.locator('#goal').inner_text()
        if mode=='key':
            key.press('Shift+a')
        elif mode=='mouse':
            page.mouse.click(374,360,button='right')
        if len(argv)>1:
            page.screenshot(path=Path(argv[1])/f'bend-{mode}.jpg')
        key.press('Space')
    key.press('x')
    key.press('x')
    page.wait_for_function('!debugGame().ants[0].load')
    delivered,escapes=page.evaluate('()=>{const c=debugGame().ants[0].career;return [c.delivered,c.escapes]}')
    if mode=='pickup':
        assert delivered==1
    else:
        assert delivered-before==int(mode!='direct')
        assert escapes==int(mode=='direct')
    print(mode,delivered,escapes,flush=True)
    assert not errors, errors
    page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for mode in ['pickup','direct','key','mouse']:
        trial(browser,mode)
    browser.close()
