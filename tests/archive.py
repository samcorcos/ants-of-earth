"""Run after npm run build. Verify extinction, a living checkpoint, restart and reload."""
import argparse
from pathlib import Path
from shutil import which
import subprocess

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
from browser_server import serve_fixture, fixture_origin as URL
SEED = """
import {createGame} from './src/sim.js'
const s=createGame(801)
s.sugar=0
s.hungry=119.5
console.log(JSON.stringify({s, muted:true, scents:true}))
"""


def test(browser, screenshots):
    fixture = subprocess.check_output(['node', '--input-type=module', '-e', SEED], cwd=ROOT, text=True)
    storage = {'cookies': [], 'origins': [{'origin': URL, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': fixture}]}]}
    page = browser.new_page(storage_state=storage, viewport={'width':1280,'height':720})
    # Restoring a different terrain repaints the whole yard on the first frame.
    page.set_default_timeout(90_000)
    serve_fixture(page, ROOT/'dist/Ants-of-Earth.html')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def click(key):
        page.locator(f'#panel [data-act="{key}"]').click()

    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots/f'{name}.png')

    page.goto(URL)
    expect(page.locator('#pauseLabel')).to_be_visible()
    page.keyboard.press('Space')
    expect(page.locator('#panel h1')).to_have_text('The last worker')
    if not page.locator('#panel [data-act=archive]').is_visible():click('showAll')
    click('archive')
    expect(page.locator('.archives article')).to_contain_text('sugar exhausted')
    capture('extinction')
    page.keyboard.press('Escape')
    expect(page.locator('#panel h1')).to_have_text('The last worker')
    click('season:lean')
    page.keyboard.press('Escape')
    click('restart')
    click('season:crossing')
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    page.keyboard.press('Escape')
    if not page.locator('#panel [data-act=archive]').is_visible():click('showAll')
    click('archive')
    expect(page.locator('.archives article')).to_have_count(2)
    capture('archive')
    page.get_by_role('button', name='Return before loss').click()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugGame().seed===801 && !debugGame().over && debugGame().hungry===119.5')
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    page.keyboard.press('Escape')
    if not page.locator('#panel [data-act=archive]').is_visible():click('showAll')
    click('archive')
    expect(page.locator('.archives article')).to_have_count(3)
    page.locator('.archives article').first.get_by_role('button', name='Resume').click()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugGame().mode==="crossing"')
    assert not errors, errors
    print('Extinction, restart, reload and two-way restore verified.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            test(browser, args.screenshots)
        finally:
            browser.close()
