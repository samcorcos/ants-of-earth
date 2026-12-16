"""Compare two free stewardship switches across a single succession check."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin


def play(browser, origin, args, mode):
    load = mode in ('away', 'paused')
    wait = mode in ('wait', 'away')
    checkpoint = f'queen-{mode}-load.json' if load else 'queen-choice.json'
    raw = (args.folder / checkpoint).read_text()
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    size = (1024, 768) if wait else (1280, 800)
    p = browser.new_page(viewport=dict(zip(('width', 'height'), size)), storage_state=state)
    p.set_default_timeout(90000)
    p.set_default_navigation_timeout(120000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    panel = p.locator('#panel')
    paused = p.locator('#pauseLabel')
    press = p.keyboard.press

    def button(key):
        return panel.locator(f'[data-act="{key}"]:visible').first

    def snap(name, element):
        element.scroll_into_view_if_needed()
        expect(element).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'queen-{mode}-{name}.png')
        print(mode, name, p.evaluate('debugWorld().tick'), flush=True)

    def back(site):
        press('b')
        button('site:' + site).click()
        button('backBranch:' + site).click()
        if site == 'house':
            warning = panel.locator('p.alarm', has_text='4 sugar and 2 protein')
            expect(warning).to_contain_text('Valley foragers (+17% sugar)')
            expect(warning).to_contain_text('Canopy walkers (-12% sugar)')
            snap('warning', warning)
            expect(button('steward:house')).to_be_in_viewport()
        button('steward:' + site).click()
        expect(paused).to_be_visible()
        assert p.evaluate('debugWorld().active') == site

    def check():
        press('Space')
        p.wait_for_function('debugWorld().tick >= 2201*30')
        press('Space')
        expect(paused).to_be_visible()

    try:
        p.goto(origin, wait_until='commit')
        expect(paused).to_be_visible()
        press('b')
        button('lineages').click()
        if load:
            current = p.evaluate("""() => {
              const s=debugGame(),a=s.ants.find(a=>!a.rival&&a.number===14)
              return [a.id,a.load,s.foods[a.source].name,a.source+1,a.career.frame.size]
            }""")
            assert current[1:] == ['sugar', 'Plum', 9, 1 if wait else -1]
            family = panel.locator('details', has=p.locator('summary', has_text='Family record')).first
            family.locator('summary').first.click()
            expect(family).to_contain_text('#14 · This family · Gen 1')
            member = family.get_by_role('button', name='Inspect Worker 14', exact=True)
            member.click()
            expect(panel).to_contain_text('Large · can lift beetles alone' if wait else 'Small · needs 22% less sugar')
            follow = button('watch:' + str(current[0]))
            snap('worker', follow)
            follow.click()
            expect(p.locator('#status')).to_contain_text('Worker 14')
            for _ in range(3):
                press('x')
            press('Space')
            p.wait_for_function('''() => {
              const s=debugGame(),a=s.ants.find(a=>a.id===s.player)
              return a.number===14&&a.auto&&a.career.delivered>0
            }''')
            press('Space')
            expect(paused).to_be_visible()
            print('PASS', mode, current, p.evaluate('debugWorld().tick'), flush=True)
            return
        button('queen:frugal').click()
        expect(button('queen:choose')).to_be_visible()
        press('Escape')
        back('house')
        if wait:
            check()
        back('home')
        if not wait:
            check()
        queen = 'Valley foragers' if wait else 'Canopy walkers'
        assert p.evaluate('debugGame().lineage.successionLog[0].queen') == queen
        assert p.evaluate('debugGame().queenPlan') == 'frugal'
        press('b')
        button('lineages').click()
        summary = panel.locator('summary', has_text='Queen replacements here')
        summary.click()
        history = summary.locator('..')
        expect(history).to_contain_text('36:41 · Model Gen 1 · ' + queen)
        snap('result', history)
        print('PASS', mode, queen, flush=True)
    except Exception:
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'queen-{mode}-failure.png')
        print(errors, panel.inner_text()[:850], flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path('dist'))
    parser.add_argument('--cases', nargs='+', choices=['wait', 'return', 'away', 'paused'],
                        default=['wait', 'return', 'away', 'paused'])
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=40000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for mode in args.cases:
            play(browser, origin, args, mode)
        browser.close()
