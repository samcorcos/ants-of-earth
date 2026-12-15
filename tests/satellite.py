"""After building, run python tests/satellite.py [--screenshots /tmp/cache]."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
origin = 'http://127.0.0.1'
parser = ArgumentParser()
parser.add_argument('--screenshots',type=Path)
folder = parser.parse_args().screenshots
if folder:
    folder.mkdir(exist_ok=True,parents=True)
with TemporaryDirectory() as tmp:
    path = Path(tmp)/'relay.json'
    run(['node','tests/satellite-run.js','--save',path],cwd=root,check=True)
    state = {'cookies': [], 'origins': [{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':path.read_text()}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1280,'height':720},storage_state=state)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.route(origin+'/',lambda r:r.fulfill(path=root/'dist'/'Ants-of-Earth.html'))
    page.goto(origin+'/')
    press=page.keyboard.press
    expect(page.locator('#pauseLabel')).to_be_visible()
    press('o')
    page.locator('#standing>summary').click()
    page.locator('#panel summary').filter(has_text='Fruit relay').click()
    pick=page.locator('#panel [data-act="satellite:3"]')
    pick.scroll_into_view_if_needed()
    if folder:
        page.screenshot(path=folder/'launch.png')
    pick.click()
    expect(page.locator('#panel')).to_contain_text('picks')
    ids=page.evaluate('[debugGame().satellite.outer,debugGame().satellite.inner]')
    assert len(set(ids))==2
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert ids==page.evaluate('[debugGame().satellite.outer,debugGame().satellite.inner]')
    for _ in range(2):
        press('x')
    press('Space')
    page.wait_for_function('debugGame().satellite?.passed>=2',timeout=90000)
    press('Space')
    if folder:
        page.screenshot(path=folder/'working.png')
    press('o')
    page.locator('#standing>summary').click()
    stop=page.locator('#panel [data-act="satellite:stop"]')
    stop.scroll_into_view_if_needed()
    if folder:
        page.screenshot(path=folder/'status.png')
    stop.click()
    assert not page.evaluate('!!debugGame().satellite&&!debugGame().satellite.closing')
    assert not errors,errors
    print('Relay started, reloaded, transferred two loads and stopped.',ids)
    browser.close()
