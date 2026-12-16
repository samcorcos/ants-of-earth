"""Run npm run build, then python tests/frontier.py.

Two Chromium profiles play the packaged game using clicks against the real HTTP server.
The injected clock replaces waiting. No snapshots, orders or saves are mocked.
"""
import argparse
import os
import json
import subprocess
from functools import cache
from contextlib import contextmanager
from pathlib import Path
from shutil import which
from subprocess import Popen, PIPE
from tempfile import NamedTemporaryFile, TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
LAUNCH = """
import {createFrontier} from './server/index.js'
import {readFileSync} from 'node:fs'
const {server}=createFrontier({seed:Number(process.env.WORLD_SEED), now:()=>Number(readFileSync(process.env.CLOCK,'utf8'))})
server.listen(Number(process.env.PORT),'127.0.0.1',()=>console.log(server.address().port))
"""


@contextmanager
def server(tmp, port=0, seed=42):
    env = dict(os.environ, CLOCK=str(tmp/'clock'), ANTS_DB=str(tmp/'region.db'), PORT=str(port), WORLD_SEED=str(seed))
    proc = Popen(['node', '--input-type=module', '-e', LAUNCH], env=env, cwd=ROOT, stdout=PIPE)
    try:
        yield int(proc.stdout.readline())
    finally:
        proc.terminate()
        proc.wait()


def control(page, key):
    return page.locator(f'[data-front="{key}"]')


def order(page, key):
    with page.expect_response(lambda r: r.url.endswith(('/api/order', '/api/join'))) as response:
        control(page, key).click()
    state = response.value.json()
    assert response.value.ok, (key, state)
    expect(page.locator('#f-connection')).to_have_text('Connected')
    return state


@cache
def summer_save():
    """Earn one deterministic starting colony per suite. Each page gets a copy."""
    path = os.environ.get('ANTS_TEST_SUMMER')
    if path and Path(path).is_file():
        return Path(path).read_text()
    save = subprocess.check_output(['node', 'tests/mature.js'], cwd=ROOT, text=True)
    if path:
        # Parallel first callers can both earn it. Publish only complete runs.
        with NamedTemporaryFile('w', dir=Path(path).parent, delete=False) as out:
            out.write(save)
        os.replace(out.name, path)
    return save


def prepare_yard(page):
    # Keep any existing campaign, including specialist saves and returning players.
    page.add_init_script("if (!localStorage.getItem('ants-of-earth.1')) "
                         "localStorage.setItem('ants-of-earth.1', " + json.dumps(summer_save()) + ")")


def frontier(context, port, errors, *, invite=False):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    prepare_yard(page)
    page.goto(f'http://127.0.0.1:{port}/', timeout=90000)
    page.locator('#brand').click()
    page.locator('#panel [data-act="frontier"]').click()
    if not invite:
        order(page, 'manual')
    return page


def qualify(page, site, region=0):
    expect(control(page, 'yard:nurse')).to_contain_text('Tend 1 brood')
    expect(control(page, 'yard:defend')).to_contain_text('Post 1 guard')
    for action in ['defend', 'defend', 'forage', 'nurse', 'nurse', 'nurse']:
        order(page, 'yard:'+action)
    if region:
        control(page, 'atlas').click()
        page.locator(f'.f-world [data-front="region:{region}"]').click()
    control(page, f'site:{site}').click()
    return order(page, 'found')['me']


