"""Run both paths to a working tender from the same post-heat Oak colony."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = 'http://localhost'
parser = ArgumentParser()
parser.add_argument('--build', type=Path, default=ROOT/'dist/Ants-of-Earth.html')
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)

# This campaign has yet to launch its first queen.
save = check_output(['node', '--input-type=module', '-e', """
import {mature} from './src/mature.js'
import {campaign} from './src/campaign.js'
const data=mature(42)
data.realm=campaign(data.s,'guard')
delete data.realm.nodes[0].sim
console.log(JSON.stringify(data))
"""], cwd=ROOT, text=True)

def exercise(browser, manual):
    state = {'cookies': [], 'origins': [{'origin': URL, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    page = browser.new_page(viewport={'width':1280,'height':720}, storage_state=state)
    page.route(URL+'/', lambda r: r.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    press = page.keyboard.press
    panel = page.locator('#panel')
    label = 'invite' if manual else 'wait'

    def click(key):
        button = panel.locator(f'[data-act="{key}"]').first
        standing = panel.get_by_text('Standing orders', exact=True)
        if not button.is_visible() and standing.is_visible():
            standing.click()
        button.click()

    def snap(name):
        if args.screenshots:
            page.screenshot(path=args.screenshots/f'{label}-{name}.jpg')

    def go(condition):
        press('Space')
        page.wait_for_function(condition, timeout=180000)
        press('Space')

    press('b')
    click('site:garden')
    click('found:0')
    press('b')
    for _ in range(3):
        press('x')
    go('debugWorld().nodes.find(n=>n.id==="garden").owner==="us"')
    press('b')
    click('site:garden')
    click('visit:garden')
    press('b')
    click('habitat:policy')
    assert 'Tender queued · needs 2 workers' in panel.inner_text()
    assert 'Cancel tender order' in panel.inner_text()
    click('planwork:garden')
    assert 'Chamber queued · needs 2 workers' in panel.inner_text()
    snap('queued')
    press('b')
    if manual:
        page.locator('#stores [data-act="workers"]').click()
        click('welcome')
        assert panel.locator('[data-act="invite:1:home"]').is_disabled()
        click('dig')
        go('debugGame().rooms>0')
        press('t')
        page.locator('#stores [data-act="workers"]').click()
        click('welcome')
        click('invite:1:home')
        snap('invite')
        press('Escape')
        go('debugGame().ecology.staff!=null && debugGame().ants.some(a=>a.errand&&a.task==="guard")')
    else:
        go('debugGame().ecology.staff!=null && debugGame().ants.some(a=>a.task==="dig")')
    press('b')
    snap('active')
    print(label, 'age', page.evaluate('debugGame().ecology.age'), flush=True)
    assert 'Tender #' in panel.inner_text()
    assert 'Release tender' in panel.inner_text()
    if manual:
        assert 'Chamber queued' not in panel.inner_text()
        assert page.evaluate('debugGame().ants.some(a=>a.origin==="Oak Hollow")')
    else:
        assert 'digging' in panel.inner_text()
    press('b')
    if not manual:
        go('debugGame().rooms>0')
    assert not page.evaluate('debugGame().buildTo')
    lost = page.evaluate('debugGame().ecology.rose.lost')
    if manual:
        # The tender still has a General role. Her actual assignment keeps
        # her away from food trips and nursing until the order is released.
        tender, other = page.evaluate("""() => {
            const s=debugGame(), id=s.ecology.staff
            return [id,s.ants.find(a=>!a.rival&&a.id!==id).id]
        }""")
        page.locator('#stores [data-act="workers"]').click()
        expect(panel).to_contain_text('1 can forage')
        expect(panel).to_contain_text('Protecting aphids')
        click(f'inspect:{tender}')
        expect(panel).to_contain_text('Release her in the Atlas')
        click('workers')
        click(f'inspect:{other}')
        expect(panel).to_contain_text('Your only automatic forager')
        click(f'role:{other}:nurse')
        press('o')
        expect(panel.locator('.orderCost')).to_contain_text('No free forager')
        click('workers')
        expect(panel).to_contain_text('0 can forage')
        press('Escape')
        press('b')
        expect(panel).to_contain_text('Release the tender')
        click('habitat:policy')
        expect(panel).to_contain_text('Tending takes your last free forager')
        snap('cost')
        press('b')
        before = page.evaluate('debugGame().stats.delivered')
        go(f'debugGame().stats.delivered>{before} || debugGame().ecology.age>175')
        assert page.evaluate('debugGame().stats.delivered') > before
        print('Released the last forager and brought food back', flush=True)
    assert not errors, errors
    page.close()
    return lost

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    early = exercise(browser, True)
    late = exercise(browser, False)
    print('Aphids lost by first staffing and chamber opening', early, late)
    assert early < late
    browser.close()
