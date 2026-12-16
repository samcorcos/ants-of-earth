"""Play both defenses and contest the same Red preparation on two different warnings."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin


def play(browser, origin, args, case):
    checkpoint = {'contest': 'pantry-warning', 'retry': 'pantry-retry'}.get(case, 'post-strong-alarm')
    raw = (args.folder / (checkpoint + '.json')).read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    size = (1024, 768) if case in ('contest', 'post') else (1280, 800)
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)), storage_state=storage)
    page.set_default_timeout(240000)
    page.set_default_navigation_timeout(240000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    panel = page.locator('#panel')
    paused = page.locator('#pauseLabel')
    press = page.keyboard.press

    def snap(name, control):
        control.scroll_into_view_if_needed()
        expect(control).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-{name}.png')
        print(case, name, page.evaluate('debugWorld().tick'), flush=True)

    def play_until(condition):
        if panel.is_visible():
            press('Escape')
        expect(panel).to_be_hidden()
        for _ in range(3):
            press('x')
        if paused.is_visible():
            press('Space')
        result = page.wait_for_function(condition, timeout=600000).json_value()
        press('Space')
        expect(paused).to_be_visible()
        return result

    try:
        page.goto(origin, wait_until='commit')
        expect(paused).to_be_visible()
        if case in ('contest', 'retry'):
            expect(page.locator('#distress .d-kin')).to_contain_text('Red preparing too')
            page.locator('#distress [data-act="distress"]').click()
            alert = panel.locator('.d-queue .d-kin')
            expect(alert).to_contain_text('Red at Rose Garden')
            expect(alert).to_contain_text('before takeoff')
            review = alert.locator('[data-act="inspectSite:garden"]')
            snap('warning', review)
            review.click()
            expect(panel).to_contain_text('Stockpiling for a queen to Willow Creek')
            action = panel.locator('[data-act="raid:garden"]')
            expect(action).to_contain_text('3 vs 5 · 5 sugar')
            snap('cost', action)
            before = page.evaluate('debugGame().sugar')
            action.click()
            assert page.evaluate('debugGame().sugar') == before - 5
            team = page.evaluate("""debugWorld().trips.find(t=>t.kind==='raid').party.map(a=>a.number)""")
            assert team == ([5, 7, 10] if case == 'contest' else [2, 3, 4])
            result = play_until("""() => {
              const w=debugWorld(),n=w.nodes.find(n=>n.id==='creek')
              if(n.owner==='wild')return false
              const a=n.sim?.ants.find(a=>!a.rival&&a.number===1)
              if(n.owner==='kin'&&!a?.career.delivered)return false
              return [n.owner, a?.career.frame.size, a?.career.delivered, n.sim?.sugar,
                w.log.filter(e=>/Red held|Red queens heading|Red settled|independent nest/.test(e.text)).map(e=>e.text)]
            }""")
            assert any('Red held Rose' in event for event in result[-1])
            if case == 'contest':
                assert result[0] == 'kin' and result[1] == 0 and result[2] >= 1 and result[3] >= 7
            else:
                assert result[0] == 'red'
        else:
            expect(page.locator('#distress .d-raid')).to_contain_text('Red in 25s')
            if case == 'post':
                page.locator('#distress [data-act="distress"]').click()
                post = panel.locator('.d-queue [data-act="post:home"]')
                snap('defense', post)
                post.click()
                assert page.evaluate('debugGame().sugar') == 26
            else:
                press('p')
                expect(panel).to_contain_text('Worker 02 · Worker 06')
                hold = panel.locator('[data-act="group:gate"]')
                snap('defense', hold)
                hold.click()
                assert page.evaluate('debugGame().sugar') == 30
                assert page.evaluate('debugGame().group.members.length') == 2
            result = play_until("""() => {
              const event=debugWorld().log.find(e=>/scattered Red|Guards repelled Red|Red took/.test(e.text))
              return event&&[event.text,debugGame().sugar]
            }""")
            assert ('Guards repelled' if case == 'post' else 'scattered Red') in result[0]
        print('PASS', case, result, flush=True)
    except Exception:
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-failure.png')
        print(errors, panel.inner_text()[:800], flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path('dist'))
    parser.add_argument('--cases', nargs='+', default=['contest', 'retry', 'post', 'gate'])
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=180000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for case in args.cases:
            play(browser, origin, args, case)
        browser.close()
