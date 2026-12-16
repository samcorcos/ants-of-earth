"""Replay two lost garden loads from Oak Hollow and review a fresh trail."""
import argparse
import json
import re
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, state, cause, options):
    storage = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': state}]}]}
    phone = cause == 'clash'
    size = {'width': 390, 'height': 844} if phone else {'width': 1366, 'height': 768}
    page = browser.new_page(viewport=size, is_mobile=phone, has_touch=phone,
                            reduced_motion='reduce', storage_state=storage)
    page.set_default_timeout(60000)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=options.build))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def snap(name):
        if options.screenshots:
            page.screenshot(path=options.screenshots / f'{cause}-{name}.png')

    page.goto(fixture_origin, timeout=120000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugWorld().active') == 'home'
    tick = page.evaluate('debugWorld().tick')
    if phone:
        page.locator('#territory').tap()
    else:
        page.keyboard.press('b')
    atlas = page.locator('#earth')
    select = page.get_by_label('Locate a saved journey')
    expect(select).to_be_visible()
    page.evaluate('()=>{window.before=JSON.stringify(debugWorld())}')
    label = 'Tie with Red' if phone else 'Spider silk'
    records = select.locator('option').all_text_contents()
    ix = next(i for i, text in enumerate(records) if label in text and 'Rose Garden' in text)
    select.select_option(index=ix)
    expect(atlas).to_have_attribute('aria-label', re.compile(label))
    for _ in range(4):
        if not atlas.is_visible():
            break
        if phone:
            rect = atlas.bounding_box()
            atlas.tap(position={'x': 520 * rect['width'] / 650, 'y': 421 * rect['height'] / 460})
        else:
            atlas.press('Enter')
    expect(page.locator('.trace-fate')).to_contain_text(label)
    slider = page.get_by_label('Distance along the trail')
    slider.press('End')
    expect(page.locator('.trace-controls output')).to_have_text('100%')
    expect(page.locator('.trace-draft')).to_contain_text('cross marks the loss')
    snap('loss')
    assert page.evaluate('window.before===JSON.stringify(debugWorld())')
    review = page.locator('.trace-draft button:not(.crossing)')
    if phone:
        # The lost fruit was the last one. No order can be made for it.
        expect(review).to_be_hidden()
    else:
        expect(review).to_contain_text('Visit Rose Garden')
        review.click()
        expect(page.locator('#routeTitle')).to_contain_text('Peach')
        assert page.evaluate('debugWorld().active') == 'garden'
        expect(page.locator('#routeTitle')).to_contain_text('Crosses web')
        bend = page.evaluate('worldToScreen({x:1380,y:1310})')
        page.mouse.click(bend['x'], bend['y'])
        expect(page.locator('#routeTitle')).not_to_contain_text('Crosses web')
        snap('bend')
        page.locator('[data-act=apply]').click()
        assert page.evaluate('debugGame().foods[0].planned.points.length') == 1
    assert page.evaluate('debugWorld().tick') == tick
    assert not errors, errors
    print('Replayed', label, 'at tick', tick, 'on', size['width'])
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist' / 'Ants-of-Earth.html')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    fixtures = json.loads(check_output(['node', 'tests/away-loss-run.js'], cwd=ROOT))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for incident, save in fixtures.items():
            exercise(browser, save, incident, args)
        browser.close()
