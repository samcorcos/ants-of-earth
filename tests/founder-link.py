"""Check two first-flight forecasts from release-opportunity.js with desktop controls."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def check(browser, origin, args, key, width, expected, realized):
    raw = (args.folder / f'first-{key}-landing.json').read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(viewport={'width': width, 'height': 760}, storage_state=storage)
    p.set_default_timeout(90000)
    p.set_default_navigation_timeout(90000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    panel = p.locator('#panel')
    press = p.keyboard.press

    def snap(name):
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'{key}-{name}.png')

    try:
        p.goto(origin)
        expect(p.locator('#pauseLabel')).to_be_visible()
        press('b')
        panel.locator('.places [data-act="site:garden"]').click()
        expect(panel).not_to_contain_text('Inspect Worker 01')
        panel.locator('[data-act="visit:garden"]').click()
        press('b')
        link = panel.locator('[data-act="inspect:0"]')
        expect(link).to_contain_text(expected+' expected · '+realized+' for her')
        expect(panel.locator('[data-act="lineages"]')).to_have_count(0)
        link.scroll_into_view_if_needed()
        snap('choice')
        link.click()
        expect(panel).to_contain_text('Raised in generation 1')
        expect(panel).to_contain_text('Local climate '+realized)
        snap('worker')
        print('PASS', key, width, expected, realized, flush=True)
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=90000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        check(browser, origin, args, 'sun', 1024, '+15%', '+17%')
        check(browser, origin, args, 'delegate', 1280, '-7%', '-7%')
        browser.close()
