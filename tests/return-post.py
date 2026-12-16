"""Wait for a Carrier, send her back to Rose and inspect her new post."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin


def run(browser, origin, args):
    raw = (args.folder / 'return-open.json').read_text()
    saved = {'name': 'ants-of-earth.1', 'value': raw}
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [saved]}]}
    p = browser.new_page(storage_state=storage, viewport={'width': 1024, 'height': 768})
    p.set_default_timeout(240000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    panel = p.locator('#panel')
    paused = p.locator('#pauseLabel')

    def act(key):
        panel.locator(f'[data-act="{key}"]:visible').first.click()

    def choose():
        p.locator('#territory').click()
        act('site:garden')
        panel.locator('summary', has_text='Choose which sister').click()

    def snap(name, control):
        control.scroll_into_view_if_needed()
        expect(control).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        if args.screenshots:
            p.screenshot(path=args.screenshots / (name + '.png'))
        print(name, p.evaluate('debugWorld().tick'), flush=True)

    def play_until(test):
        p.keyboard.press('Space')
        p.wait_for_function(test, timeout=600000)
        p.keyboard.press('Space')
        expect(paused).to_be_visible()

    try:
        p.goto(origin, wait_until='commit')
        expect(paused).to_be_visible()
        choose()
        candidates = panel.locator('[data-act^="chooseMigrant:garden:"]')
        elder = candidates.filter(has_text='Send #5 ·')
        expect(elder).to_contain_text('0–1s left now · may die on arrival')
        expect(elder).not_to_contain_text('Gather seeds')
        expect(candidates.filter(has_text='Send #11 ·')).to_have_count(0)
        snap('risk', elder)
        p.keyboard.press('Escape')
        play_until("""() => {
          const s=debugGame(),a=s.ants.find(x=>!x.rival&&x.number===11)
          return a.auto&&!a.load&&a.career.delivered>=17&&['idle','scout','forage'].includes(a.task)
        }""")
        choose()
        carrier = candidates.filter(has_text='Send #11 · carrier')
        expect(carrier).to_contain_text('17 career loads')
        expect(carrier).to_contain_text('left on arrival')
        snap('carrier', carrier)
        carrier.click()
        expect(panel).to_contain_text('Worker 11 leaves Oak Hollow for Rose Garden')
        p.keyboard.press('Escape')
        p.locator('#status').click()
        act('workers')
        expect(panel).to_contain_text('Open posts · Carrier')
        expect(panel).to_contain_text('the next worker starts as Carrier')
        snap('vacancy', panel.locator('[data-act="succession:replace"]'))
        p.keyboard.press('Escape')
        for _ in range(3):
            p.keyboard.press('x')
        play_until('!debugWorld().trips.some(t=>t.named)')
        replacement = p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===17)')
        assert replacement['role'] == 'carrier' and replacement['career']['frame']['size'] == 1
        p.set_viewport_size({'width': 1280, 'height': 800})
        p.locator('#territory').click()
        act('site:garden')
        act('visit:garden')
        expect(paused).to_be_visible()
        p.locator('#status').click()
        act('workers')
        act('welcome')
        row = panel.locator('.list', has_text='Worker 12 · carrier · returned home')
        snap('settled', row)
        row.locator('[data-act^="inspect:"]').click()
        expect(panel).to_contain_text('Returned to her birth nest · originally Worker 3')
        expect(panel).not_to_contain_text('Arrived from Rose Garden')
        expect(panel).to_contain_text('Maternal 0011 · paternal 1110')
        snap('back', panel.locator('.worker-log'))
        print('PASS Rose 03 returned as Rose 12 and Oak 17 filled her post.', flush=True)
    except Exception:
        if args.screenshots:
            p.screenshot(path=args.screenshots / 'failure.png')
        print(errors, panel.inner_text()[:900], flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path('dist'))
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=180000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, origin, args)
        browser.close()
