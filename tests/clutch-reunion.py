"""Desktop controls for the earned Canopy meal and reunion in clutch-reunion.js."""
from argparse import ArgumentParser
import gzip
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args):
    fixture = Path(__file__).parent / 'fixtures' / 'saves' / 'kin-notice-v8.json.gz'
    raw = gzip.decompress(fixture.read_bytes()).decode()
    if args.folder:
        replay = json.loads((args.folder / 'decision-shade-fruit.json').read_text())
        older = json.loads(raw)
        assert older.pop('version') == 8
        replay.pop('version')
        assert replay == older, 'Earned state differs from the pre-transfer fixture'
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=storage)
    p.set_default_timeout(240000)
    p.set_default_navigation_timeout(240000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    panel = p.locator('#panel')
    press = p.keyboard.press

    def button(key):
        area = '.places ' if key.startswith('site:') else ''
        return panel.locator(f'{area}[data-act="{key}"]:visible').first

    def click(key):
        button(key).click()

    def snap(key, target):
        target.scroll_into_view_if_needed()
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        expect(target).to_be_in_viewport()
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'reunion-{key}.png')
        print(key, panel.evaluate('p => [p.scrollHeight,p.clientHeight]'), flush=True)

    def state():
        return p.evaluate("""()=>{
            const w=debugWorld(),home=w.nodes.find(n=>n.id==='home'),rose=w.nodes.find(n=>n.id==='garden')
            return [w.active,home.owner,rose.owner,home.sim.sugar,rose.sim.sugar,!!rose.delegated,!!home.intent]
        }""")

    try:
        p.goto(origin, wait_until='commit')
        expect(p.locator('#pauseLabel')).to_be_visible()
        before = state()
        assert before == ['garden', 'kin', 'us', 24, 8, True, True]
        press('b')
        click('site:home')
        expect(button('reunite:home')).to_be_disabled()
        offer = panel.locator('p.alarm', has_text='Oak Hollow can pay 12 sugar to reunite Rose Garden')
        snap('choice', offer.last)
        click('backBranch:home')
        reminder = 'Delegate care again at Rose Garden for free'
        expect(panel).to_contain_text(reminder)
        expect(panel).to_contain_text('Keep Oak Hollow under your control for 45s')
        snap('confirm', button('steward:home'))
        panel.get_by_role('button', name='Keep control').click()
        assert state() == before
        click('backBranch:home')
        click('steward:home')
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert state() == ['home', 'us', 'kin', 24, 8, False, False]
        press('b')
        click('site:garden')
        click('backBranch:garden')
        expect(panel).to_contain_text('resume its Pantry Lane flight in 45s')
        snap('resume', button('steward:garden'))
        panel.get_by_role('button', name='Keep control').click()
        assert state() == ['home', 'us', 'kin', 24, 8, False, False]
        click('reunite:garden')
        assert state() == ['home', 'us', 'kin', 12, 8, False, False]
        expect(button('reunite:garden')).to_have_count(0)
        p.reload(wait_until='commit')
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert state() == ['home', 'us', 'kin', 12, 8, False, False]
        assert p.evaluate('debugWorld().trips.filter(t=>t.kind==="reunite").length') == 1
        for _ in range(3):
            press('x')
        expect(p.locator('#speed')).to_have_text('8×')
        press('Space')
        p.wait_for_function('debugWorld().nodes.find(n=>n.id==="garden").owner==="us"', timeout=600000)
        press('Space')
        paid = state()
        assert paid[:3] == ['home', 'us', 'us'] and not paid[5]
        press('b')
        click('site:garden')
        expect(button('delegate:garden')).to_have_text('Delegate care')
        click('delegate:garden')
        assert state() == [*paid[:5], True, False]
        click('move1:garden')
        click('branch:garden')
        expect(panel).to_contain_text(reminder)
        expect(panel).to_contain_text('Due back at Oak Hollow if Rose Garden stays independent')
        snap('migrant', button('split:garden'))
        click('campaign')
        click('site:garden')
        click('visit:garden')
        p.locator('#stores [data-act="workers"]').click()
        panel.locator('.labor .list', has_text='Worker 05').locator('[data-act^="inspect:"]').click()
        expect(panel).to_contain_text('Fed by Worker 01')
        story = panel.locator('.worker-history', has_text='3 eggs after both food runs')
        expect(story).to_contain_text('2 sugar for the extra eggs')
        snap('worker', story)
        print('PASS 1024×768', state(), flush=True)
    except Exception:
        if args.screenshots:
            p.screenshot(path=args.screenshots / 'reunion-error.png')
        print(panel.inner_text()[-1300:], errors, flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, nargs='?', help='also compare an exact clutch-reunion.js replay')
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=240000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, origin, args)
        browser.close()
