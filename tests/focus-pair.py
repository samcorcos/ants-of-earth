"""Earn the Lean 73 approach, then compare manual and automatic jobs on the rendered client."""
from pathlib import Path
from shutil import which
from subprocess import check_output
import sys
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
shots = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if shots:
    shots.mkdir(parents=True, exist_ok=True)
raw = check_output(['node', 'tests/policies.js', '--standing', '--lift-save'], cwd=root, text=True)

with game_origin(root / 'dist') as origin, sync_playwright() as pw:
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180_000)
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=state)
    page.set_default_timeout(180_000)
    expect.set_options(timeout=90_000)
    errors = []
    page.on('pageerror', lambda event: errors.append(str(event)))
    panel = page.locator('#panel')
    fruit = panel.locator('[data-act="focus:17"]')
    beetle = panel.locator('[data-act="focus:9"]')
    paused = page.locator('#pauseLabel')
    press = page.keyboard.press

    def capture(name):
        if shots:
            page.screenshot(path=shots / (name + '.jpg'), quality=88)

    def crew():
        return page.evaluate("""() => debugGame().ants.filter(a => !a.rival)
            .map(a => [a.number, a.task, a.source+1, a.load])""")

    page.goto(origin + '/Ants-of-Earth.html', wait_until='domcontentloaded')
    page.wait_for_function('() => !!window.debugWorld?.()?.nodes && !!window.debugGame?.()', polling=600)
    expect(paused).to_be_visible()
    assert page.evaluate('debugGame().tick') == 646 * 30
    before = crew()
    print('At the beetle', before, flush=True)
    assert [row[1] for row in before] == ['waiting', 'forage', 'home', 'scout', 'home', 'scout']
    expect(page.locator('#goal')).to_contain_text('A sister is coming')
    capture('approach')

    # Calling again while a sister is already coming adds nobody.
    press('t')
    press('c')
    press('o')
    expect(fruit).to_contain_text('Risks #10 pair')
    expect(beetle).not_to_contain_text('Risks')
    capture('manual')
    press('Escape')
    press('t')
    press('o')
    expect(fruit).to_contain_text('Breaks #10 pair')
    expect(fruit).to_contain_text('Ignores alarms')
    expect(beetle).not_to_contain_text('Breaks')
    expect(panel.locator('.orderCost')).to_contain_text('Up to 4 workers')
    expect(panel.locator('[data-site="17"]')).to_contain_text('Auto ~73s · Direct ~29s')
    for width, height in [(1440, 900), (1024, 768)]:
        page.set_viewport_size({'width': width, 'height': height})
        for target in (fruit, beetle, panel.locator('.orderCost')):
            expect(target).to_be_in_viewport(ratio=1)
            assert target.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        capture('auto-' + str(width))
    assert crew() == before
    fruit.click()
    if panel.is_visible():
        press('Escape')
    expect(paused).to_be_visible()
    press('Space')
    page.wait_for_function('debugGame().time > 646.1')
    press('Space')
    expect(paused).to_be_visible()
    after = crew()
    print('After the plum order', after, flush=True)
    assert [row[2] for row in after] == [18, 18, 3, 18, 3, 18]
    assert [row[3] for row in after] == [None, None, 'protein', None, 'protein', None]
    press('o')
    expect(panel.locator('[data-site="17"]')).to_contain_text('Release focus')
    expect(panel).not_to_contain_text('Breaks #10 pair')
    capture('ordered')
    assert not errors, errors
    browser.close()
