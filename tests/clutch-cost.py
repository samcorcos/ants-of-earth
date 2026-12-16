"""Take the second dig with each actual first worker from clutch-cost.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, family, width, eggs):
    raw = (args.folder / f'clutch-garden-{family}-room.json').read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    page = browser.new_page(viewport={'width': width, 'height': 760}, storage_state=storage)
    page.set_default_timeout(180000)
    page.set_default_navigation_timeout(180000)
    goal = page.locator('#goal')
    press = page.keyboard.press
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def snap(key):
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'clutch-{family}-{key}.png')

    try:
        page.goto(origin, wait_until='domcontentloaded')
        expect(page.locator('#pauseLabel')).to_be_visible()
        expect(goal).to_contain_text('Another dig risks egg 2' if eggs == 1 else 'Sugar covers a dig and egg 2')
        expect(goal).to_contain_text('Bring sugar before rain (44s)')
        assert goal.evaluate('g=>g.scrollWidth<=g.clientWidth+1 && g.scrollHeight<=g.clientHeight+1')
        snap('choice')
        press('k')
        assert page.evaluate('debugGame().ants.some(a=>a.job==="dig" || a.task==="dig")')
        for _ in range(3):
            press('x')
        expect(page.locator('#speed')).to_have_text('8×')
        press('Space')
        page.wait_for_function('debugGame().firstClutch.batch', timeout=600000)
        press('Space')
        assert page.evaluate('debugGame().rooms') == 2
        assert page.evaluate('debugGame().firstClutch.batch') == eggs
        expect(goal).to_contain_text('Meal delivered. Egg 2' if eggs == 1 else 'a third egg')
        sugar = page.locator('#stores button').first
        if eggs == 2:
            cost = sugar.locator('.sugar-cost')
            expect(cost).to_have_text('Egg −1')
            assert cost.evaluate("""e=>{
                const r=e.getBoundingClientRect()
                return r.bottom<=e.closest('header').getBoundingClientRect().bottom &&
                    r.right<=e.closest('button').nextElementSibling.getBoundingClientRect().left &&
                    r.left>=document.querySelector('#brand').getBoundingClientRect().right
            }""")
        snap('batch')
        sugar.click()
        receipt = page.locator('.sugar-outlook')
        expect(receipt).to_contain_text('digging −1')
        if eggs == 2:
            expect(receipt).to_contain_text('extra egg −1')
        else:
            expect(receipt).not_to_contain_text('extra egg')
        snap('receipt')
        print('PASS', family, width, eggs, 'egg(s)', flush=True)
    except Exception:
        snap('error')
        print(goal.inner_text(), errors, flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--family', choices=['sun', 'shade'])
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=180000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        if args.family != 'shade':
            play(browser, origin, args, 'sun', 1024, 1)
        if args.family != 'sun':
            play(browser, origin, args, 'shade', 1280, 2)
        browser.close()
