"""Run npm run build, then python tests/frontier.py.

Two browsers play the packaged game using clicks against the real HTTP server.
The injected clock replaces waiting. No snapshots, orders or saves are mocked.
"""
import os
from contextlib import contextmanager
from pathlib import Path
from shutil import which
from subprocess import Popen, PIPE
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
LAUNCH = """
import {createFrontier} from './server/index.js'
import {readFileSync} from 'node:fs'
const {server}=createFrontier({now:()=>Number(readFileSync(process.env.CLOCK,'utf8'))})
server.listen(Number(process.env.PORT),'127.0.0.1',()=>console.log(server.address().port))
"""


@contextmanager
def server(tmp, port=0):
    env = dict(os.environ, CLOCK=str(tmp/'clock'), ANTS_DB=str(tmp/'region.db'), PORT=str(port))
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


def frontier(context, port, errors):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{port}/')
    page.locator('#brand').click()
    page.locator('[data-act="frontier"]').click()
    return page


def qualify(page, site):
    order(page, 'join')
    for action in ['defend', 'defend', 'forage', 'nurse', 'nurse', 'nurse']:
        order(page, 'yard:'+action)
    control(page, f'site:{site}').click()
    return order(page, 'found')['me']


def play(browser, tmp):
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
        order(second, 'policy:harvest')
        second.close()
        tick(15)
        control(first, 'site:3').click()
        state = order(first, 'claim')
        assert state['routes'][0]['to'] == 3
        tick(45)
        control(first, 'site:3').click()
        state = order(first, 'claim')
        assert state['nodes'][2]['guard'] == 1
        print('Siege started. Rival offline. Restarting server.', flush=True)

    tick(56)
    with server(tmp, port):
        second = frontier(b, port, errors)
        expect(control(first, 'site:3')).to_contain_text('Yours', timeout=12000)
        expect(control(second, 'site:3')).to_contain_text(one['name'])
        expect(second.locator('#f-who')).to_have_text(two['name'])
        control(second, 'region:1').click()
        control(second, 'site:13').click()
        state = order(second, 'found')
        assert state['me']['qualified'] and state['me']['home'] == two['home']
        assert state['nodes'][12]['owner'] == two['id']
        order(first, 'offer:'+str(two['id']))
        state = order(second, 'accept:'+str(one['id']))
        assert state['deals'][0]['accepted']
        tick(75)
        control(second, 'cross:4').click()
        state = order(second, 'supply')
        assert any(r['type']=='supply' and r['to']==4 for r in state['routes'])
        control(first, 'cross:13').click()
        state = order(first, 'trade')
        assert any(r['type']=='trade' and r['to']==13 for r in state['routes'])
        tick(158)
        expect(first.locator('.f-logs')).to_contain_text('The crossing paid out')
        expect(first.locator('.f-logs')).to_contain_text('Reinforcements arrived.')
        first.keyboard.press('Escape')
        expect(first.locator('#frontier')).to_have_count(0)
        expect(first.locator('[data-act="frontier"]')).to_be_visible()
        assert not errors, errors
        print('Restored identities, offline capture, sanctuary, resettlement, treaty supply and interregional trade verified.')


if __name__ == '__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser, Path(tmp))
        finally:
            browser.close()
