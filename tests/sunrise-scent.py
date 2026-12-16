"""Delegate the same earned Willow crossing with and without a standing trail."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root/'dist')
parser.add_argument('--saves', type=Path)
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--challenge', action='store_true', help='Insist on the direct trail despite flood risk')
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist/'Ants-of-Earth.html').read_bytes()

with TemporaryDirectory() as directory, sync_playwright() as pw:
    saves = args.saves or Path(directory)
    if not args.saves:
        for name in ['sunrise', 'flood-walk', 'sunrise-scent']:
            run(['node', f'tests/{name}-run.js', saves, '--saves-only'], cwd=root, check=True)
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []
    expect.set_options(timeout=90000)
    save = (saves/'scent-230.json').read_text()
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 800})
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
    p.set_default_timeout(90000)
    p.goto(origin+'/')
    press = p.keyboard.press

    def snap(name):
        if args.screenshots:
            p.screenshot(path=args.screenshots/f'{name}.jpg', quality=96)

    def click(action):
        p.locator(f'[data-act="{action}"]:visible').first.click()

    start = p.evaluate('debugWorld().time')
    press('o')
    click('plan:12')
    expect(p.locator('#routeTitle')).to_contain_text('ledge scent (~51s left)')
    expect(p.locator('#routeTitle')).to_contain_text('bonus chain')
    snap('01-scent')
    if args.challenge:
        click('resetpath')
        expect(p.locator('#routeTitle')).to_contain_text('flood risk')
        click('apply')
    else:
        click('release')
    assert bool(p.evaluate('debugGame().foods[12].planned')) == args.challenge
    press('b')
    click('habitat:policy')
    assert not p.evaluate('debugGame().ecology.policy')
    press('Escape')
    press('o')
    click('focus:12')
    assert p.evaluate('debugGame().focus') == 12
    assert p.evaluate('debugWorld().time') == start
    sister = 'debugGame().ants.find(a=>a.number===2&&!a.rival)'
    for key in ['x', 'x', 'x', 'Space']:
        press(key)
    p.wait_for_function(sister+'.load', timeout=180000)
    press('Space')
    reason = p.evaluate(sister+'.reason')
    print('Worker 2', reason, flush=True)
    assert ('ledge scent' in reason) == (not args.challenge)
    press('o')
    panel = p.locator('#panel')
    panel.locator('[data-act="workers"]').first.click()
    sister_id = p.evaluate(sister+'.id')
    panel.locator(f'[data-act="inspect:{sister_id}"]').click()
    expect(panel).to_contain_text(reason)
    snap('02-sister')
    press('Escape')
    press('Space')
    record = f"debugWorld().nodes.find(n=>n.id==='creek').memories.find(r=>r.worker===2&&r.end>{start})"
    p.wait_for_function('!!'+record, timeout=180000)
    press('Space')
    actual = p.evaluate(record)
    assert actual['fate'] == ('Sunrise flood · load lost' if args.challenge else 'Delivered'), actual['fate']
    elapsed = round(actual['end']-start, 1)
    assert abs(elapsed-(50 if args.challenge else 82.8)) < .15, elapsed
    assert p.evaluate(sister+'.career.fed') == 1
    print('Worker 2', actual['fate'], elapsed, 'seconds', flush=True)
    assert not errors, errors
    browser.close()
