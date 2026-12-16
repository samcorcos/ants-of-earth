"""The last two sisters can live independently without changing our saved campaign."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('save', type=Path)
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=60000)

with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': args.save.read_text()}]}]}
    p = browser.new_page(storage_state=storage, viewport={'width': 1280, 'height': 800})
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    press = p.keyboard.press
    panel = p.locator('#panel')

    def click(key):
        area = '.places ' if key.startswith('site:') else ''
        panel.locator(f'{area}[data-act="{key}"]:visible').first.click()

    def advance(label):
        before = p.evaluate('debugWorld().tick')
        press('Space')
        p.wait_for_function('start=>debugWorld().tick>start+3', arg=before)
        press('Space')
        press('Escape')
        expect(panel).to_contain_text('The last two sisters')
        expect(panel).to_contain_text('Your own colony is safe')
        expect(panel).not_to_contain_text('fell')
        if args.screenshots:
            p.screenshot(path=args.screenshots/f'{label}.png')
        print('PASS', label, p.evaluate('[debugWorld().active,debugWorld().tick]'), flush=True)

    p.goto(origin)
    expect(p.locator('#pauseLabel')).to_be_visible()
    press('Escape')
    if not panel.locator('[data-act="turns"]').is_visible():
        click('showAll')
        press('Escape')
    click('turns')
    click('tryTurn:rose')
    expect(panel.locator('.d-brood')).to_contain_text('Rose Garden')
    original = p.evaluate('JSON.stringify(localStorage)')
    press('Escape')
    press('b')
    click('site:home')
    click('visit:home')
    press('b')
    click('site:garden')
    click('branch:garden')
    click('split:garden')
    assert p.evaluate("debugWorld().nodes.find(n=>n.id==='garden').owner==='kin'")
    press('Escape')
    advance('independent')
    press('Escape')
    press('b')
    click('site:garden')
    click('backBranch:garden')
    click('steward:garden')
    assert p.evaluate("debugWorld().active==='garden'")
    advance('backing')
    click('returnHome')
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert original == p.evaluate('JSON.stringify(localStorage)')
    assert not errors, errors
    browser.close()
