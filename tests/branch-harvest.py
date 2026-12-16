"""Replay the earned branches from node tests/branch-harvest-run.js DIR."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, case, fruit):
    source = 'plum' if case == 'kin' else case
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': (args.folder / (source + '.json')).read_text()}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, storage_state=storage)
    page.set_default_timeout(30000)
    page.set_default_navigation_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    panel = page.locator('#panel')
    press = page.keyboard.press
    route = panel.locator('section').filter(has_text='SHARED ROUTE').first

    def snap(name):
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-{name}.png')

    def open_route():
        page.locator('#stores [data-act="workers"]').click()
        panel.locator('[data-act="welcome"]').first.click()

    def until(condition):
        for _ in range(3):
            press('x')
        press('Space')
        page.wait_for_function(condition, timeout=180000)
        press('Space')

    try:
        page.goto(origin, timeout=120_000)
        expect(page.locator('#pauseLabel')).to_be_visible()
        if case == 'kin':
            press('b')
            panel.locator('.places [data-act="site:garden"]').first.click()
            panel.locator('[data-act="branch:garden"]').click()
            panel.locator('[data-act="split:garden"]').click()
            press('Escape')
            assert page.evaluate("debugWorld().nodes.find(n=>n.id==='garden').owner") == 'kin'
            before = page.evaluate('debugWorld().deliveries || 0')
        open_route()
        panel.locator('summary').filter(has_text='Share a fruit patch').first.click()
        expect(panel).to_contain_text('Rose Garden daughter #3 → #11')
        if case == 'kin':
            expect(panel).to_contain_text('independent nest')
            expect(panel).to_contain_text('No return cargo')
        offer = panel.locator(f'[data-act^="harvest:share-"][data-act$="-{fruit}"]').first
        offer.scroll_into_view_if_needed()
        snap('forecast')
        offer.click()
        expect(route).to_contain_text('0/6 sugar packed by #11')
        press('Escape')
        if case == 'kin':
            until('debugGame().harvestPair.delivered != null')
        elif case == 'plum':
            until('debugGame().pledge?.packed === 2')
            open_route()
            expect(route).to_contain_text('2/6 sugar packed by #11')
            snap('packing')
            page.reload()
            expect(page.locator('#pauseLabel')).to_be_visible()
            assert page.evaluate('debugGame().pledge.packed') == 2
            until('debugGame().harvestPair.delivered != null')
        elif case == 'morning':
            until('debugGame().harvestPair.stopped')
        else:
            until('debugGame().harvestPair.host.seeds >= 1')
        open_route()
        pair = page.evaluate('debugGame().harvestPair')
        if case in ('plum', 'kin'):
            assert pair['delivered'] == 6
            expect(route).to_contain_text('Rose Garden received 6 sugar')
        elif case == 'morning':
            assert pair['guest']['seeds'] > pair['host']['seeds']
            expect(route).to_contain_text('Alarm on the trail')
        else:
            assert pair['host']['seeds'] > pair['guest']['seeds']
            expect(route).to_contain_text('Recipient stocked')
        route.scroll_into_view_if_needed()
        snap('returns')
        if case == 'plum':
            route.locator('[data-act^="watch:"]').last.click()
            assert page.evaluate('debugGame().player') == pair['guest']['id']
        if case == 'kin':
            assert page.evaluate('debugWorld().deliveries || 0') == before
            route.locator('[data-act="inspectSite:garden"]').click()
            expect(panel.locator('[data-act="backBranch:garden"]')).to_be_visible()
            snap('independence')
        print('PASS', case, 'seeds', pair['host']['seeds'], pair['guest']['seeds'],
              pair.get('delivered', pair.get('stopped')), flush=True)
    except Exception:
        snap('error')
        print(panel.inner_text()[:1100], errors, flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for key, patch in [('plum', 3), ('morning', 12), ('evening', 13), ('kin', 3)]:
            play(browser, origin, args, key, patch)
        browser.close()
