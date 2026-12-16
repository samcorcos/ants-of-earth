"""Edit the next marked trip before the first deposit. Queue an east shaft on the return."""
from argparse import ArgumentParser
from pathlib import Path
import re
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect
from browser_server import fixture_origin as origin
from earned_tools import show_all

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root / 'dist')
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--sites', nargs='+', choices=['north', 'south', 'canal'], default=['north', 'canal'])
parser.add_argument('--runs', nargs='+', choices=['direct', 'rim'], default=['direct', 'rim'])
parser.add_argument('--fixtures', type=Path)
parser.add_argument('--macro', action='store_true', help='Inspect the north worker on the first return')
parser.add_argument('--trunk', action='store_true', help='Switch policies while returning')
parser.add_argument('--east', action='store_true', help='Compare the new entrance, clear the marked trail and repeat')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist / 'Ants-of-Earth.html').read_bytes()

with sync_playwright() as pw:
    flags = ['--enable-unsafe-swiftshader'] if args.macro else []
    browser = pw.chromium.launch(executable_path=which('chromium'), args=flags, timeout=180000)
    errors = []
    expect.set_options(timeout=120000)
    for site in args.sites:
        if args.fixtures:
            save = (args.fixtures/(site+'.json')).read_text()
        else:
            load = ['node', 'tests/shaft-window-run.js', '--fixture', site]
            if not args.trunk:
                load.append('--trunk')
            save = check_output(load, cwd=root, text=True)
        state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': save}]}]}
        for run in args.runs:
            p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
            p.on('pageerror', lambda error: errors.append(str(error)))
            p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
            p.set_default_timeout(240000)
            print(site, run, 'restoring the first return', flush=True)
            p.goto(origin+'/', wait_until='domcontentloaded', timeout=300000)

            def snap(key):
                if args.screenshots:
                    p.screenshot(path=args.screenshots/f'{site}-{run}-{key}.jpg', quality=93)

            press = p.keyboard.press
            player = 'debugGame().ants[0]'
            path = p.evaluate(player + '.path')
            start = p.evaluate('debugGame().time')
            policy = p.evaluate('debugGame().lineage.economy.policy')
            # The chamber already unlocked Orders. Check the normal
            # path before enabling the Atlas or changing policy.
            snap('return')
            expect(p.locator('#goal')).to_contain_text('Choose the next trail')
            expect(p.locator('#goal')).to_have_attribute('data-act', 'orders')
            p.locator('#goal').click()
            p.locator('#panel [data-act="plan:0"]').click()
            title = p.locator('#routeTitle')
            expect(title).to_contain_text('Worker 1 · load 2 stored')
            if policy == 'trunk':
                expect(title).to_contain_text('Trunk line +1')
                expect(title).to_contain_text('empty the pantry' if site != 'canal' else 'leave just 1 sugar')
            print(site, run, 'Orders', title.inner_text(), flush=True)
            snap('orders')
            p.locator('[data-act=discard]').click()
            show_all(p)
            target = 'trunk' if args.trunk else 'mesh'
            if policy != target:
                press('Escape')
                p.locator('#panel [data-act=lineages]').first.click()
                p.locator(f'#panel [data-act="lineage:{target}"]').click()
                press('Escape')
            assert p.evaluate('debugGame().lineage.economy.policy') == target
            assert p.evaluate('debugGame().time') == start
            if args.macro and site == 'north':
                before = p.evaluate('JSON.stringify(debugWorld())')
                press('m')
                bar = p.locator('#documentary')
                expect(bar).to_contain_text('River breeze')
                if not p.locator('#field3d').is_visible():
                    bar.locator('[data-film=mode]').click()
                expect(p.locator('#field3d')).to_be_visible()
                snap('breeze')
                bar.locator('[data-film=trail]').click()
                snap('trail')
                press('m')
                assert p.evaluate('JSON.stringify(debugWorld())') == before
            press('b')
            atlas = p.locator('#earth')
            atlas.press('g')
            atlas.press('r')
            expect(atlas).to_have_attribute('aria-label', re.compile('Worker 1 · load 2'))
            hint = atlas.get_attribute('aria-label')
            print(site, run, hint, flush=True)
            assert 'shaft' in hint and ('Trunk line' if args.trunk else 'upkeep') in hint
            choices = [int(s) for s in re.findall('~([0-9]+)s', hint)]
            snap('decision')
            rim = run == 'rim'
            atlas.press('2' if rim else '1')
            apply = p.locator('[data-act=apply]')
            expect(apply).to_have_text('Set trail')
            eta = choices[int(rim)]
            expect(title).to_contain_text('load 2 stored in ~'+str(eta)+'s')
            expect(title).to_contain_text('Current load ~10s')
            snap('choice')
            apply.click()
            assert p.evaluate(player+'.path') == path
            assert p.evaluate(player+'.haul.source') == 0
            assert bool(p.evaluate('debugGame().foods[0].planned.points')) == rim
            for key in ['x', 'x', 'Space']:
                press(key)
            p.wait_for_function('debugGame().stats.delivered===1 && '+player+'.load && '+player+'.x<1450')
            press('Space')
            snap('home')
            quick = (site != 'canal') == rim
            expect(p.locator('#goal')).to_contain_text('Shaft or another load?' if quick or args.trunk else 'One more load?')
            scene = p.locator('#scene')
            if 'View nest' in scene.inner_text():
                scene.click()
            expect(scene).to_contain_text('View yard')
            snap('queue')
            # Center of the east-shaft label in this cutaway at 1280 by 800.
            p.mouse.click(773, 135)
            snap('queued')
            p.wait_for_function(player+".afterDrop?.type==='shaft'")
            queued = p.evaluate('debugGame().time')
            press('Space')
            p.wait_for_function(player+".task==='shaft'")
            p.wait_for_function(player+".task!=='shaft'")
            press('Space')
            memories = p.evaluate("debugWorld().nodes.find(n=>n.id==='home').memories")
            assert len(memories) == 2 and memories[0]['first']
            actual = memories[-1]
            elapsed = actual['end']-start
            assert actual['worker'] == 1 and actual['fate'] == 'Delivered'
            assert abs(elapsed-eta)<.6 and actual['end']-queued>10
            opened = p.evaluate('!!debugGame().shaft')
            sugar = p.evaluate('debugGame().sugar')
            print(site, run, 'load 2 in', round(elapsed, 2), 'vs', eta, 'opened', opened, 'sugar', sugar, flush=True)
            assert opened == (quick or args.trunk)
            assert sugar == (int(quick) if args.trunk else 0 if quick else 5)
            snap('result')
            if args.east and opened:
                start = p.evaluate('debugGame().time')
                credit = p.evaluate('debugGame().lineage.economy.bonus')
                press('b')
                atlas.press('g')
                atlas.press('r')
                expect(atlas).to_have_attribute('aria-label', re.compile('Worker 1 · Repeat'))
                hint = atlas.get_attribute('aria-label')
                print(site, run, hint, flush=True)
                snap('gates')
                seconds = int(re.search(r'East shaft · ~([0-9]+)s', hint).group(1))
                assert ('Trunk +1' in hint) == args.trunk
                atlas.press('1')
                expect(title).to_contain_text('Repeat via main')
                expect(title).to_contain_text(f'East ~{seconds}s')
                if args.trunk:
                    expect(title).to_contain_text('without +1')
                snap('clear')
                p.locator('[data-act=release]').click()
                assert not p.evaluate('debugGame().foods[0].planned')
                press('o')
                snap('repeat')
                p.locator('#panel [data-act="repeat:0"]').click()
                assert p.evaluate(player+'.haul.source') == 0
                assert p.evaluate('debugGame().time') == start
                press('Space')
                p.wait_for_function('debugGame().stats.delivered>=3')
                press('Space')
                trip = p.evaluate("debugWorld().nodes.find(n=>n.id==='home').memories.at(-1)")
                assert trip['worker'] == 1 and trip['fate'] == 'Delivered'
                assert trip['path'][-1]['x'] == trip['shaft']['x']
                assert p.evaluate('debugGame().foods[0].line.slice(0,2).every(p=>p.x===debugGame().shaft.x)')
                assert p.evaluate('debugGame().lineage.economy.bonus') == credit
                elapsed = trip['end'] - start
                print(site, run, 'east in', round(elapsed, 2), 'vs', seconds, 'bonus unchanged', credit, flush=True)
                assert abs(elapsed-seconds)<.6
                press('b')
                atlas.press('g')
                atlas.press('r')
                snap('east')
            assert not errors, errors
            p.close()
    browser.close()
