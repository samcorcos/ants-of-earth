"""Choose a sister on a played Fair Oaks save and reload her mid-migration."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root / 'dist')
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
body = (args.dist / 'Ants-of-Earth.html').read_bytes()
save = check_output(['node', 'tests/greenways-run.js', '--fixture'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': save}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []

    def snap(name):
        if args.screenshots:
            p.screenshot(path=args.screenshots / (name+'.jpg'), quality=96)

    def click(action):
        p.locator(f'[data-act="{action}"]:visible').first.click()

    def atlas():
        press('b')
        p.locator('.places [data-act="site:garden"]').click()
        expect(p.locator('#earth[aria-label*="Scout · short"]')).to_be_visible(timeout=30000)

    for role, trail, eta in [('scout', 'Short', 52), ('carrier', 'Cover', 38)]:
        p = browser.new_page(viewport={'width': 1280, 'height': 800}, storage_state=state)
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(origin+'/', lambda r: r.fulfill(body=body, content_type='text/html'))
        p.set_default_timeout(90000)
        p.goto(origin+'/')
        press = p.keyboard.press
        atlas()
        panel = p.locator('.dispatch')
        panel.locator('summary', has_text='Walks · Scout 52s / Carrier 38s').click()
        expect(panel).to_contain_text('2.2 km · 26% green')
        expect(panel).to_contain_text('3.2 km · 85% green')
        snap(role+'-coverage')
        panel.locator('summary', has_text='Choose which sister').click()
        button = panel.locator('[data-act^="chooseMigrant:garden:"]', has_text=role+' · '+trail).first
        expect(button).to_contain_text(trail+' '+str(eta)+'s')
        button.scroll_into_view_if_needed()
        snap(role+'-roles')
        button.click()
        migration = "debugWorld().trips.find(t=>t.kind==='move')"
        trip = p.evaluate(migration)
        assert trip['named'] and trip['duration'] == eta
        assert trip['party'][0]['role'] == role
        press('Escape')
        press('x')
        press('x')
        press('Space')
        p.wait_for_function(migration+'?.progress > 0.42')
        press('Space')
        atlas()
        snap(role+'-halfway')
        halfway = p.evaluate(migration)
        press('Escape')
        click('menu')
        click('save')
        p.reload()
        assert p.evaluate(migration) == halfway
        press('x')
        press('x')
        press('Space')
        p.wait_for_function('!'+migration)
        press('Space')
        migrant = p.evaluate("debugWorld().nodes.find(n=>n.id==='garden').sim.ants.find(b=>b.origin)")
        assert migrant['role'] == role
        assert migrant['career']['originKey'] == trip['party'][0]['career']['originKey']
        print('Rose Garden received', role, 'via', trail, eta, 'seconds, career', migrant['career']['originKey'])
        p.close()

    assert not errors, errors
    browser.close()
