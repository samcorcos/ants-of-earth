"""Build then run python3 tests/red-strategy.py [--screenshots /tmp/flank]."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from browser_server import serve_fixture, fixture_origin as origin
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
args = ArgumentParser()
args.add_argument('--screenshots', type=Path)
folder = args.parse_args().screenshots
if folder:
    folder.mkdir(exist_ok=True, parents=True)
with TemporaryDirectory() as tmp:
    save = Path(tmp)/'flank.json'
    run(['node', 'tests/red-strategy-run.js', '42', '--save', save], cwd=root, check=True)
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save.read_text()}]}]}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for defend in (False, True):
        page = browser.new_page(viewport={'width': 1280, 'height': 720}, storage_state=state)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        serve_fixture(page, root / 'dist' / 'Ants-of-Earth.html')
        page.goto(origin+'/')
        expect(page.locator('#distress')).to_contain_text('NW flank')
        if folder and not defend:
            page.screenshot(path=folder/'flank.png')
        if defend:
            page.locator('#distress [data-act="distress"]').click()
            expect(page.locator('.d-queue')).to_contain_text('Red changed direction.')
            if folder:
                page.screenshot(path=folder/'counterplay.png')
            page.locator('.d-queue [data-act="post:home"]').click()
            page.keyboard.press('Escape')
            assert page.evaluate('debugWorld().nodes[0].defense') == 1
        for _ in range(3):
            page.keyboard.press('x')
        if page.locator('#pauseLabel').is_visible():
            page.keyboard.press('Space')
        page.wait_for_function("!debugWorld().trips.some(t=>t.flank)", timeout=90000)
        result = page.evaluate("debugWorld().log.findLast(e=>/Red took|Guards repelled|scattered Red/.test(e.text)).text")
        print(result)
        assert ('Guards repelled' if defend else 'Red took 8') in result
        assert not errors, errors
        page.close()
    browser.close()
