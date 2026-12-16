"""Cold replay past 30s, followed by a killed process and a deliberate retry.

Run after npm run build. Only synthetic clock reads are slowed. No HTTP,
simulation, save, browser storage or order is substituted during replay.
"""
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from shutil import which
from subprocess import Popen, PIPE
from tempfile import TemporaryDirectory
from time import monotonic, sleep

from playwright.sync_api import expect, sync_playwright
from frontier import ROOT, frontier, control, order

LAUNCH = """
import {createFrontier} from './server/index.js'
const delay=new Int32Array(new SharedArrayBuffer(4))
const {server}=createFrontier({seed:42, now:()=>{
  Atomics.wait(delay,0,0,Number(process.env.DELAY))
  return Number(process.env.STAMP)
}})
server.listen(Number(process.env.PORT),'127.0.0.1',()=>console.log(server.address().port))
"""


@contextmanager
def operator(folder, port=0, hours=0, delay=0):
    env = dict(os.environ, ANTS_DB=str(folder/'region.db'), PORT=str(port),
               STAMP=str(1000000 + 3600*hours), DELAY=str(delay))
    proc = Popen(['node', '--input-type=module', '-e', LAUNCH], env=env, cwd=ROOT, stdout=PIPE)
    try:
        yield int(proc.stdout.readline()), proc
    finally:
        proc.terminate()
        proc.wait()


def play(browser, folder):
    errors, joins, progress = [], [], []
    profile = browser.new_context()
    with operator(folder) as (port, _):
        page = frontier(profile, port, errors)
        player = order(page, 'yard:defend')['me']
        page.close()
    with operator(folder, port, 6, 180):
        page = frontier(profile, port, errors, invite=True)
        page.on('request', lambda req: joins.append(req.url) if req.url.endswith('/api/join') else None)
        page.on('response', lambda res: progress.append(res) if res.url.endswith('/api/progress') and res.ok else None)
        # Let the first progress read overtake the POST at the transport layer.
        held = []
        page.route('**/api/join', lambda route: held.append(route), times=1)
        start = monotonic()
        with page.expect_response(lambda r: r.url.endswith('/api/join'), timeout=185000) as response:
            with page.expect_response(lambda r: r.url.endswith('/api/progress'), timeout=25000) as first:
                control(page, 'manual').click()
            assert first.value.status == 404
            held.pop().continue_()
            expect(page.locator('#f-connection')).to_contain_text('Catching up', timeout=20000)
        elapsed = monotonic()-start
        assert elapsed > 30 and len(joins) == 1
        expect(page.locator('#f-connection')).to_have_text('Connected')
        state = response.value.json()
        assert state['tick'] == 21600 and state['me']['id'] == player['id']
        assert state['me']['home'] == player['home']
        values = [res.json()['percent'] for res in progress]
        assert len(set(values)) > 1 and values == sorted(values), values
        print(f'One join in {elapsed:.1f}s. Progress {values}', flush=True)
    # Keep the page open across a restart. Its next poll and an order
    # clicked during that poll carry different generations of order keys.
    expect(page.locator('#f-connection')).to_have_text('Disconnected', timeout=20000)
    with operator(folder, port, 7, 250):
        expect(page.locator('#f-connection')).to_contain_text('Catching up', timeout=20000)
        with page.expect_response(lambda r: r.url.endswith('/api/order'), timeout=60000) as response:
            control(page, 'yard:defend').click()
        assert response.value.status == 409 and response.value.json()['code'] == 'stale_order'
        expect(page.locator('.f-notice')).to_contain_text('Order expired')
        expect(page.locator('#f-connection')).to_have_text('Connected')
        player = order(page, 'yard:defend')['me']
        assert player['home']['turn'] == player['home']['guards'] == 2
        assert len(joins) == 1
        print('Rejected the stale click during an active poll. Accepted the reviewed order once.', flush=True)
        page.close()
    with operator(folder, port, 11, 110) as (_, proc):
        page = frontier(profile, port, errors, invite=True)
        page.on('request', lambda req: joins.append(req.url) if req.url.endswith('/api/join') else None)
        control(page, 'manual').click()
        expect(page.locator('#f-connection')).to_contain_text('Catching up', timeout=28000)
        start = monotonic()
        while not (folder/'region.db.recovering').exists():
            assert monotonic()-start < 120
            sleep(0.05)
        proc.kill()
        proc.wait()
        expect(control(page, 'manual')).to_have_text('Retry connection', timeout=20000)
        assert len(joins) == 2
    with operator(folder, port, 11):
        state = order(page, 'manual')
        assert len(joins) == 3
        assert state['tick'] == 39600 and state['me']['id'] == player['id']
        assert state['me']['home'] == player['home']
        profile.close()
    with sqlite3.connect(folder/'region.db') as db:
        assert db.execute('SELECT count(*) FROM sessions').fetchone() == (1,)
        assert db.execute('SELECT count(*) FROM receipts').fetchone() == (2,)
    assert not (folder/'region.db.recovering').exists()
    assert not errors, errors
    print('Interrupted during replay, one explicit retry, same browser profile and two reviewed receipts.')


if __name__ == '__main__':
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(directory))
        browser.close()
