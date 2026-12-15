"""Build first, then run python tests/ancestry.py against a seven-site campaign."""
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'dist' / 'Ants-of-Earth.html'


def play(page):
    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click(timeout=5000)

    page.route('http://127.0.0.1/yard', lambda route: route.fulfill(path=BUILD))
    page.goto('http://127.0.0.1/yard')
    expect(page.locator('#pauseLabel')).to_be_visible()
    page.keyboard.press('b')
    page.locator('.mapTabs [data-act="lineages"]').click()
    branches = page.locator('.ancestry .branch')
    expect(branches).to_have_count(7)
    expect(branches.first).to_contain_text('Here')
    row = branches.nth(1)
    row.locator('summary').click()
    expect(row).to_contain_text('Scent gap')
    assert page.locator('#panel').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    target = row.locator('[data-act^="site:"]').get_attribute('data-act').split(':')[1]
    click('site:'+target)
    expect(page.locator(f'.places .active[data-act="site:{target}"]')).to_be_visible()
    page.locator('.mapTabs [data-act="lineages"]').click()
    row.locator('summary').click()
    click('visit:'+target)
    assert page.evaluate('debugWorld().active') == target
    page.keyboard.press('b')
    page.locator('.mapTabs [data-act="lineages"]').click()
    name = page.evaluate('debugWorld().nodes.find(n=>n.id===debugWorld().active).name')
    expect(branches.first).to_contain_text(name)
    expect(branches.first).to_contain_text('Here')


if __name__ == '__main__':
    with TemporaryDirectory() as folder:
        path = Path(folder) / 'save.json'
        run(['node', ROOT / 'tests/campaign-run.js', 'trail', '--qualified', '--save', path], check=True)
        state = {'cookies': [], 'origins': [{'origin': 'http://127.0.0.1', 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': path.read_text()}]}]}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        errors = []
        for width,height in [(1366,768),(390,844)]:
            page = browser.new_page(viewport={'width':width,'height':height}, storage_state=state)
            page.on('pageerror', lambda error: errors.append(str(error)))
            play(page)
            assert not errors,errors
            print('PASS',width,'comparison, atlas selection and branch visit')
            page.close()
        browser.close()
