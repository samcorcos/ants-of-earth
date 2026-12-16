"""npm run build
node tests/campaign-run.js seed --qualified --save /tmp/seed-after.json
python3 tests/seed-rescue.py /tmp/seed-after.json [--screenshots /tmp/harvest]
"""
import argparse
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright


def play(page, screenshots):
    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots / (name + '.png'))

    def button(action):
        return page.locator(f'#panel [data-act="{action}"]:visible')

    def missions():
        press('Escape')
        button('missions').click()

    def reserve():
        return page.evaluate("""() => Object.fromEntries(debugWorld().nodes.map(
            n=>[n.id,n.sim.lineage.economy.reserve]))""")

    def focus():
        button('focus:0').click()
        if page.locator('#panel').is_visible():
            press('Escape')
        assert page.evaluate('debugGame().focus') == 0

    page.goto('http://localhost/')
    press = page.keyboard.press
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate("debugWorld().qualified && debugWorld().adaptationRecord && debugWorld().species==='seed'")
    before = reserve()
    missions()
    expect(button('ending:store-coast')).to_be_disabled()
    button('ending:store-desert').click()
    expect(page.locator('.ending')).to_contain_text('Mojave Wash selected')
    expect(button('ending:store-clear').locator('..')).to_contain_text('0s cool')
    button('ending:store-clear').click()
    assert reserve() == before
    button('ending:store-garden').click()
    other = button('ending:sow-garden-house')
    expect(other.locator('..')).to_contain_text('120s cool')
    expect(other.locator('..')).to_contain_text('s to gather per worker')
    other.scroll_into_view_if_needed()
    capture('pair')
    other.click()
    assert reserve() == {key: n - (4 if key in ('garden', 'house') else 0)
                         for key, n in before.items()}
    expect(page.locator('.ending')).to_contain_text('Rose Garden 0/4 · Pantry Lane 0/4')
    capture('start')
    # The second selection autosaves. The same two nests must still be
    # liable after a reload, with no additional charge.
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugWorld().finale.stores.map(s=>s.id)') == ['garden', 'house']
    assert reserve()['garden'] == before['garden'] - 4
    press('x')
    press('x')
    missions()
    # Expansion can finish at any of the seven sites. Visit the chosen
    # granary before issuing its orders if we are still elsewhere.
    if page.evaluate('debugWorld().active') == 'garden':
        button('orders').click()
    else:
        button('visit:garden').click()
        press('o')
    assert page.evaluate('debugWorld().active') == 'garden'
    focus()
    missions()
    button('visit:house').click()
    assert page.evaluate('debugWorld().active') == 'house'
    press('o')
    focus()
    press('Space')
    page.wait_for_function("debugWorld().finale.status!=='running'", timeout=150000)
    assert page.evaluate('debugWorld().won'), page.evaluate('debugWorld().finale')
    press('Space')
    missions()
    expect(page.locator('.ending')).to_contain_text('VICTORY')
    expect(page.locator('.ending')).to_contain_text('Rose Garden 4/4 · Pantry Lane 4/4')
    capture('victory')
    print('PASS changed first store, paid once, restored both granaries after reload')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('fixture', type=Path)
    parser.add_argument('--build', type=Path, default=Path(__file__).resolve().parents[1] / 'dist/Ants-of-Earth.html')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    state = {'cookies': [], 'origins': [{'origin': 'http://localhost', 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': args.fixture.read_text()}]}]}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=state)
        page.route('http://localhost/', lambda route: route.fulfill(path=args.build))
        page.set_default_timeout(30000)
        page.set_default_navigation_timeout(60000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            play(page, args.screenshots)
            assert not errors, errors
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots / 'error.png')
            print(errors, page.locator('body').inner_text()[:600])
            raise
        finally:
            browser.close()
