"""Use saves made by node tests/park-grain-run.js DIR. All decisions use the built controls."""
from argparse import ArgumentParser
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect
from browser_server import fixture_origin as origin
from earned_tools import show_all

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('fixtures', type=Path)
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--dist', type=Path, default=root/'dist')
parser.add_argument('--cases', nargs='+', choices=['morning', 'evening', 'last', 'help'],
                    default=['morning', 'evening', 'last', 'help'])
parser.add_argument('--dispatch', action='store_true', help='Also set Direct and Repeat before departure')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
html = (args.dist/'Ants-of-Earth.html').read_bytes()


def play(browser, name, rim):
    tag = name + ('-rim' if rim else '-direct')
    dispatch = args.dispatch and name != 'last'
    fixture = 'evening' if name == 'help' else name
    loaded = (args.fixtures/(fixture+'.json')).read_text()
    pickup = json.loads(loaded)['s']['time']
    save = (args.fixtures/(fixture+'-departure.json')).read_text() if dispatch else loaded
    data = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    p = browser.new_page(storage_state=data, viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route(origin+'/', lambda r: r.fulfill(body=html, content_type='text/html'))
    p.set_default_timeout(45000)
    press = p.keyboard.press
    goal = p.locator('#goal')
    title = p.locator('#routeTitle')
    panel = p.locator('#panel')
    player = 'debugGame().ants[0]'

    def button(key):
        return p.locator(f'[data-act="{key}"]:visible').first

    def snap(label):
        if args.screenshots:
            p.screenshot(path=args.screenshots/f'{tag}-{label}.png')

    def run_to(condition):
        press('Space')
        p.wait_for_function(condition, timeout=150000)
        press('Space')
        expect(p.locator('#pauseLabel')).to_be_visible()

    try:
        p.goto(origin+'/', timeout=180000)
        expect(p.locator('#pauseLabel')).to_be_visible()
        if dispatch:
            press('o')
            button('plan:0').click()
            button('resetpath').click()
            button('apply').click()
            press('o')
            button('repeat:0').click()
            assert p.evaluate(player+'.haul.source') == 0
        if name != 'last':
            press('x')
            press('x')
            if fixture == 'evening':
                # A scout arrives at pickup. She can still be opposed.
                run_to(f'debugGame().time>={pickup+1}')
                expect(goal).to_contain_text('Call help')
                snap('scout')
                if name == 'help':
                    press('c')
                    expect(goal).to_contain_text('answering a call')
                    snap('answer')
            run_to(f'debugGame().time>={pickup+5}')
            assert p.evaluate(player+".task==='home' && "+player+".load==='sugar'")
            expect(goal).to_contain_text('Hazel Ave · River N')
        path = p.evaluate(player+'.path')
        snap('home')
        if name == 'last':
            press('o')
            button('plan:0').click()
            expect(title).to_contain_text('if fruit remains')
            expect(title).to_contain_text('One portion left')
            print(tag, title.inner_text(), flush=True)
            snap('warning')
            return
        morning = name == 'morning'
        good = morning != rim
        shelf_ready = good or name == 'help'
        route = 'Direct' if morning else 'South rim'
        miss = 'too late' if morning else 'too early'
        print(tag, goal.inner_text(), flush=True)
        expect(goal).to_contain_text('Worker 1')
        expect(goal).to_contain_text(route)
        expect(goal).to_have_attribute('data-act', 'orders')
        goal.click()
        button('plan:0').click()
        expect(title).to_contain_text('Worker 1 · load 2 stored')
        expect(title).to_contain_text('could add a seed' if morning else miss)
        button('parkWay').click()
        expect(title).to_contain_text(miss if morning else 'could add a seed')
        snap('choice')
        button('discard').click()
        # Atlas and Lineage are optional advanced tools. Use the ordinary shortcut.
        show_all(p)
        press('b')
        atlas = p.locator('#earth')
        atlas.press('g')
        atlas.press('r')
        hint = atlas.get_attribute('aria-label')
        print(tag, hint, flush=True)
        assert route+' could bring a seed. Direct marked.' in hint
        snap('atlas')
        atlas.press('2' if rim else '1')
        expect(title).to_contain_text('could add a seed' if good else miss)
        button('apply').click()
        assert p.evaluate(player+'.path') == path
        assert bool(p.evaluate('debugGame().foods[0].planned.points')) == rim
        run_to('debugGame().time>='+('310' if morning else '675'))
        now, sugar, reserve = p.evaluate('[debugGame().time,debugGame().sugar,debugGame().lineage.economy.reserve]')
        print(tag, 'time', round(now, 2), 'sugar', sugar, 'seeds', reserve, flush=True)
        assert reserve == ((7 if morning else 6) if shelf_ready else 5)
        if fixture == 'evening':
            assert p.evaluate('debugGame().stats.fed') == (3 if name == 'help' else 4)
        press('Escape')
        button('lineages').click()
        panel.locator('summary', has_text='Damp shelf').click()
        shelf = button('lineage:shelf-6')
        shelf.scroll_into_view_if_needed()
        snap('stock')
        if shelf_ready:
            expect(shelf).to_be_enabled()
            shelf.click()
            expect(panel).to_contain_text('6 seeds · ready in')
            assert p.evaluate('debugGame().sugar') == sugar-2
            snap('paid')
        else:
            expect(shelf).to_be_disabled()
    except Exception:
        snap('failure')
        raise
    finally:
        p.close()
        assert not errors, errors


with sync_playwright() as pw:
    expect.set_options(timeout=20000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=120000)
    for name in args.cases:
        for rim in ([False] if name in ('last','help') else [False, True]):
            play(browser, name, rim)
    browser.close()
