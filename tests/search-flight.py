"""Exercise the sire offer and follow two earned family forecasts through a real first load."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin


def play(browser, origin, args, case):
    key = {'offer': 'first-ready', 'free': 'search-garden-free-notice',
           'paid': 'search-garden-paid-notice', 'override': 'search-garden-paid-child'}[case]
    raw = (args.folder / (key + '.json')).read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    size = (1024, 768) if case in ('offer', 'free') else (1280, 800)
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)), storage_state=storage)
    page.set_default_timeout(240000)
    page.set_default_navigation_timeout(240000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    panel = page.locator('#panel')
    paused = page.locator('#pauseLabel')
    press = page.keyboard.press

    def button(key):
        return panel.locator(f'[data-act="{key}"]:visible').first

    def open_site(name):
        press('b')
        button('site:' + name).click()

    def back(name):
        open_site(name)
        button('backBranch:' + name).click()
        button('steward:' + name).click()
        expect(paused).to_be_visible()
        assert page.evaluate('debugWorld().active') == name

    def snap(name, control):
        control.scroll_into_view_if_needed()
        expect(control).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-{name}.png')
        print(case, name, page.evaluate('debugWorld().tick'), flush=True)

    def play_until(condition):
        press('Space')
        result = page.wait_for_function(condition, timeout=600000).json_value()
        press('Space')
        expect(paused).to_be_visible()
        return result

    try:
        page.goto(origin, wait_until='commit')
        expect(paused).to_be_visible()
        if case == 'offer':
            open_site('garden')
            panel.locator('.sire summary').click()
            sire = button('mates:scout')
            expect(sire).to_contain_text('Roam → Fan out')
            note = panel.locator('.sire p', has_text='one nest for free')
            snap('price', note)
            sire.click()
            assert page.evaluate('debugGame().protein') == 5
            expect(panel.locator('.sire summary')).to_contain_text('Fan out')
            button('found:1').click()
            assert page.evaluate('debugGame().protein') == 3
            assert page.evaluate("debugWorld().trips.find(t=>t.kind==='found').lineage.search") == 'fan'
            return
        plain = case == 'free'
        inherited = 'Roam' if plain else 'Fan out'
        if case != 'override':
            open_site('garden')
            notice = panel.locator('p.alarm', has_text='would inherit ' + inherited).first
            if plain:
                expect(notice).to_contain_text('Fan out stays at this nest.')
            snap('queen', notice)
            press('Escape')
        for _ in range(3):
            press('x')
        if case != 'override':
            play_until("debugWorld().nodes.find(n=>n.id==='creek').owner==='kin'")
        back('creek')
        assert page.evaluate('debugGame().lineage.generation') == 2
        assert page.evaluate("debugGame().lineage.search || 'classic'") == ('classic' if plain else 'fan')
        press('o')
        if plain:
            expect(panel.locator('[data-act="search:fan"]')).to_have_count(0)
        else:
            panel.locator('#standing > summary').click()
            expect(panel).to_contain_text('New sisters favor Fan out')
            snap('orders', button('search:classic'))
            if case == 'override':
                button('search:classic').click()
                assert page.evaluate('debugGame().searchPolicy') == 'classic'
                assert page.evaluate('debugGame().lineage.search') == 'fan'
        press('Escape')
        back('home')
        carried = play_until("""() => {
          const s=debugWorld().nodes.find(n=>n.id==='creek').sim
          const a=s.ants.find(a=>!a.rival&&a.number===1)
          return a.load&&[a.number,a.load,s.foods[a.source].name,a.source+1]
        }""")
        assert carried == [1, 'sugar', 'Peach' if case == 'paid' else 'Plum', 1 if case == 'paid' else 9]
        receipt = play_until("""() => {
          const s=debugWorld().nodes.find(n=>n.id==='creek').sim
          const a=s.ants.find(a=>!a.rival&&a.number===1)
          return a.career.delivered&&[a.career.delivered,s.sugar,s.time]
        }""")
        assert receipt[0] >= 1 and receipt[1] >= 7
        print('PASS', case, carried, receipt, flush=True)
    except Exception:
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{case}-failure.png')
        print(errors, panel.inner_text()[:900], flush=True)
        raise
    finally:
        page.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path('dist'))
    parser.add_argument('--cases', nargs='+', default=['offer', 'free', 'paid', 'override'])
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=180000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for case in args.cases:
            play(browser, origin, args, case)
        browser.close()
