"""Read the early invitation and the resulting worker hint at narrow desktop width."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args):
    raw = (args.folder / 'clutch-garden-sun-room.json').read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=storage)
    p.set_default_timeout(180000)
    p.set_default_navigation_timeout(240000)
    goal, panel = p.locator('#goal'), p.locator('#panel')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def snap(key):
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'invitation-{key}.png')

    try:
        p.goto(origin, wait_until='commit')
        expect(p.locator('#pauseLabel')).to_be_visible()
        expect(goal).to_contain_text('Another dig risks egg 2')
        start = p.evaluate('debugWorld().tick')
        prompt = p.locator('#welcome [data-act=welcome]:visible')
        if prompt.count():
            prompt.click()
        else:
            p.locator('#stores [data-act=workers]').click()
            panel.locator('[data-act=welcome]').first.click()
        invite = panel.locator('[data-act="invite:3:home"]')
        expect(invite).to_be_enabled()
        expect(panel).to_contain_text('room for 3 eggs')
        expect(panel).to_contain_text('Room left for 1 egg')
        invite.scroll_into_view_if_needed()
        expect(invite).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        snap('choice')
        invite.click()
        expect(panel).to_contain_text('Migration to Rose Garden')
        assert p.evaluate('debugGame().incoming') == 3
        p.keyboard.press('Escape')
        expect(goal).to_contain_text('Room for 1 egg')
        expect(goal).to_contain_text('K while carrying queues a dig')
        assert p.evaluate('debugWorld().tick') == start
        assert goal.evaluate('g => g.scrollWidth <= g.clientWidth + 1 && g.scrollHeight <= g.clientHeight + 1')
        expect(goal).to_be_in_viewport()
        snap('hint')
        print('PASS invitation 1024×768', goal.inner_text(), flush=True)
    except Exception:
        snap('error')
        print(panel.inner_text()[-750:], goal.inner_text(), errors, flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=180000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, origin, args)
        browser.close()
