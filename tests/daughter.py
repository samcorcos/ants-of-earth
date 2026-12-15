"""After building, run python3 tests/daughter.py [--phone] [--realtime]."""
import argparse
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--phone', action='store_true')
parser.add_argument('--realtime', action='store_true')
parser.add_argument('--build', type=Path, default=root / 'dist/Ants-of-Earth.html')
args = parser.parse_args()
origin = 'http://localhost'
save = subprocess.check_output(['node', 'tests/daughter-run.js'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': save}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    viewport = {'width': 390, 'height': 844} if args.phone else {'width': 1280, 'height': 720}
    p = browser.new_page(storage_state=state, viewport=viewport, has_touch=args.phone)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(origin + '/', lambda r: r.fulfill(path=args.build.resolve()))
    p.goto(origin + '/')
    p.set_default_timeout(75000)
    press = p.keyboard.press

    def action(key, area=''):
        button = p.locator(f'{area} [data-act="{key}"]:visible').first
        button.tap() if args.phone else button.click()

    def check(label):
        print(label, p.evaluate("""() => {
            const w=debugWorld(),m=w.nodes[0].sim,s=w.nodes[2].sim
            return [Math.round(w.time),m.sugar,s?.sugar,s?.ecology.harvest,s?.ecology.exposure]
        }"""), flush=True)

    press('b')
    action('site:house', '.places')
    action('flyPass')
    press('Escape')
    assert p.evaluate('debugGame().sugar') == 0
    check('Departure')
    if not args.realtime:
        press('x')
        press('x')
    press('Space')
    p.wait_for_function("debugWorld().nodes[2].owner === 'us'")
    action('site:house', '#birth')
    action('visit:house')
    check('Settlement')
    # Visit the habitat orders, then follow the worker back outside.
    press('b')
    press('Escape')
    action('jam:lead')
    p.wait_for_function('debugGame().ecology.harvest === 1')
    press('Space')
    check('First jam')
    assert p.evaluate('debugGame().sugar') == 8
    action('jam:give')
    assert p.evaluate('debugGame().sugar') == 2
    assert p.evaluate("debugWorld().trips.filter(t => t.kind==='supply').length") == 1
    action('jam:north')
    assert p.evaluate('debugGame().ants[0].auto')
    press('Space')
    p.wait_for_function('debugWorld().deliveries === 1')
    check('Convoy')
    p.wait_for_function('debugGame().ecology.age >= 115', timeout=180000)
    check('Inspection')
    assert p.evaluate('debugGame().ecology.success')
    assert not errors, errors
    browser.close()
