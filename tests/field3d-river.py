"""View and finish earned Sunrise crossings in the regular Chromium game."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root/'dist')
parser.add_argument('--saves', type=Path)
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--cases', nargs='+')
parser.add_argument('--bend', choices=['near', 'far'], help='Right-click the nearer or farther point on the ledge')
parser.add_argument('--finish', action='store_true', help='Finish the flood and exposed trips in the client')
args = parser.parse_args()
cases = args.cases or (['low', 'rise', 'flood'] if args.bend else ['low', 'rise', 'flood', 'ramp', 'cut'])
if args.bend and set(cases) - {'low', 'rise', 'flood'}:
    parser.error('Start on the ledge midpoint to test a bend')
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist/'Ants-of-Earth.html').read_bytes()

with TemporaryDirectory() as directory, sync_playwright() as pw:
    saves = args.saves or Path(directory)
    if not args.saves:
        for name in ['sunrise', 'field3d-river']:
            run(['node', f'tests/{name}-run.js', saves], cwd=root, check=True)
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    errors = []
    expect.set_options(timeout=90000)
    for name in cases:
        save = (saves/f'lens-{name}.json').read_text()
        state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': save}]}]}
        p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 800})
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
        p.set_default_timeout(90000)
        p.goto(origin+'/')
        press = p.keyboard.press

        def snap(key):
            if args.screenshots:
                p.screenshot(path=args.screenshots/f'{name}-{key}.jpg', quality=95)

        before = p.evaluate('JSON.stringify(debugWorld())')
        start = p.evaluate('debugWorld().time')
        press('m')
        bar = p.locator('#documentary')
        expect(bar).to_be_visible()
        if name != 'cut':
            expect(bar).to_contain_text('Sunrise ledge')
        if not p.locator('#field3d').is_visible():
            bar.locator('[data-film=mode]').click()
        expect(p.locator('#field3d')).to_be_visible()
        snap('north')
        if args.bend:
            near = args.bend == 'near'
            marker = (500, 365) if near else (640, 120)
            p.mouse.move(*marker)
            tip = p.locator('#fieldTip')
            estimate = 'flood risk ~1s' if near and name == 'flood' else '~27s' if near else '~30s'
            expect(tip).to_have_text('Keep ~32s · Right-click '+estimate)
            snap('preview')
            print(name, tip.inner_text(), flush=True)
        else:
            bar.locator('[data-film=trail]').click()
            expect(bar).to_contain_text('Lock north')
            snap('trail')
        assert p.evaluate('JSON.stringify(debugWorld())') == before
        print(name, p.evaluate('debugGame().time'), flush=True)
        if args.bend:
            plan = p.evaluate('JSON.stringify(debugGame().foods[12].planned)')
            p.mouse.click(*marker, button='right')
            p.wait_for_function("debugGame().ants[0].reason.includes('via your marker')")
            point = p.evaluate('debugGame().ants[0].path[0]')
            assert abs(point['x']-2339) < 36 and 895 <= point['y'] <= 1380
            assert p.evaluate('JSON.stringify(debugGame().foods[12].planned)') == plan
            snap('marker')
            print(name, args.bend, point, flush=True)
        if args.bend or args.finish and name in ['flood', 'cut']:
            if not args.bend:
                press('Space')
                p.wait_for_function('!debugGame().ants[0].load || debugGame().time>'+str(p.evaluate('debugGame().time')+2))
                press('Space')
                snap('underway')
            press('m')
            for key in ['x', 'x', 'x', 'Space']:
                press(key)
            record = "debugWorld().nodes.find(n=>n.id==='creek').memories?.[0]"
            p.wait_for_function('!!'+record, timeout=150000)
            press('Space')
            actual = p.evaluate(record)
            elapsed = round(actual['end']-start, 1)
            print(name, actual['fate'], elapsed, flush=True)
            loss = name == 'cut' or name == 'flood' and args.bend == 'near'
            assert actual['fate'] == ('Sunrise flood · load lost' if loss else 'Delivered')
            if args.bend:
                expected = 1.1 if loss else 27.1 if near else 30.4
                assert abs(elapsed-expected) < .2
        p.close()
    assert not errors, errors
    browser.close()
