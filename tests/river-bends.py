"""Play South Hook from the earned saves in tests/river-bends-run.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
import re
from playwright.sync_api import expect, sync_playwright
from browser_server import serve_fixture, fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('fixtures', type=Path)
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--dist', type=Path, default=root / 'dist')
parser.add_argument('--cases', nargs='+', choices=['flight', 'reach', 'scout', 'carrier', 'return'],
                    default=['flight', 'reach', 'scout', 'carrier', 'return'])
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)


def play(browser, case):
    fixture = case if case in ['flight', 'reach', 'return'] else 'garden'
    save = (args.fixtures / (fixture+'.json')).read_text()
    data = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    size = (1024, 680) if case in ['flight', 'return'] else (1280, 800)
    p = browser.new_page(storage_state=data, viewport={'width': size[0], 'height': size[1]},
                         reduced_motion='reduce')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    serve_fixture(p, args.dist / 'Ants-of-Earth.html')
    p.set_default_timeout(30000)
    press = p.keyboard.press
    dispatch = p.locator('.dispatch')
    atlas = p.locator('#earth')
    moving = "debugWorld().trips.find(t=>t.kind==='move')"

    def snap(label):
        if args.screenshots:
            p.screenshot(path=args.screenshots / (case+'-'+label+'.png'))

    def button(key, area=''):
        return p.locator(f'{area} [data-act="{key}"]:visible').first

    def run_to(condition):
        press('Space')
        p.wait_for_function(condition, timeout=150000)
        press('Space')
        expect(p.locator('#pauseLabel')).to_be_visible()

    def assign(worker, role):
        button('workers').click()
        button(f'inspect:{worker}').click()
        button(f'role:{worker}:{role}').click()
        assert p.evaluate('id=>debugGame().ants.find(a=>a.id===id).role', worker) == role
        if p.locator('#panel').is_visible():
            press('Escape')

    def site(dest):
        button('site:'+dest, '.places').click()
        expect(atlas).to_be_visible()

    try:
        p.goto(origin+'/')
        expect(p.locator('#pauseLabel')).to_be_visible()
        if case == 'reach':
            if not p.evaluate('debugWorld().unlocked'):
                run_to('debugWorld().unlocked')
            press('b')
            site('garden')
            expect(dispatch).to_contain_text('Upper Reach’s modeled bank is 2.2 km via the Sunrise crossing')
            snap('rose')
            for x, y in [(273, 225), (343, 240), (436, 240)]:
                box = atlas.bounding_box()
                atlas.click(position={'x': x*box['width']/650, 'y': y*box['height']/460})
                expect(button('site:home', '.places')).to_have_class(re.compile('active'))
                site('garden')
            print('Upper Reach nest and river dot both select the same landing', flush=True)
            return
        if case == 'flight':
            press('b')
            site('house')
            expect(dispatch).to_contain_text('2.3 km on this side')
            snap('house')
            site('garden')
            expect(dispatch).to_contain_text('South Hook’s modeled bank is 4.2 km via the Sunrise crossing')
            expect(dispatch).not_to_contain_text('Walks · Scout')
            snap('rose')
            button('found:2').click()
            assert p.evaluate("debugWorld().trips.some(t=>t.kind==='found'&&t.to==='garden')")
            print('South Hook showed both walks before committing the queen', flush=True)
            return

        back = case == 'return'
        dest = 'home' if back else 'garden'
        number = 2 if back else 3
        if not back:
            worker = p.evaluate("debugGame().ants.find(b=>!b.rival&&b.number===3).id")
            assign(worker, case)
        press('b')
        site(dest)
        summary = dispatch.locator('summary', has_text='Walks · Scout')
        if not back:
            expect(summary).to_contain_text('Scout 36s / Carrier 43s')
        summary.click()
        expect(dispatch).to_contain_text('Both cross the American River at Sunrise.')
        if not back:
            expect(dispatch).to_contain_text('Switch her to General')
        snap('coverage')
        summary.click()
        dispatch.locator('summary', has_text='Choose which sister').click()
        candidate = dispatch.locator(f'[data-act^="chooseMigrant:{dest}:"]', has_text=f'Send #{number} ·')
        title = candidate.inner_text()
        candidate.scroll_into_view_if_needed()
        snap('decision')
        candidate.click()
        trip = p.evaluate(moving)
        key = trip['party'][0]['career']['originKey']
        assert trip['named'] and key.startswith('38620524/')
        assert str(trip['duration'])+'s' in title
        if not back:
            assert trip['duration'] == (36 if case == 'scout' else 43)
            assert trip['party'][0]['role'] == case
        button('visit:'+dest).click()
        assert p.evaluate('debugWorld().active') == dest
        if not p.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).auto'):
            button('auto', '#dock').click()
        press('x')
        press('x')
        if back:
            run_to(moving+'.progress>.4')
            press('b')
            site('garden')
            snap('halfway')
            press('Escape')
            halfway = p.evaluate(moving)
            button('menu').click()
            button('save').click()
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            assert p.evaluate(moving) == halfway
            run_to('!'+moving)
        else:
            run_to(f"debugWorld().time>={trip['start']+trip['duration']+4}")
        arrived = p.evaluate('key=>debugGame().ants.find(a=>a.career?.originKey===key)', key)
        if back:
            assert arrived['number'] == 10
            button('workers').click()
            button(f"inspect:{arrived['id']}").click()
            expect(p.locator('#panel')).to_contain_text('Returned to her birth nest · originally Worker 3')
            snap('career')
            print('Same career returned as Oak #10 in', trip['duration'], 's through reload', key, flush=True)
            return
        assert arrived['number'] == 2
        delay = p.evaluate('debugWorld().time') - trip['start'] - trip['duration']
        assign(arrived['id'], 'general')
        run_to('debugGame().ecology.age>=146')
        rose = p.evaluate('debugGame().ecology')
        print(case, key, trip['duration'], 's · General after', round(delay, 1),
              's · aphids lost', rose['rose']['lost'], 'banked', bool(rose['rose'].get('banked')), flush=True)
        assert bool(rose['rose'].get('banked')) == (case == 'scout')
        press('b')
        snap('outcome')
    except Exception:
        snap('failed')
        raise
    finally:
        p.close()
        assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for name in args.cases:
        play(browser, name)
    browser.close()
