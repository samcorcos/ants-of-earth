"""Compare two earned families, then change one worker's next search via Orders."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, width, name):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': (args.folder / f'{name}.json').read_text()}]}]}
    page = browser.new_page(viewport={'width': width, 'height': 844}, storage_state=state)
    page.set_default_timeout(30000)
    page.set_default_navigation_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    panel = page.locator('#panel')
    press = page.keyboard.press

    def snap(label, target):
        target.scroll_into_view_if_needed()
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{name}-{width}-{label}.png')
        print('checked', width, name, label, flush=True)

    def branch(site):
        press('b')
        panel.locator('.mapTabs [data-act="lineages"]').first.click()
        row = panel.locator('.ancestry .branch').filter(
            has=page.locator('.branch-title').filter(has_text=site)).first
        row.locator('summary').first.click()
        return row

    try:
        page.goto(origin)
        expect(page.locator('#pauseLabel')).to_be_visible()
        if name == 'plum':
            row = branch('Rose Garden')
            costs = row.locator('.branch-cost')
            expect(costs).to_contain_text('Oak Hollow')
            expect(costs).to_contain_text('Rose Garden')
            assert costs.locator('tbody tr').count() == 2
            snap('crew', costs)
        elif name == 'mixed-720':
            row = branch('Willow Creek')
            trace = row.locator('.founding-trace')
            expect(trace).to_contain_text('Gen 1 · Sun runners')
            expect(trace).to_contain_text('Gen 2 · Canopy walkers')
            expect(trace).to_contain_text('Expected -5% · sampled -2%')
            assert trace.locator('li').count() == 3
            assert not row.locator('.branch-cost').count()
            snap('trace', trace)
        else:
            row = branch('Rose Garden')
            expect(panel.locator('.living-family')).to_contain_text('One migrant keeps her birth family')
            expect(panel.locator('.living-family')).not_to_contain_text('earlier family')
            expect(row.locator('.founding-trace')).to_contain_text('Expected +15% · sampled +17%')
            card = row.locator('.branch-worker')
            expect(card).to_contain_text('#3 at Rose Garden → Worker 11')
            expect(card).to_contain_text('Local climate +4%')
            expect(card).to_contain_text('Inherited Roam')
            expect(card).to_contain_text('Scouting now · Searching for fresh supplies')
            expect(card).to_contain_text('Seed gathering stops 49s after heat begins')
            expect(card).to_contain_text('#11 · 6 sugar · 1 seed')
            snap('migrant', card)
            card.locator('[data-act^="inspect:"]').click()
            expect(panel).to_contain_text('originally Worker 3')
            expect(panel).to_contain_text('Local climate +4%')
            expect(panel).to_contain_text('Seed gathering stops 49s after heat begins')
            expect(panel).to_contain_text('Searching for fresh supplies')
            snap('worker', panel.locator('.labor .worker-log'))
            press('Escape')
            branch('Rose Garden').locator('.branch-worker [data-act="orders"]').click()
            standing = panel.locator('#standing')
            if not standing.evaluate('e=>e.open'):
                standing.locator('summary').first.click()
            search = panel.locator('details').filter(
                has=page.locator('summary').filter(has_text='Search · Roam')).last
            if not search.evaluate('e=>e.open'):
                search.locator('summary').first.click()
            snap('order', panel.locator('[data-act="search:fan"]'))
            worker = "debugGame().ants.find(a=>a.number===11 && !a.rival)"
            current = page.evaluate(worker + '.target')
            panel.locator('[data-act="search:fan"]').click()
            assert page.evaluate(worker + '.target') == current
            press('Escape')
            press('Space')
            page.wait_for_function(worker + ".reason.includes('Sweeping unvisited ground')", timeout=60000)
            press('Space')
            row = branch('Rose Garden')
            card = row.locator('.branch-worker')
            expect(card).to_contain_text('Your Fan out order sets her next search')
            expect(card).to_contain_text('Scouting now · Sweeping unvisited ground')
            expect(card).to_contain_text('Inherited Roam')
            snap('override', card)
            card.locator('[data-act^="inspect:"]').click()
            expect(panel).to_contain_text('scouting order overrides her preference')
            expect(panel).to_contain_text('Sweeping unvisited ground')
            assert page.evaluate(worker + '.career.inherited.search') == 'classic'
        print('PASS', name, width, flush=True)
    except Exception:
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{name}-{width}-error.png')
        print(panel.inner_text()[-1400:], errors, flush=True)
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
    expect.set_options(timeout=30000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for width in (1280, 1024):
            for key in ('mixed-180', 'mixed-720', 'plum'):
                play(browser, origin, args, width, key)
        browser.close()
