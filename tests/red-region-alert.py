"""After npm run build, run python3 tests/red-region-alert.py [--screenshots /tmp/raid]."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://127.0.0.1'


def play(browser, fixture, change, folder):
    # At t=1351 Worker 2 returns from Plum 18. Without a detour Rose
    # receives a raid 60 seconds later. Both branches run to the same instant.
    state = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': fixture}]}]}
    page = browser.new_page(viewport={'width': 1000, 'height': 650}, storage_state=state)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route(ORIGIN + '/yard', lambda r: r.fulfill(path=ROOT / 'dist' / 'Ants-of-Earth.html'))
    page.goto(ORIGIN + '/yard')
    expect(page.locator('#pauseLabel')).to_be_visible()
    press = page.keyboard.press
    if page.evaluate("debugWorld().active!=='garden'"):
        press('b')
        page.locator('.places [data-act="site:garden"]').click()
        page.locator('#panel [data-act="visit:garden"]').click()
    expect(page.get_by_text('Your trail was spotted')).to_be_visible()
    expect(page.get_by_text('Plum #18. Focus another source', exact=False).first).to_be_visible()
    if folder:
        page.screenshot(path=folder / 'warning.png')
    if change:
        press('o')
        page.locator('#panel [data-act="focus:8"]').click()
        if page.locator('#panel').is_visible():
            press('Escape')
        assert page.evaluate('debugGame().focus') == 8
    press('x')
    press('x')
    press('Space')
    page.wait_for_function('debugGame().time>1233', timeout=90000)
    press('Space')
    if folder:
        page.screenshot(path=folder / ('detour.png' if change else 'idle.png'))
    raids = page.evaluate("""debugWorld().trips.filter(t=>t.kind==='theft' && t.to==='garden')
        .map(t=>t.redTeam.map(a=>a.number))""")
    assert raids == ([] if change else [[4, 5, 6]]), raids
    assert not errors, errors
    print('Switched to Plum #9' if change else 'Held trail', '· local parties', raids, flush=True)
    page.close()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as directory:
        snapshot = Path(directory) / 'local.json'
        run(['node', ROOT / 'tests/campaign-run.js', 'trail', '--seed', '42', '--at', '1351',
             '--save', snapshot], check=True)
        fixture = snapshot.read_text()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for change in (False, True):
            play(browser, fixture, change, args.screenshots)
        browser.close()
