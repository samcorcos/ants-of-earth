"""Check the three seed 42 saves from node tests/founding-run.js 42 DIRECTORY."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright

parser = ArgumentParser()
parser.add_argument('directory', type=Path)
parser.add_argument('--build', type=Path, default=Path('dist/Ants-of-Earth.html'))
args = parser.parse_args()
origin = 'http://play.test'

def replay(browser, case):
    value = (args.directory / (case + '.json')).read_text()
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': value}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, storage_state=state)
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.route(origin + '/', lambda route: route.fulfill(path=args.build.resolve()))
    page.set_default_timeout(20000)
    page.goto(origin, timeout=120_000)
    panel = page.locator('#panel')
    brood = page.locator('#stores button').nth(2)
    brood.wait_for()

    def capture(name):
        page.screenshot(path=args.directory / (name + '.jpg'))

    if case == 'before-flight':
        page.keyboard.press('b')
        panel.locator('.places [data-act="site:garden"]').click()
        bud = panel.locator('[data-act="found:3"]')
        bud.scroll_into_view_if_needed()
        assert '3/4 places' in panel.inner_text() and '4/4 places' in panel.inner_text()
        capture('choices')
        bud.click()
        page.keyboard.press('Escape')
        saved = page.evaluate("JSON.parse(localStorage.getItem('ants-of-earth.1'))")
        assert saved['realm']['trips'][0]['duration'] == 50
    elif case == 'none':
        assert 'First egg needs space' in page.locator('#goal').inner_text()
        brood.click()
        assert '2/2 founding brood emerged' in panel.inner_text()
        assert '0 eggs laid here' in panel.inner_text()
        capture('no-dig')
    else:
        brood.click()
        assert '0/2 founding brood emerged' in panel.inner_text()
        capture('garden-secured')
        panel.locator('[data-act="dig:brood"]').click()
        for _ in range(3):
            page.keyboard.press('x')
        if page.locator('#pauseLabel').is_visible():
            page.keyboard.press('Space')
        page.wait_for_function("document.querySelector('#stores button:nth-child(3)').innerText.includes('3')",
                               timeout=60000)
        page.keyboard.press('Space')
        brood.click()
        assert '1 egg laid here' in panel.inner_text()
        assert '5 / 7' in panel.inner_text()
        capture('first-egg')
    assert not errors, errors
    page.close()
    print('Passed', case)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for case in ('before-flight', 'none', 'success'):
        replay(browser, case)
    browser.close()
