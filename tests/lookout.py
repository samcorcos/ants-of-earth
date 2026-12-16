"""Play a saved first pursuit, step clear of Red's gate and shadow a departure."""
import argparse
import gzip
from hashlib import sha256
from pathlib import Path
from shutil import which
from browser_server import serve_fixture, fixture_origin as origin
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--build', type=Path, default=ROOT / 'dist/Ants-of-Earth.html')
args = parser.parse_args()
raw = gzip.decompress((ROOT / 'tests/fixtures/saves/lookout-v6.json.gz').read_bytes()).decode()
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': raw}]}]}
print('Build', sha256(args.build.read_bytes()).hexdigest(), flush=True)


def play(browser):
    errors = []
    page = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(90000)
    serve_fixture(page, args.build)
    card = page.locator('#opening')
    pause = page.locator('#pause')
    paused = page.locator('#pauseLabel')

    def capture(name):
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=args.screenshots / (name+'.png'))
        print(name, page.evaluate('debugGame().time'), card.inner_text(), flush=True)

    try:
        page.goto(origin)
        expect(paused).to_be_visible(timeout=90000)
        assert page.evaluate("debugGame().ants[0].task==='shadow'")
        pause.click()
        watch = card.locator('[data-act="opening:track-watch-0"]')
        expect(watch).to_be_visible(timeout=90000)
        pause.click()
        expect(paused).to_be_visible()
        expect(card).to_contain_text('Red entrance')
        capture('01-entrance')
        watch.click()
        assert page.evaluate("debugGame().ants[0].task==='move'")
        post = page.evaluate('debugGame().track.lookout.post')
        page.reload()
        expect(paused).to_be_visible(timeout=90000)
        assert page.evaluate('debugGame().track.lookout.post') == post
        pause.click()
        expect(card).to_contain_text('Two Red left southwest', timeout=120000)
        pause.click()
        expect(paused).to_be_visible()
        assert page.evaluate('debugGame().ants[0].health===1')
        capture('02-pair')
        tail = card.locator('[data-act^="opening:track-tail-"]')
        target = int(tail.get_attribute('data-act').split('-')[-1])
        tail.click()
        assert page.evaluate('debugGame().ants[0].shadowId') == target
        assert page.evaluate("debugGame().ants[0].task==='shadow'")
        page.keyboard.press('r')
        assert page.evaluate("debugGame().ants[0].task==='flee'")
        assert not errors, errors
        print('Shadowed', target, 'and retreated', flush=True)
    except Exception:
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=args.screenshots/'failure.png')
        raise
    finally:
        page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
    try:
        play(browser)
    finally:
        browser.close()
