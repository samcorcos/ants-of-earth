"""Desktop Fair Oaks sunlight, trail release and replay from a shared save."""
import argparse
from pathlib import Path
from earned_tools import single_trip
from shutil import which
from playwright.sync_api import sync_playwright, expect
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--dist', type=Path, default=root / 'dist')
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist / 'Ants-of-Earth.html').read_bytes()


def run(pw):
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    errors = []
    def client(state=None):
        p = browser.new_page(viewport={'width': 1280, 'height': 800}, storage_state=state)
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
        p.set_default_timeout(90000)
        p.goto(origin+'/')
        return p

    def click(action, shift=False):
        p.locator(f'[data-act="{action}"]:visible').first.click(modifiers=['Shift'] if shift else [])

    def inspect():
        tick = p.evaluate('debugGame().tick')
        p.keyboard.press('b')
        atlas = p.locator('#earth')
        atlas.press('g')
        expect(p.locator('#earth[aria-label*="peach routes"]')).to_be_visible()
        atlas.press('r')
        expect(p.locator('#earth[aria-label*="Green rim"]')).to_be_visible()
        p.wait_for_timeout(400)
        assert p.evaluate('debugGame().tick') == tick
        return atlas

    def snap(name):
        if args.screenshots:
            p.screenshot(path=args.screenshots / (name+'.jpg'), quality=95)

    p = client()
    for action in ['menu', 'showAll', 'restart', 'place']:
        click(action)
    p.locator('label[for=place-park]').click()
    click('settleHere:selected')
    p.wait_for_function('debugGame().mode==="park"')
    p.keyboard.press('Space')
    atlas = inspect()
    assert 'Direct · ~49s' in atlas.get_attribute('aria-label')
    snap('01-park')
    atlas.press('2')
    expect(p.locator('#routeTitle')).to_contain_text('27s')
    click('apply')
    single_trip(p, 1184, 400)
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().ants[0].y > 1340 && debugGame().ants[0].x > 1270')
    p.keyboard.press('Space')
    p.keyboard.press('m')
    bar = p.locator('#documentary')
    expect(bar).to_contain_text('In shade')
    if not p.locator('#field3d').is_visible():
        bar.locator('[data-film=mode]').click()
    expect(p.locator('#field3d')).to_be_visible(timeout=60000)
    snap('02-rim')
    bar.locator('[data-film=trail]').click()
    expect(bar).to_contain_text('Lock north')
    snap('03-rim')
    p.keyboard.press('m')
    for k in ['x', 'x', 'Space']:
        p.keyboard.press(k)
    p.wait_for_function('debugGame().stats.delivered && debugGame().time >= 42')
    p.keyboard.press('Space')
    atlas = inspect()
    label = atlas.get_attribute('aria-label')
    assert 'Cloud' in label and 'Scent left' in label and 'Direct · ~19s' in label, label
    snap('04-cloud')
    atlas.press('1')
    expect(p.locator('#routeTitle')).to_contain_text('Auto cuts across')
    click('release')
    assert not p.evaluate('debugGame().foods[0].planned')
    click('menu')
    click('save')
    state = p.context.storage_state()
    p.close()
    trips = {}
    for repeat in (False, True):
        p = client(state)
        assert p.evaluate('debugGame().stats.delivered===1 && !debugGame().foods[0].planned')
        p.keyboard.press('o')
        if repeat:
            click('go:0', shift=True)
        else:
            click('focus:0')
            p.keyboard.press('t')
        start = p.evaluate('debugGame().time')
        p.keyboard.press('x')
        p.keyboard.press('x')
        p.keyboard.press('Space')
        p.wait_for_function('debugGame().ants[0].task==="forage"')
        before = p.evaluate('debugGame().ants[0].reason')
        assert ('Renewing' if repeat else 'Cloud cover') in before, before
        p.wait_for_function('debugGame().ants[0].load')
        assert ('Renewing' if repeat else 'Cloud cover') in p.evaluate('debugGame().ants[0].reason')
        p.wait_for_function('debugGame().stats.delivered===2')
        trips[repeat] = round(p.evaluate('debugGame().time') - start, 1)
        p.close()
    assert trips[False] + 5 < trips[True], trips
    assert not errors, errors
    print('Fair Oaks Park, cloud cover. Auto and Repeat second delivery seconds', trips)
    browser.close()


with sync_playwright() as playwright:
    run(playwright)
