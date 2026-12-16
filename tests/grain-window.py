"""Desktop replay from node tests/grain-window-run.js DIR, using only controls."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def trial(browser, origin, args, name, morning=False):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': (args.folder / (name + '.json')).read_text()}]}]}
    page = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 768})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(20000)
    panel = page.locator('#panel')
    press = page.keyboard.press

    def button(key):
        return panel.locator(f'[data-act="{key}"]:visible').first

    def snap(label):
        if args.screenshots:
            page.screenshot(path=args.screenshots / (name + '-' + label + '.png'))

    try:
        page.goto(origin, timeout=120_000)
        expect(page.locator('#pauseLabel')).to_be_visible()
        press('b')
        if name == 'departure':
            panel.locator('.places [data-act="site:garden"]').click()
            families = panel.locator('.flight.plan')
            expect(families.nth(0)).to_contain_text('45s after heat')
            expect(families.nth(1)).to_contain_text('45s before heat')
            families.nth(0).scroll_into_view_if_needed()
            snap('flight')
            button('found:0').click()
            assert page.evaluate("debugWorld().trips.some(t => t.kind==='found' && t.lineage.genes.climate > 0)")
            print('PASS alternate gathering hours previewed before flight', flush=True)
            return
        panel.locator('.places [data-act="site:home"]').click()
        button('supply:home').click()
        assert page.evaluate("debugWorld().trips.some(t=>t.kind==='supply'&&t.to==='home')")
        button('lineages').click()
        button('lineage:mill').click()
        button('lineage:reserve').click()
        before = page.evaluate('debugGame().lineage.economy.grain')
        assert page.evaluate('debugGame().lineage.economy.reserve') == 0
        press('Escape')
        page.locator('#stores [data-act="workers"]').click()
        expect(panel).to_contain_text('82s left' if morning else 'Gather seeds in 7s')
        button('inspect:0').click()
        expect(panel).to_contain_text('49s after heat' if morning else '41s before heat')
        snap('inspector')
        press('Escape')
        press('o')
        button('focus:8').click()
        if panel.is_visible():
            press('Escape')
        assert page.evaluate('debugGame().focus') == 8
        press('x')
        press('x')
        press('Space')
        page.wait_for_function(f'debugGame().lineage.economy.grain >= {before + 3}', timeout=150000)
        press('Space')
        press('Escape')
        button('lineages').click()
        panel.locator('summary', has_text='Damp shelf').click()
        button('lineage:shelf-3').click()
        expect(panel).to_contain_text('3 seeds · ready in')
        snap('shelf')
        page.reload()
        expect(page.locator('#pauseLabel')).to_be_visible()
        assert page.evaluate('debugGame().lineage.economy.tray.n') == 3
        print('PASS', name, 'refilled the granary, opened a shelf and reloaded', flush=True)
    except Exception:
        snap('error')
        print(panel.inner_text()[:1000], errors, flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True, parents=True)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        trial(browser, origin, args, 'departure')
        trial(browser, origin, args, 'garden-0-270', True)
        trial(browser, origin, args, 'garden-1-610')
        browser.close()
