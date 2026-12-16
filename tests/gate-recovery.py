"""Review a lost Sunrise load after tests/sunrise-scent-run.js creates scent-recovery.json."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, options, case):
    state = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': options.save.read_text()}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 800},
                            reduced_motion='reduce', storage_state=state)
    page.set_default_timeout(180000)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=options.build))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def snap(name):
        if options.screenshots:
            page.screenshot(path=options.screenshots / f'{case}-{name}.jpg', quality=92)

    def click(key):
        page.locator(f'[data-act="{key}"]:visible').first.click()

    press = page.keyboard.press
    page.goto(fixture_origin)
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugWorld().active') == 'creek'
    assert page.evaluate('debugGame().focus') == 12
    start = page.evaluate('debugWorld().tick')
    trail = page.evaluate('debugGame().foods[12].planned.points')
    assert len(trail) == 2
    if case == 'remote':
        press('b')
        click('site:home')
        click('visit:home')
        assert page.evaluate('debugWorld().active') == 'home'
    if case != 'keep':
        press('b')
        atlas = page.locator('#earth')
        pick = page.get_by_label('Locate a saved journey')
        expect(pick).to_be_visible()
        labels = pick.locator('option').all_text_contents()
        index = next(i for i, item in enumerate(labels) if 'Willow Creek' in item and 'Tie with Red' in item)
        pick.select_option(index=index)
        for _ in range(4):
            if not atlas.is_visible():
                break
            atlas.press('Enter')
        expect(page.locator('.trace-fate')).to_contain_text('Tie with Red')
        page.get_by_label('Distance along the trail').press('End')
        draft = page.locator('.trace-draft')
        action = draft.get_by_role('button', name='Restore balance')
        expect(draft).to_contain_text('Both sides scattered')
        if case == 'remote':
            expect(action).to_have_count(0)
            expect(draft).not_to_contain_text('Focus')
            expect(draft).to_contain_text('Visit Willow Creek')
            snap('notes')
        else:
            expect(draft).to_contain_text('Focus still sends gatherers')
            expect(action).to_be_visible()
            action.scroll_into_view_if_needed()
            snap('orders')
            select = page.get_by_label('Saved journey')
            original = select.input_value()
            select.select_option(index=0)
            expect(action).to_have_count(0)
            select.select_option(value=original)
            assert page.evaluate('debugGame().focus') == 12
            action.click()
            assert page.evaluate('debugGame().focus') == -1
            assert page.evaluate('debugGame().foods[12].planned.points') == trail
    assert page.evaluate('debugWorld().tick') == start
    if case != 'remote':
        for key in ['x', 'x', 'x', 'Space']:
            press(key)
        page.wait_for_function('debugGame().sugar || debugGame().stats.lost')
        press('Space')
        snap('outcome')
        lost, stored, time = page.evaluate('[debugGame().stats.lost,debugGame().sugar,debugGame().time]')
        assert bool(lost) == (case == 'keep')
        assert bool(stored) == (case == 'restore')
        print(case, round(time, 1), 'seconds,', lost, 'lost,', stored, 'sugar', flush=True)
    else:
        print('Remote review retained notes without a local order', flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('save', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist' / 'Ants-of-Earth.html')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=90000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for plan in ['restore', 'remote', 'keep']:
            exercise(browser, args, plan)
        browser.close()
