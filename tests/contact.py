"""Play a first Red sighting from the same earned Crossing save with mouse and touch."""
import argparse
from hashlib import sha256
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost'


def play(browser, build, save, folder, phone):
    tag = 'phone' if phone else 'desktop'
    context = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    size = (390, 844) if phone else (1280, 800)
    page = browser.new_page(storage_state=context, is_mobile=phone, has_touch=phone,
                            viewport=dict(zip(('width', 'height'), size)))
    page.route(ORIGIN + '/', lambda r: r.fulfill(body=build, content_type='text/html'))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(ORIGIN + '/')
    pause = page.locator('#pauseLabel')
    card = page.locator('#opening')
    dispatch = card.locator('[data-act^="opening:track-send-"]')

    def click(selector):
        button = page.locator(selector)
        if phone:
            button.tap(timeout=8000)
        else:
            button.click(timeout=8000)

    def snap(label):
        if folder:
            page.screenshot(path=folder / f'{tag}-{label}.png')

    try:
        expect(pause).to_be_visible()
        assert not page.evaluate('debugGame().contact')
        click('#pause')
        expect(dispatch).to_be_visible(timeout=25000)
        click('#pause')
        expect(pause).to_be_visible()
        expect(dispatch).to_be_visible()
        expect(card).to_contain_text('Red nearby')
        assert not page.evaluate('debugGame().foods[6].seen')
        if phone:
            # A food notification at the same instant used to obscure Look here.
            expect(page.locator('#birth [data-act="locate"]')).to_be_visible()
            toast = page.locator('#toast').bounding_box()
            if toast:
                assert toast['y'] + toast['height'] < page.locator('#birth').bounding_box()['y']
        print(tag, card.inner_text(), flush=True)
        snap('offer')
        click('#opening [data-act^="opening:track-send-"]')
        expect(card).to_contain_text('Tracing')
        mission = page.evaluate('debugGame().track.mission')
        snap('trail')
        click('#clock [data-act="menu"]')
        click('#panel [data-act="save"]')
        page.reload()
        expect(pause).to_be_visible()
        assert page.evaluate('debugGame().track.mission') == mission
        click('#speed')
        click('#pause')
        expect(card).to_contain_text('Delivered', timeout=60000)
        click('#pause')
        report = page.evaluate('debugGame().track.report')
        assert report['food'] == 6 and page.evaluate('debugGame().foods[6].taught')
        snap('return')
        click('#opening [data-act="orders"]')
        expect(page.locator('#panel')).to_contain_text('Peach')
        print(tag, report, flush=True)
        assert not errors, errors
    except Exception:
        snap('failure')
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist/Ants-of-Earth.html')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    build = args.build.read_bytes()
    print('Build', sha256(build).hexdigest(), flush=True)
    with TemporaryDirectory() as d:
        file = Path(d) / 'contact.json'
        run(['node', ROOT / 'tests/contact.js', '--save', file, '--save-only'], check=True)
        save = file.read_text()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            for phone in (False, True):
                play(browser, build, save, args.screenshots, phone)
        finally:
            browser.close()
