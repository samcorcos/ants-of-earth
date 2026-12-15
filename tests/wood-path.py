"""Earn either Red wood ant practice via the desktop Missions screen."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--build', type=Path, default=root/'dist/Ants-of-Earth.html')
parser.add_argument('--fixtures', type=Path)
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
url = 'http://localhost'
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)

def exercise(browser, save, branch):
    state = {'cookies': [], 'origins': [{'origin': url, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save.read_text()}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, storage_state=state)
    page.route(url+'/', lambda r: r.fulfill(path=args.build))
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    press = page.keyboard.press
    def button(action):
        return page.locator(f'#panel [data-act="{action}"]').first
    def photo(label):
        if args.screenshots:
            page.screenshot(path=args.screenshots/f'{branch}-{label}.jpg')
    def missions():
        press('Escape')
        button('missions').click()
    def workers():
        page.locator('#stores [data-act="workers"]').click()
    assert page.locator('#pauseLabel').is_visible()
    assert not page.evaluate('debugWorld().path')
    missions()
    photo('choice')
    alternative = 'traveling' if branch=='stem' else 'stem'
    button('path:'+alternative).click()
    assert page.evaluate('debugWorld().path.id') == alternative
    button('path:leave').click()
    assert not page.evaluate('debugWorld().path')
    assert page.evaluate('debugWorld().nodes.every(n=>!n.sim?.pathId && !n.sim?.pathEarned && !n.sim?.pathStarted)')
    photo('left')
    button('path:'+alternative).click()
    photo('before-switch')
    button('path:'+branch).click()
    assert page.evaluate('debugWorld().path.id')==branch
    photo('advice')
    if branch=='stem':
        press('Escape')
        press('o')
        button('focus:0').click()
        workers()
        button('lineages').click()
        button('lineage:wood-3').click()
        photo('orders')
        guard=page.evaluate('debugGame().wood.id')
        button(f'watch:{guard}').click()
    else:
        assert '#01' in page.locator('#panel').inner_text()
        press('Escape')
        workers()
        button('inspect:0').click()
        assert 'Oak Hollow' in page.locator('#panel').inner_text()
        photo('orders')
        button('role:0:guard').click()
        assert page.evaluate('debugGame().ants[0].role')=='guard'
    start = page.evaluate('debugWorld().time')
    press('x')
    press('x')
    if page.locator('#pauseLabel').is_visible():
        press('Space')
    condition = ('debugGame().ecology.rose.beetle?.pair' if branch=='stem'
                 else 'debugGame().ants.some(a=>!!a.tripRecord?.escort)')
    page.wait_for_function(condition, timeout=100000)
    photo('field')
    page.wait_for_function('debugWorld().path.completed>0', timeout=100000)
    press('Space')
    assert page.evaluate('debugGame().pathEarned')
    story = page.evaluate('debugWorld().path.story')
    print(branch, page.evaluate('debugWorld().path.completed')-start, story, flush=True)
    missions()
    photo('result')
    assert story in page.locator('#panel').inner_text()
    assert not page.locator(f'#panel [data-act="path:{alternative}"]:enabled').count()
    assert not page.locator('#panel [data-act="path:leave"]:enabled').count()
    assert not errors, errors
    page.close()

with TemporaryDirectory() as tmp:
    saves = args.fixtures or Path(tmp)
    if not args.fixtures:
        run(['node', 'tests/wood-path-run.js', '--fixtures', saves], cwd=root, check=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for branch in ['stem', 'traveling']:
            exercise(browser, saves/(branch+'.json'), branch)
        browser.close()
