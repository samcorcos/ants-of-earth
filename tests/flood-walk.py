"""Replay a real bend from Earth to ground, then use or reject it against live water."""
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
parser.add_argument('--challenge', action='store_true', help='Take the exposed route despite its warning')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist/'Ants-of-Earth.html').read_bytes()

with TemporaryDirectory() as directory, sync_playwright() as pw:
    saves = args.saves or Path(directory)
    if not args.saves:
        run(['node', 'tests/sunrise-run.js', saves], cwd=root, check=True)
        run(['node', 'tests/flood-walk-run.js', saves, '--saves-only'], cwd=root, check=True)
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []
    expect.set_options(timeout=90000)
    cases = [(235, 13, 'Direct')] if args.challenge else [(235, 13, 'Ledge'), (200, 48, 'Direct')]
    for age, left, route in cases:
        save = (saves/f'river-{age}.json').read_text()
        state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': save}]}]}
        p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 800},
                             reduced_motion='reduce' if age == 200 else 'no-preference')
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
        p.set_default_timeout(90000)
        p.goto(origin+'/')
        press = p.keyboard.press
        atlas = p.locator('#earth')

        def snap(name):
            if args.screenshots:
                p.wait_for_timeout(700)
                p.screenshot(path=args.screenshots/f'{age}-{name}.jpg', quality=96)

        def check(text):
            label = atlas.get_attribute('aria-label')
            assert text in label, label
            assert str(left)+'s sugar' in label, label

        def click(action):
            p.locator(f'[data-act="{action}"]:visible').first.click()

        before = p.evaluate('JSON.stringify(debugWorld())')
        start = p.evaluate('debugWorld().time')
        press('b')
        box = atlas.bounding_box()
        atlas.click(position={'x': 440*box['width']/650, 'y': 427*box['height']/460})
        assert 'Earth atlas' in atlas.get_attribute('aria-label')
        records = p.get_by_label('Locate a saved journey')
        options = records.locator('option').all_text_contents()
        index = next(i for i, title in enumerate(options) if 'Willow Creek · Worker 1' in title and 'Sunrise' in title)
        snap('1-earth')
        if age == 235:
            atlas.click(position={'x': 110*box['width']/650, 'y': 155*box['height']/460})
            expect(records).to_have_value(options[index])
        else:
            records.select_option(index=index)
        check('California · Willow Creek')
        atlas.press('Enter')
        check('Fair Oaks · Willow Creek')
        snap('2-river')
        atlas.press('Enter')
        check('Saved route · Willow Creek')
        check('Direct flood risk' if age == 235 else 'Direct ~46s')
        snap('3-ground')
        if age == 235:
            for name in ['Fair Oaks', 'California', 'Earth']:
                atlas.press('-')
                check(name+' · Willow Creek')
            snap('4-return')
            atlas.press('g')
            assert 'Earth atlas' in atlas.get_attribute('aria-label')
            expect(records).to_have_value(options[0])
            records.select_option(index=index)
            for _ in range(2):
                atlas.press('Enter')
        assert p.evaluate('JSON.stringify(debugWorld())') == before
        atlas.press('Enter')
        expect(p.locator('.trace-fate')).to_contain_text('Delivered')
        gather = p.locator('button.crossing')
        gather.scroll_into_view_if_needed()
        snap('5-memory')
        gather.click()
        expect(p.locator('#routeTitle')).to_contain_text('SUNRISE')
        snap('6-bend')
        if route == 'Direct':
            click('resetpath')
            expect(p.locator('#routeTitle')).to_contain_text('flood risk in ~25s' if args.challenge else '~46s')
        else:
            expect(p.locator('#routeTitle')).to_contain_text('~64s')
        snap('7-choice')
        assert p.evaluate('debugWorld().time') == start
        click('apply')
        points = p.evaluate('debugGame().foods[12].planned.points')
        assert bool(points) == (route == 'Ledge')
        press('x')
        press('x')
        press('Space')
        record = f"debugWorld().nodes.find(n=>n.id==='creek').memories.find(r=>r.worker===1&&r.end>{start})"
        p.wait_for_function('!!'+record, timeout=150000)
        press('Space')
        actual = p.evaluate(record)
        assert actual['fate'] == ('Sunrise flood · load lost' if args.challenge else 'Delivered'), actual['fate']
        elapsed = round(actual['end']-start, 1)
        expected = 25 if args.challenge else 63.8 if age == 235 else 46.3
        assert abs(elapsed-expected) < 0.2
        print('Willow', age, route, 'Worker 1', actual['fate'], elapsed, 'seconds', flush=True)
        if args.challenge:
            press('b')
            options = records.locator('option').all_text_contents()
            index = next(i for i, title in enumerate(options) if 'Willow Creek · Worker 1' in title and 'Sunrise flood · load lost' in title)
            records.select_option(index=index)
            atlas.press('Enter')
            check_loss = atlas.get_attribute('aria-label')
            assert 'Saved route' in check_loss and 'Sunrise flood · load lost' in check_loss, check_loss
            snap('8-loss')
            frozen = p.evaluate('JSON.stringify(debugWorld())')
            atlas.press('Enter')
            expect(p.locator('.trace-fate')).to_contain_text('Sunrise flood')
            draft = p.locator('.trace-draft')
            expect(draft).to_contain_text('Sunrise ledge')
            expect(draft.locator('.crossing')).to_have_count(0)
            draft.locator('[data-act^="oldTrail:"]').click()
            expect(p.locator('#routeTitle')).to_contain_text('Peach · carrier · flood risk')
            expect(p.locator('[data-act="apply"]')).to_have_text('Set trail')
            assert p.evaluate('debugGame().foods[12].planned.points') == []
            snap('9-review')
            click('discard')
            assert p.evaluate('JSON.stringify(debugWorld())') == frozen
        p.close()
    assert not errors, errors
    browser.close()
