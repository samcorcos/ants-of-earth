"""Teach an actual recovered plum trip through desktop Orders before unlocking the Atlas."""
from pathlib import Path
from browser_server import serve_fixture, fixture_origin as url
from shutil import which
from subprocess import check_output
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = root / 'dist' / 'Ants-of-Earth.html'
save = check_output(['node', 'tests/bend-run.js'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': url,'localStorage': [
    {'name':'ants-of-earth.1', 'value': save}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1280,'height':720},storage_state=state)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    serve_fixture(page, html)
    page.goto(url)
    key=page.keyboard
    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()
    key.press('Shift+a')
    key.press('x')
    key.press('x')
    key.press('Space')
    page.wait_for_function('!debugGame().ants[0].load',timeout=90000)
    key.press('Space')
    assert page.evaluate('!debugWorld().unlocked && !debugGame().foods[17].planned')
    if len(argv)>1:page.screenshot(path=Path(argv[1])/'teach-prompt.jpg')
    print(page.locator('#birth').inner_text(),flush=True)
    key.press('o')
    detour=page.locator('#panel [data-act=detour]')
    assert detour.inner_text()=='Teach this detour'
    assert '49s' in page.locator('#panel').inner_text()
    if len(argv)>1:page.screenshot(path=Path(argv[1])/'teach-orders.jpg')
    detour.click()
    title=page.locator('#routeTitle').inner_text()
    print(title,flush=True)
    if len(argv)>1:page.screenshot(path=Path(argv[1])/'teach-route.jpg')
    assert 'Red' in title and '49s' in title and '47s' in title
    click('discard')
    assert page.evaluate('!debugGame().foods[17].planned')
    key.press('o')
    detour.click()
    click('apply')
    key.press('Escape')
    click('save')
    page.reload()
    assert page.evaluate('debugGame().foods[17].planned.points.some(p=>Math.abs(p.x-1818.6)<1)')
    key.press('o')
    assert not detour.count()
    assert not errors,errors
    print('Detour reviewed, canceled, taught, saved and restored')
    browser.close()
