"""Play the same warning with and without an order, then save under the lid."""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, options, choice):
    save = (options.earned.read_text() if options.earned else
            decompress((ROOT / 'tests/fixtures/saves/kitchen-v6.json.gz').read_bytes()).decode())
    state = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 800},
                            reduced_motion='reduce', storage_state=state)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=options.build))
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(fixture_origin)
    expect(page.locator('#pauseLabel')).to_be_visible()

    def snap(name):
        if options.screenshots:
            page.screenshot(path=options.screenshots / f'{choice}-{name}.jpg', quality=95)

    press = page.keyboard.press
    panel = page.locator('#panel')
    button = lambda action: panel.locator(f'[data-act="habitat:{action}"]')

    def shift(to, space=False):
        press('b')
        expect(button(to)).to_be_enabled()
        if space:
            btn = button('space')
            expect(btn).to_be_enabled()
            btn.scroll_into_view_if_needed()
            snap('single-file')
            btn.click()
            expect(btn).to_have_text('End single file')
        button(to).click()
        expect(button(to)).to_be_disabled()
        press('Escape')

    start = page.evaluate('debugWorld().tick')
    assert page.evaluate('debugWorld().active') == 'house'
    assert page.evaluate('debugGame().ecology.kitchen.next') == 'north'
    if choice == 'hide':
        press('b')
        button('policy').click()
        expect(panel).to_contain_text('paused until 115s')
        press('Escape')
    elif choice == 'shift':
        shift('south', not options.earned)
    assert page.evaluate('debugWorld().tick') == start
    snap('alarm')
    for key in ['x', 'x', 'x', 'Space']:
        press(key)
    eco = 'debugGame().ecology'
    check = eco + '.kitchen'
    if choice == 'leave':
        page.wait_for_function(f'{check}.coveredJam > 0')
        press('Space')
        held = page.evaluate(f'{check}.coveredJam')
        assert held == (31 if options.earned else 20)
        assert page.evaluate('debugGame().foods[0].amount') == 0
        snap('covered')
        press('b')
        expect(panel).to_contain_text(f'Lid on · {held} loads left')
        expect(button('space')).to_have_count(0)
        press('Escape')
        turn = page.evaluate('debugWorld().tick')
        press('Escape')
        panel.locator('[data-act="save"]').click()
        page.reload()
        expect(page.locator('#pauseLabel')).to_be_visible()
        assert page.evaluate('debugWorld().tick') == turn
        assert page.evaluate(f'{check}.coveredJam') == held
        for key in ['x', 'x', 'x', 'Space']:
            press(key)
    elif choice == 'shift':
        page.wait_for_function(f'{check}.next==="south"')
        press('Space')
        snap('second-check')
        shift('north')
        press('Space')
    page.wait_for_function(f'{eco}.age % 150 >= 115')
    press('Space')
    outcome = page.evaluate(f'''() => {{
      const e={eco}
      return [e.success, e.swept, e.harvest, e.exposure, e.kitchen.banked, e.kitchen.coveredJam]
    }}''')
    assert outcome[0] == (choice != 'leave') and not outcome[1] and outcome[-1] == 0, outcome
    if choice == 'leave':
        assert page.evaluate('debugGame().foods[0].amount') == held
    if choice == 'shift':
        assert outcome[4] > 0
    snap('result')
    print(choice, 'success, wipe, jam, exposure, toast, covered', outcome, flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist' / 'Ants-of-Earth.html')
    parser.add_argument('--earned', type=Path, help='Warning from jam-rim-run.js --earned ... --save ...')
    parser.add_argument('--choice', choices=['leave', 'hide', 'shift'])
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=90000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for plan in ([args.choice] if args.choice else ['leave', 'shift', 'hide']):
            exercise(browser, args, plan)
        browser.close()