def play(browser, tmp, screenshots):
    def capture(page, name):
        if screenshots:
            page.screenshot(path=screenshots/f'{name}.png', full_page=True)

    errors = []
    a, b = [browser.new_context(viewport={'width':1280, 'height':720}) for _ in range(2)]

    def tick(seconds):
        path = tmp/'next'
        path.write_text(str(1000000 + seconds))
        path.replace(tmp/'clock')

    tick(0)
    with server(tmp) as port:
        first = frontier(a, port, errors)
        second = frontier(b, port, errors)
        one = qualify(first, 4)
        two = qualify(second, 3)
        assert one['id'] != two['id']
        expect(second.locator('.f-grid')).to_contain_text('Relief teams left · 2/2')
        control(second, 'book').click()
        order(second, 'charter:guard')
        control(second, 'book').click()
        order(second, 'policy:harvest')
        expect(second.locator('.f-grid')).not_to_contain_text('Relief teams left')
        second.close()
        tick(15)
        control(first, 'site:3').click()
        state = order(first, 'claim')
        assert state['routes'][0]['to'] == 3
        tick(45)
        control(first, 'site:3').click()
        state = order(first, 'claim')
        assert next(n for n in state['nodes'] if n['id']==3)['guard'] == 1
        capture(first, 'siege')
        print('Siege started. Rival offline. Restarting server.', flush=True)

    tick(56)
    with server(tmp, port):
        second = frontier(b, port, errors)
        expect(control(first, 'site:3')).to_contain_text('Yours', timeout=12000)
        expect(control(second, 'site:3')).to_contain_text(one['name'])
        expect(second.locator('#f-who')).to_have_text(two['name'])
        expect(control(second, 'book')).to_contain_text('Lasting watch · 1/2')
        control(second, 'region:1').click()
        control(second, 'site:13').click()
        state = order(second, 'found')
        assert state['me']['qualified'] and state['me']['home'] == two['home']
        assert next(n for n in state['nodes'] if n['id']==13)['owner'] == two['id']
        order(first, 'offer:'+str(two['id']))
        state = order(second, 'accept:'+str(one['id']))
        assert state['deals'][0]['accepted']
        control(second, 'book').click()
        state = order(second, 'charter:fungus')
        assert next(c for c in state['me']['charters'] if c['species']=='guard')['count']==1
        capture(second, 'charters')
        control(second, 'book').click()
        tick(75)
        control(second, 'cross:4').click()
        state = order(second, 'supply')
        assert any(r['type']=='supply' and r['to']==4 for r in state['routes'])
        control(first, 'cross:13').click()
        state = order(first, 'trade')
        assert any(r['type']=='trade' and r['to']==13 for r in state['routes'])
        # Slower recruitment leaves room at the receiving nest for treaty support.
        order(first, 'policy:harvest')
        capture(first, 'crossing')
        tick(158)
        expect(first.locator('.f-logs')).to_contain_text('The crossing paid out')
        expect(first.locator('.f-logs')).to_contain_text('Reinforcements arrived.')
        capture(first, 'arrival')
        expect(control(second, 'book')).to_contain_text('Shared shelter · Earned', timeout=12000)
        control(second, 'book').click()
        expect(second.locator('.f-pages')).to_contain_text('Shared shelter at Mill pond')
        capture(second, 'earned')
        control(second, 'book').click()
        assert len(state['regions']) >= 16 and state['region'] == 1
        assert len(state['nodes']) < sum(r['count'] for r in state['regions'])
        control(first, 'atlas').click()
        capture(first, 'world')
        assert first.locator('.f-world svg').bounding_box()['height'] > 200
        first.locator('.f-world [data-front="region:15"]').click()
        expect(first.locator('.f-grid h2').first).to_have_text('Auckland')
        expect(first.locator('.f-map .f-site')).to_have_count(12)
        capture(first, 'auckland')
        control(first, 'return').click()
        expect(first.locator('.f-grid h2').first).to_have_text('Fair Oaks')
        control(first, 'book').click()
        expect(first.locator('.f-pages')).to_contain_text(two['name']+' · Shared shelter at Mill pond')
        control(first, 'book').click()
        first.keyboard.press('Escape')
        expect(first.locator('#frontier')).to_have_count(0)
        expect(first.locator('#panel [data-act="frontier"]')).to_be_visible()
        assert not errors, errors
        a.close()
        b.close()
        print('Restored identities, offline capture, sanctuary, resettlement, treaty supply and interregional trade verified.')


def voyage(browser, tmp, screenshots, source, destination, survives):
    """Same seed and treaty. A different pair of ports changes the outcome."""
    clock = tmp/'clock'
    clock.write_text('1000000')
    a, b = [browser.new_context(viewport={'width':1280, 'height':720}) for _ in range(2)]
    errors = []
    with server(tmp) as port:
        first = frontier(a, port, errors)
        second = frontier(b, port, errors)
        one = qualify(first, source, region=1)
        two = qualify(second, destination, region=4)
        order(first, 'offer:'+str(two['id']))
        order(second, 'accept:'+str(one['id']))
        control(first, 'book').click()
        order(first, 'charter:seed')
        control(first, 'book').click()
        control(first, 'cross:'+str(destination)).click()
        expect(first.locator('.f-grid')).to_contain_text('Arrival season · Bloom')
        state = order(first, 'trade')
        trip = next(r for r in state['routes'] if r['type']=='trade')
        assert trip['arrival'] >= 180
        assert trip['to'] == destination
        path = tmp/'next'
        path.write_text(str(1000000+trip['arrival']))
        path.replace(clock)
        outcome = 'Overseas stores arrived' if survives else 'The trade route closed'
        expect(first.locator('.f-logs')).to_contain_text(outcome, timeout=12000)
        expect(control(first, 'book')).to_contain_text('Bloom harvest · '+('Earned' if survives else '0/1'))
        if survives:
            expect(second.locator('.f-grid .f-brief').first).to_contain_text('Trade +1 guard')
        if screenshots:
            first.screenshot(path=screenshots/f'voyage-{source}.png')
        assert not errors, errors
        a.close()
        b.close()
        print(f'Port {source} to {destination} in {trip["arrival"]}s · {outcome}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--voyages', action='store_true', help='Compare two international routes')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser, Path(tmp), args.screenshots)
            if args.voyages:
                for source, destination, survives in [(20, 53, False), (23, 50, True)]:
                    folder = Path(tmp)/str(source)
                    folder.mkdir()
                    voyage(browser, folder, args.screenshots, source, destination, survives)
        finally:
            browser.close()
