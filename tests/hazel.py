"""Trace a public Hazel Avenue crossing to the original peach and back."""
from argparse import ArgumentParser
from pathlib import Path
import re
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root/'dist')
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--challenge', action='store_true')
parser.add_argument('--macro', action='store_true', help='Inspect the loaded worker in the breeze')
parser.add_argument('--sites', nargs='+', choices=['north', 'south', 'canal'])
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist/'Ants-of-Earth.html').read_bytes()

with sync_playwright() as pw:
    flags = ['--enable-unsafe-swiftshader'] if args.macro else []
    browser = pw.chromium.launch(executable_path=which('chromium'), args=flags)
    errors = []
    expect.set_options(timeout=60000)
    for i, seed, name in [(0, 1800001391, 'American River · north side'),
                          (1, 1800001446, 'American River'), (2, 1800001502, 'Folsom South Canal')]:
        if args.sites and ['north', 'south', 'canal'][i] not in args.sites:
            continue
        p = browser.new_page(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
        p.set_default_timeout(90000)
        p.goto(origin+'/')
        press = p.keyboard.press

        def act(key):
            p.locator(f'[data-act="{key}"]:visible').first.click()

        def snap(key):
            if args.screenshots:
                p.screenshot(path=args.screenshots/f'{i}-{key}.jpg', quality=94)

        for key in ['menu', 'showAll', 'restart', 'place', 'chooseLand']:
            act(key)
        p.locator(f'[data-hazel="{i}"]').click()
        if i == 1:
            p.locator('#land').press('ArrowUp')
            expect(p.locator('#patch')).to_contain_text('Simulated paths may cross mapped water')
            expect(p.locator('#patch')).not_to_contain_text('Hazel Ave')
            p.locator('#land').press('ArrowDown')
        expect(p.locator('#patch')).to_contain_text('Hazel Ave')
        print(name, p.locator('#patch').inner_text(), flush=True)
        snap('start')
        p.locator('#settleLand').click()
        p.wait_for_function('debugGame().seed==='+str(seed))
        press('b')
        atlas = p.locator('#earth')
        expect(atlas).to_be_visible()
        expect(atlas).to_have_attribute('aria-label', re.compile('Hazel Avenue at '+name))
        snap('atlas')
        before = p.evaluate('JSON.stringify(debugWorld())')
        atlas.press('g')
        atlas.press('r')
        expect(atlas).to_have_attribute('aria-label', re.compile('South rim' if i == 0 else 'North rim'))
        caption = atlas.get_attribute('aria-label')
        choices = [int(n) for n in re.findall('~([0-9]+)s', caption)]
        print(caption, flush=True)
        assert name in caption and 'Worker 1 · first load' in caption and len(choices) == 2
        snap('routes')
        atlas.press('r')
        atlas.press('g')
        atlas.press('-')
        atlas.press('-')
        expect(atlas).to_have_attribute('aria-label', re.compile('Earth atlas'))
        atlas.press('+')
        atlas.press('+')
        expect(atlas).to_have_attribute('aria-label', re.compile('Hazel Avenue at '+name))
        snap('landmark')
        assert p.evaluate('JSON.stringify(debugWorld())') == before
        atlas.press('g')
        atlas.press('r')
        rim = (i != 2) != args.challenge
        atlas.press('2' if rim else '1')
        apply = p.locator('[data-act=apply]')
        expect(apply).to_have_text('Repeat')
        expect(p.locator('#routeTitle')).to_contain_text('first load ~'+str(choices[int(rim)])+'s')
        expect(p.locator('#routeTitle')).to_contain_text('Hazel Ave')
        expect(p.locator('[data-act=resetpath]')).to_contain_text(str(choices[0])+'s')
        expect(p.locator('[data-act=parkWay]')).to_contain_text(str(choices[1])+'s')
        snap('choice')
        start = p.evaluate('debugWorld().time')
        act('apply')
        assert p.evaluate('debugGame().ants[0].haul.source') == 0
        assert bool(p.evaluate('debugGame().foods[0].planned.points')) == rim
        for _ in range(2):
            press('x')
        if args.macro and rim and i in (0, 1):
            p.wait_for_function("debugGame().ants[0].load && debugGame().ants[0].x<1360")
            press('Space')
            saved = p.evaluate('JSON.stringify(debugWorld())')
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
            assert p.evaluate('JSON.stringify(debugWorld())') == saved
            press('Space')
        record = "debugWorld().nodes.find(n=>n.id==='home').memories?.[0]"
        p.wait_for_function('!!'+record, timeout=180000)
        press('Space')
        actual = p.evaluate(record)
        elapsed = actual['end']-start
        print(name, 'rim' if rim else 'direct', actual['fate'], round(elapsed,2), 'vs', choices[int(rim)], flush=True)
        assert actual['worker'] == 1 and actual['fate'] == 'Delivered'
        assert abs(elapsed-choices[int(rim)]) < .6
        press('Escape')
        act('save')
        p.reload()
        assert p.evaluate('debugGame().seed') == seed
        assert p.evaluate('debugGame().ants[0].haul.loads') >= 1
        press('b')
        expect(atlas).to_have_attribute('aria-label', re.compile('Hazel Avenue at '+name))
        atlas.press('g')
        atlas.press('r')
        atlas.press('1')
        expect(apply).to_have_text('Set trail')
        assert not errors, errors
        p.close()
    browser.close()
