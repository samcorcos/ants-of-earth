"""Review a physically earned path without spending, then send a queen."""
from pathlib import Path
from shutil import which
import subprocess
import sys

from playwright.sync_api import sync_playwright
from browser_server import fixture_origin, serve_fixture

root = Path(__file__).resolve().parent.parent
build = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'dist/Ants-of-Earth.html'
origin = fixture_origin
save = subprocess.check_output(['node', 'tests/border-run.js', '--fixture'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': save}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    serve_fixture(p, build.resolve())
    p.goto(origin + '/')
    p.set_default_timeout(105000)
    press = p.keyboard.press
    press('Space')
    view = p.locator('#opening [data-act="seePass"]')
    view.wait_for()
    press('Space')
    view.click()
    p.wait_for_function('''() => {
        const s = debugGame(), target = worldToScreen(s.foods[s.border.food])
        return s.border.shown && Math.abs(target.x - 640) < 2
    }''')
    p.mouse.click(640, 434)
    assert p.evaluate('debugGame().focus') == 17
    print('Focused', p.evaluate('debugGame().time'))
    press('x')
    press('x')
    press('Space')
    # Use the badge under the plum again. First contact can take the
    # corner card while the game is paused, even with a valid shortcut.
    p.wait_for_function("debugGame().border.ours?.strength === 3 && debugGame().sugar >= 10")
    press('Space')
    print('Returned', p.evaluate('debugGame().time'))
    assert p.evaluate("debugGame().protein >= 2")
    pantry = '() => [debugGame().sugar, debugGame().protein]'
    before = p.evaluate(pantry)
    p.mouse.click(640, 434)
    p.locator('[data-act="flyPass"]').wait_for(timeout=15000)
    assert p.evaluate(pantry) == before
    assert p.evaluate('debugWorld().trips.length') == 0
    p.locator('[data-act="flyPass"]').click()
    assert p.evaluate(pantry) == [before[0] - 10, before[1] - 2]
    assert p.evaluate('debugWorld().trips.map(t => [t.kind,t.to,t.duration])') == [['found', 'house', 26]]
    print('Departed', p.evaluate('debugGame().time'), 'pantry', p.evaluate(pantry))
    press('Escape')
    press('Space')
    p.wait_for_function("debugWorld().nodes.find(n => n.id === 'house').owner === 'us'")
    press('b')
    print('Settled', p.evaluate('debugGame().time'))
    assert not errors, errors
    browser.close()
