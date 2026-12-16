"""Desktop replay of the corridor experiment. First prepare DIR with tests/corridor.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, case):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': (args.folder / f'{case}.json').read_text()}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 844}, storage_state=state)
    page.set_default_timeout(60000)
    page.set_default_navigation_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    panel = page.locator('#panel')
    press = page.keyboard.press
    closed = case.startswith('close')
    garden = "debugWorld().nodes.find(n=>n.id==='garden')"
    creek = "debugWorld().nodes.find(n=>n.id==='creek')"
    desert = "debugWorld().nodes.find(n=>n.id==='desert')"

    def act(key):
        page.locator(f'[data-act="{key}"]:visible').first.click()

    def atlas(name):
        press('b')
        panel.locator(f'.places [data-act="site:{name}"]').first.click()

    def snap(key, target):
        target.scroll_into_view_if_needed()
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-{key}.png')

    def until(condition, speed='4×'):
        # Visiting another nest may preserve the current speed. Avoid cycling
        # from 4× through 8× and back to 1× for the second trip.
        rates = ('1×', '2×', '4×', '8×')
        current = page.locator('#speed')
        for _ in range((rates.index(speed) - rates.index(current.inner_text())) % len(rates)):
            press('x')
        expect(current).to_have_text(speed)
        press('Space')
        page.wait_for_function(condition, timeout=360000)
        press('Space')

    try:
        page.goto(origin)
        expect(page.locator('#pauseLabel')).to_be_visible()
        if case == 'plum':
            atlas('garden')
            act('visit:garden')
            press('b')
            panel.locator('.mapTabs [data-act="lineages"]').click()
            preview = panel.locator('summary').filter(has_text='Next founding flight')
            preview.click()
            expect(panel).to_contain_text('-5% at Willow Creek')
            expect(panel).to_contain_text('+18% at Willow Creek')
            expect(panel).to_contain_text('affects the next flight immediately')
            snap('preview', panel.locator('strong', has_text='Open · Canopy walkers').first)
            act('lineage:close')
            expect(preview).to_contain_text('local mates only')
            assert not page.evaluate('debugGame().lineage.corridor')
            press('Escape')
            atlas('home')
            act('visit:home')
            atlas('garden')
            act('branch:garden')
            act('split:garden')
            assert page.evaluate(garden + '.owner') == 'kin'
            assert not page.evaluate(garden + '.sim.lineage.corridor')
            press('Escape')
            assert page.evaluate('debugGame().ants.find(a => a.id === debugGame().player).auto')
            page.locator('#stores [data-act="workers"]').click()
            act('welcome')
            panel.locator('summary', has_text='Share a fruit patch').click()
            expect(panel).to_contain_text('Any worker can take the last fruit, but only #11 packs this gift')
            gift = panel.locator('[data-act^="harvest:share-"][data-act$="-3"]').first
            expect(gift).to_be_enabled()
            snap('competition', gift)
            gift.click()
            expect(panel).to_contain_text('0/6 sugar packed by #11')
        elif case.endswith('intent'):
            act('distress')
            alert = panel.locator('.d-kin')
            forecast = 'Local · cooler' if closed else 'Canopy walkers'
            expect(alert).to_contain_text(forecast)
            expect(alert).to_contain_text('None of your nests')
            expect(alert).not_to_contain_text('Compare flights')
            snap('warning', alert)
            alert.locator('[data-act="inspectSite:garden"]').click()
            expect(panel).to_contain_text(forecast)
            expect(panel).to_contain_text('Reunite now')
            snap('response', panel.locator('[data-act="reunite:garden"]'))
            if closed:
                press('Escape')
                until(creek + ".owner==='kin' && !debugWorld().trips.some(t=>t.from==='home' || t.to==='home' || t.route?.includes('home'))", '8×')
                atlas('creek')
                act('backBranch:creek')
                act('steward:creek')
                assert page.evaluate("debugWorld().active") == 'creek'
                press('b')
                panel.locator('.mapTabs [data-act="lineages"]').click()
                row = panel.locator('.ancestry .branch').first
                row.locator('summary').first.click()
                expect(row).to_contain_text('Gen 2 · Local cooler')
                expect(row).to_contain_text('Expected +18% · sampled +19%')
                snap('local-founder', row.locator('.founding-trace'))
            else:
                act('reunite:garden')
                deadline = page.evaluate(garden + '.intent.at')
                press('Escape')
                until(f'debugWorld().time >= {deadline + 1}', '8×')
                assert page.evaluate(garden + '.owner') == 'us'
                assert not page.evaluate("debugWorld().trips.some(t=>t.kind==='kin')")
                assert page.evaluate(creek + '.owner') == 'wild'
        else:
            atlas('desert')
            panel.locator('summary', has_text='Choose which sister').click()
            migrant = panel.locator('[data-act^="chooseMigrant:desert:"]', has_text='Send #4 ')
            expect(migrant).to_contain_text('+6% sugar there' if closed else '+5% sugar there')
            expect(migrant).to_contain_text('On arrival · Gather seeds')
            snap('decision', migrant)
            migrant.click()
            expect(panel).to_contain_text('Worker 4 leaves Willow Creek')
            press('Escape')
            until(desert + '.sim.time >= 264.8')
            atlas('desert')
            act('visit:desert')
            page.locator('#stores [data-act="workers"]').click()
            panel.locator('.labor .list', has_text='Worker 02').locator('[data-act^="watch:"]').click()
            page.locator('#stores [data-act="workers"]').click()
            act('welcome')
            panel.locator('summary', has_text='Share a fruit patch').click()
            expect(panel).to_contain_text('Local #2')
            expect(panel).to_contain_text('Willow Creek #4 → #4')
            expect(panel).to_contain_text('only #4 packs this gift')
            pick = panel.locator('[data-act^="harvest:home-"][data-act$="-3"]').first
            snap('pair', pick)
            pick.click()
            press('Escape')
            press('b')
            act('planwork:desert')
            press('Escape')
            until('debugGame().harvestPair.guest.loads >= 2')
            page.locator('#stores [data-act="workers"]').click()
            act('welcome')
            route = panel.locator('section', has_text='SHARED ROUTE').first
            pair = page.evaluate('debugGame().harvestPair')
            assert pair['guest']['seeds'] == (2 if closed else 1)
            assert pair['guest']['grain'] == ('stored' if closed else 'closed')
            assert page.evaluate('debugGame().rooms') == 2
            visitor = route.locator('.list', has_text='Willow Creek #4 → #4')
            expect(visitor).to_contain_text('4 sugar · 2 seeds' if closed else '4 sugar · 1 seed')
            expect(visitor).to_contain_text('grain stored' if closed else 'outside her gathering hours')
            expect(panel).to_contain_text('the visitor +19%' if closed else 'the visitor -2%')
            snap('second-return', route)
        print('PASS', case, flush=True)
    except Exception:
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-error.png')
        print(panel.inner_text()[-1100:], errors, flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    cases = ('plum', 'open-intent', 'close-intent', 'open-choose', 'close-choose')
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--case', choices=cases, action='append')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=60000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for key in args.case or cases:
            play(browser, origin, args, key)
        browser.close()
