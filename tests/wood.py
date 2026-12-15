"""Run after build with python tests/wood.py [--screenshots /tmp/tree]."""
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
parser.add_argument('--build',type=Path,default=root/'dist/Ants-of-Earth.html')
args = parser.parse_args()
folder = args.screenshots
if folder:
    folder.mkdir(exist_ok=True,parents=True)
with TemporaryDirectory() as tmp:
    path = Path(tmp)/'wood.json'
    run(['node','tests/wood-run.js','--save',path],cwd=root,check=True)
    state = {'cookies': [], 'origins': [{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':path.read_text()}]}]}

def exercise(browser,relief):
    page=browser.new_page(viewport={'width':1280,'height':720},storage_state=state)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.route(origin+'/',lambda r:r.fulfill(path=args.build))
    page.goto(origin+'/')
    press=page.keyboard.press
    expect(page.locator('#pauseLabel')).to_be_visible()
    start=page.evaluate('debugGame().time')
    page.locator('#stores [data-act="workers"]').click()
    page.locator('#panel [data-act="lineages"]').click()
    page.locator('#panel [data-act="lineage:wood-0"]').click()
    guard=page.evaluate('debugGame().wood.id')
    if relief:
        page.locator('#panel [data-act="lineage:wood-relief"]').click()
        expect(page.locator('#panel')).to_contain_text('Answering calls')
        if folder:
            page.screenshot(path=folder/'wood-delegate.png')
    page.locator(f'#panel [data-act="watch:{guard}"]').first.click()
    assert page.evaluate('debugGame().player')==guard
    for _ in range(3):
        press('x')
    if page.locator('#pauseLabel').is_visible():
        press('Space')
    if relief:
        page.wait_for_function("debugGame().wood?.calls===1",timeout=35000)
        if folder:
            page.wait_for_function('debugGame().ecology.rose.guards>=2',timeout=35000)
            page.screenshot(path=folder/'wood-tender.png')
    page.wait_for_function('t=>debugGame().time>t',arg=start+55,timeout=85000)
    press('Space')
    lost=page.evaluate('debugGame().ecology.rose.lost')
    print('Delegated' if relief else 'Stayed', 'aphids lost',lost)
    assert lost==(0 if relief else 3)
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for relief in [False,True]:
        exercise(browser,relief)
    browser.close()
