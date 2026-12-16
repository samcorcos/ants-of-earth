"""Check Willow's empty report, worker recovery and urgent relief on the 3380s save."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('save', type=Path)
parser.add_argument('--build', type=Path,
                    default=Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
parser.add_argument('--evidence', type=Path)
parser.add_argument('--loaded', type=Path, help='Optional 3219s control with three sugar loads')
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(exist_ok=True, parents=True)
def state(path):
    return {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': path.read_text()}]}]}
print('build', sha256(args.build.read_bytes()).hexdigest(), flush=True)

with sync_playwright() as pw:
    expect.set_options(timeout=120000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180000)
    now = 'debugWorld().time'
    worker = 'debugGame().ants.find(a=>a.id===debugGame().player)'
    donor = 'debugWorld().nodes.find(n=>n.id==="house")'
    creek = 'debugWorld().nodes.find(n=>n.id==="creek").sim'
    errors = []

    def button(action):
        return panel.locator(f'[data-act="{action}"]')

    def snap(key):
        print(key, page.evaluate(now), flush=True)
        if args.evidence:
            page.screenshot(path=args.evidence / f'{key}.png')

    def open_atlas(path, expected, text):
        p = browser.new_page(viewport={'width': 1280, 'height': 800},
                             reduced_motion='reduce', storage_state=state(path))
        p.set_default_timeout(180000)
        p.route(fixture_origin + '/', lambda route: route.fulfill(path=args.build))
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.goto(fixture_origin)
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('debugWorld().active') == 'desert'
        count = p.evaluate(f'((s)=>s.ants.filter(a=>!a.rival && !a.visiting && a.load==="sugar" && a.id!==s.satellite?.outer).length)({creek})')
        assert count == expected
        p.keyboard.press('b')
        root = p.locator('#panel')
        root.locator('.places [data-act="site:creek"]').click()
        expect(root.locator('canvas[aria-label^="Supply schematic"]')).to_have_attribute('aria-label', re.compile(text))
        expect(root.locator('.habitat').filter(has_text="Delegated care").last).to_contain_text(text)
        return p, root

    if args.loaded:
        carried = '3 workers are carrying sugar'
        page, panel = open_atlas(args.loaded, 3, carried)
        assert page.evaluate('debugWorld().tick') == 3219 * 30
        expect(panel.locator('[data-act^="watchScout:creek:"]')).to_have_count(0)
        page.keyboard.press('Escape')
        page.locator('#stockWatch').click()
        row = panel.locator('.sugar-view details').filter(has=page.locator('summary', has_text='Willow Creek'))
        expect(row).to_contain_text('3 carrying')
        expect(row).to_contain_text(carried)
        assert page.evaluate('debugWorld().tick') == 3219 * 30
        print('loaded', page.evaluate(now), flush=True)
        page.close()

    empty = 'No worker is bringing sugar home'
    page, panel = open_atlas(args.save, 0, empty)
    press = page.keyboard.press
    watch = 'watchScout:creek:8'
    card = panel.locator('.habitat').filter(has=page.locator(f'[data-act="{watch}"]')).last
    expect(card).to_contain_text('Worker 05 is heading to Plum #4')
    expect(card).to_contain_text('empty 26s ago')
    expect(card).not_to_contain_text('Peach #13')
    card.scroll_into_view_if_needed()
    snap('report')
    button('pantries::creek').click()
    expect(panel).to_contain_text('No fruit carried')
    expect(panel).to_contain_text(empty)
    assert page.evaluate('debugWorld().tick') == 3380 * 30
    button(watch).click()
    assert page.evaluate('debugWorld().active') == 'creek'
    assert page.evaluate(f'{worker}.number') == 5
    assert page.evaluate(f'{worker}.auto')
    assert .70 < page.evaluate(f'{worker}.health') < .72
    print('following from pantry', page.evaluate(now), flush=True)

    page.locator('#stockWatch').click()
    route = 'pantries:respond:creek:house'
    if not button(route).is_visible():
        panel.locator('summary').filter(has_text='Willow Creek').click()
    button(route).click()
    assert page.evaluate(f'{donor}.respond')
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate(f'{donor}.respond')
    assert page.evaluate(f'{worker}.number') == 5
    press('r')
    assert page.evaluate(f'{worker}.task') == 'flee'
    print('retreat', page.evaluate(now), flush=True)
    for key in ['x', 'x', 'x', 'Space']:
        press(key)
    page.wait_for_function(f'{worker}.health===1 && {worker}.task==="idle"')
    press('Space')
    press('t')
    assert page.evaluate(f'{worker}.auto')
    print('recovered', page.evaluate(now), flush=True)
    press('Space')
    page.wait_for_function('debugWorld().log.some(e=>e.time>3380 && e.id==="creek" && e.text.includes("received") && e.text.includes("sugar"))')
    press('Space')
    assert page.evaluate('debugGame().stats.lost') == 0
    assert page.evaluate('debugGame().sugar') > 0
    assert not errors, errors
    snap('arrival')
    print('first relief', page.evaluate('debugGame().sugar'), flush=True)
    browser.close()
