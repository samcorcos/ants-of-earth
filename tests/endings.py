"""npm run build
node tests/campaign-run.js fungus --qualified --save /tmp/fungus-qualified.json
python tests/endings.py /tmp/fungus-qualified.json [--screenshots /tmp/ending]
"""
import argparse
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright, expect


def play(page, screenshots):
    def show(action):
        page.locator(f'[data-act="{action}"]:visible').click(timeout=8000)

    def chapter():
        page.keyboard.press('Escape')
        show('missions')

    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots / (name + '.png'))

    page.goto('http://localhost/')
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate("debugWorld().qualified && !debugWorld().won && debugWorld().species==='fungus'")
    page.keyboard.press('x')
    page.keyboard.press('x')
    chapter()
    capture('choice')
    show('ending:graft')
    for i, name in enumerate(['home', 'garden', 'house']):
        if i:
            chapter()
        show('ending:cut-' + name)
        assert page.evaluate('debugWorld().finale.donors.length') == i+1
        capture('donor-' + name)
        page.keyboard.press('Escape')
        if not i:
            page.keyboard.press('Space')
        page.wait_for_function('r => debugWorld().finale.round >= r', arg=i+1, timeout=90000)
    assert page.evaluate('debugWorld().won')
    capture('result')
    page.keyboard.press('Space')
    chapter()
    expect(page.locator('.ending')).to_contain_text('VICTORY')
    capture('victory')
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    show('save')
    page.reload()
    assert page.evaluate("debugWorld().won && debugWorld().finale.donors.length===3")
    tick = page.evaluate('debugWorld().tick')
    page.keyboard.press('Space')
    page.wait_for_function('tick => debugWorld().tick > tick + 30', arg=tick, timeout=10000)
    print('PASS three cuttings, campaign victory, save/load and continued play')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('fixture', type=Path)
    parser.add_argument('--build', type=Path, default=Path(__file__).resolve().parents[1] / 'dist/Ants-of-Earth.html')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    state = {'cookies': [], 'origins': [{'origin': 'http://localhost', 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': args.fixture.read_text()}]}]}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, storage_state=state)
        page.route('http://localhost/', lambda r: r.fulfill(body=args.build.read_text(), content_type='text/html'))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        try:
            play(page, args.screenshots)
            assert not errors, errors
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots / 'error.png')
            print(errors, page.locator('body').inner_text()[:1000])
            raise
        finally:
            browser.close()


if __name__ == '__main__':
    main()
