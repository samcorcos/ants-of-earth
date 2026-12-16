"""Desktop walkthrough from the earned Willow supply warning in paired-relief-run.js."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('save', type=Path)
parser.add_argument('--build', type=Path,
                    default=Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(exist_ok=True, parents=True)
print('build', sha256(args.build.read_bytes()).hexdigest(), flush=True)
state = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': args.save.read_text()}]}]}

with sync_playwright() as pw:
    expect.set_options(timeout=120000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180000)
    page = browser.new_page(viewport={'width': 1280, 'height': 800},
                            reduced_motion='reduce', storage_state=state)
    page.set_default_timeout(180000)
    page.route(fixture_origin + '/', lambda r: r.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(fixture_origin)
    panel = page.locator('#panel')
    warning = panel.locator('.d-shortage')
    press = page.keyboard.press

    def open_warning():
        page.locator('#distress [data-act="distress"]').click()
        expect(warning).to_contain_text('No fresh fruit reported')
        warning.scroll_into_view_if_needed()

    def button(action):
        return panel.locator(f'[data-act="{action}"]')

    def snap(name):
        print(name, page.evaluate('debugWorld().time'), flush=True)
        if args.evidence:
            page.screenshot(path=args.evidence / f'{name}.png')

    def field(site, expression):
        return page.evaluate(f'debugWorld().nodes.find(n=>n.id==="{site}").{expression}')

    expect(page.locator('#pauseLabel')).to_be_visible()
    open_warning()
    expect(warning).to_contain_text('Risk of loss in ~47s')
    expect(warning).to_contain_text('Worker 2')
    snap('warning')
    for key in ['creek', 'desert']:
        warning.locator(f'[data-act="visit:{key}"]').click()
        assert page.evaluate('debugWorld().active') == key
        assert page.evaluate('debugGame().ants.some(a=>a.id===debugGame().player&&!a.rival)')
        open_warning()
    button('relief:creek:house:desert').click()
    expect(panel).to_contain_text('Pantry Lane now shares with Mojave Wash')
    expect(button('relief:creek:house:creek')).to_have_count(0)
    expect(warning).to_contain_text('shared lane')
    snap('route')
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert field('house', 'aid') == 'desert'
    open_warning()
    button('pantries::creek').click()
    expect(panel).to_contain_text('Dedicated to Mojave Wash')
    button('pantries:respond:creek:house').click()
    assert field('house', 'respond') and not field('house', 'aid')
    snap('urgent')
    press('Escape')
    open_warning()
    warning.locator('[data-act^="watchScout:desert:"]').click()
    worker = 'debugGame().ants.find(a=>a.id===debugGame().player)'
    assert page.evaluate(f'{worker}.number') == 2
    before = page.evaluate(f'{worker}.health')
    assert before < .5
    press('r')
    assert page.evaluate(f'{worker}.task') == 'flee'
    snap('retreat')
    for key in ['x', 'x', 'x', 'Space']:
        press(key)
    page.wait_for_function(f'{worker}.health===1')
    press('Space')
    press('t')
    assert page.evaluate(f'{worker}.auto')
    snap('recovered')
    print('recovered', page.evaluate('debugWorld().time'), before, flush=True)
    press('Space')
    page.wait_for_function('debugWorld().time>=3645')
    press('Space')
    assert field('creek', 'sim.sugar') > 0
    assert field('creek', 'sim.stats.lost') == 0
    assert not errors, errors
    snap('first-arrival')
    print('first relief', field('creek', 'sim.sugar'), page.evaluate('debugWorld().time'))
    browser.close()
