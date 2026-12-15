"""After building, run python tests/frontier-alert.py.

The two profiles use real clicks. Only the shared server clock is stepped.
The active solo worker must pause precisely while viewing the urgent trip.
"""
from contextlib import closing
from sqlite3 import connect
from pathlib import Path
from shutil import copyfile, which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

from frontier import control, frontier, qualify, server, order


def play(browser, tmp):
    def tick(t):
        path = tmp / 'next'
        path.write_text(str(1_000_000+t))
        path.replace(tmp / 'clock')

    def act(fn):
        with a.expect_response('**/api/order') as fired:
            fn()
        state = fired.value.json()
        assert fired.value.ok, state.get('error')
        expect(a.locator('#f-connection')).to_have_text('Connected')
        return state['field']['workers'][0]

    tick(0)
    errors = []
    profiles = [browser.new_context(viewport={'width': 1360, 'height': 820}) for _ in range(2)]
    with server(tmp) as port:
        a, b = [frontier(c, port, errors) for c in profiles]
        keeper = qualify(a, 5)
        qualify(b, 6)
        order(a, 'policy:harvest')
        control(a, 'ground:5').click()
        field = a.locator('#frontier canvas')
        box = field.bounding_box()
        act(lambda: a.mouse.click(box['x']+box['width']*265/900, box['y']+box['height']*85/410))
        tick(5)
        act(a.locator('[data-food="0"]').click)
        tick(24)
        expect(a.locator('[data-teach]')).to_be_enabled()
        assert act(a.locator('[data-teach]').click)['auto']
        # Verify that following policy can be enabled then relinquished.
        assert act(a.locator('[data-duty]').click)['duty']
        # Fork the authenticated checkpoint before issuing any more orders.
        with closing(connect(tmp/'region.db')) as live, closing(connect(tmp/'taught.db')) as save:
            live.backup(save)
        assert not act(a.locator('[data-duty]').click)['duty']
        tick(45)
        control(a, 'fieldBack').click()
        order(a, 'policy:guard')
        control(a, 'leave').click()
        a.keyboard.press('Escape')
        a.bring_to_front()
        a.keyboard.press('Space')  # Restored solo saves start paused.
        solo = a.evaluate('debugGame().time')
        a.wait_for_function('t=>debugGame().time>t', arg=solo)
        tick(60)
        for _ in range(2):
            control(b, 'site:5').click()
            order(b, 'claim')
        alert = a.locator('#frontierAlarm [data-act="frontier"]')
        expect(alert).to_contain_text('Dry creek · 2 waves', timeout=12000)
        expect(alert).to_be_visible()
        alert.click()
        expect(a.locator('.sf-report')).to_contain_text('Attack in 11s')
        frozen = a.evaluate('debugGame().time')
        assert act(a.locator('[data-home]').click)['returning']
        tick(71)
        expect(a.locator('.ff-totals')).to_contain_text('0 guards')
        assert a.evaluate('debugGame().time') == frozen
        control(a, 'fieldBack').click()
        state = order(a, 'policy:harvest')
        assert next(n for n in state['nodes'] if n['id'] == 5)['owner'] == keeper['id']
        control(a, 'leave').click()
        a.wait_for_function('t=>debugGame().time>t', arg=frozen)
        expect(alert).not_to_be_visible()
        a.close()
        b.close()
        print('PASS solo alert, interrupted crossing, player rescue, exact solo pause and resume', flush=True)

    # Leave the order active on the second branch. The defender is absent
    # for both claims, the server restarts during recall and the trail resumes.
    copyfile(tmp/'taught.db', tmp/'region.db')
    tick(45)
    with server(tmp, port):
        a, b = [frontier(c, port, errors) for c in profiles]
        state = order(a, 'policy:guard')
        assert state['field']['workers'][0]['duty']
        a.close()
        tick(60)
        for _ in range(2):
            control(b, 'site:5').click()
            order(b, 'claim')
        b.close()
    tick(204)
    with server(tmp, port):
        a = frontier(profiles[0], port, errors)
        control(a, 'ground:5').click()
        expect(a.locator('.sf-record')).to_contain_text('8 stock')
        expect(a.locator('.sf-orders')).to_contain_text('1 recall')
        expect(a.locator('[data-duty]')).to_have_attribute('aria-pressed', 'true')
        control(a, 'leave').click()
        expect(a.locator('#frontierAlarm')).to_have_count(1)
        a.locator('#panel [data-act="restart"]').click()
        a.locator('#panel [data-act="season:crossing"]').click()
        expect(a.locator('#frontierAlarm')).to_have_count(0)
        # An unlocked save was replaced by a fresh yard. No background polls
        # or dead Defend button should follow it into the new game.
        requests = []
        a.on('request', lambda r: requests.append(r.url) if '/api/state' in r.url else None)
        a.wait_for_timeout(2600)
        assert not requests, requests
        assert not errors, errors
        for c in profiles:
            c.close()
        print('PASS unattended defense, second restart and automatic return to the taught fig')


if __name__ == '__main__':
    with sync_playwright() as pw, TemporaryDirectory() as d:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(d))
        browser.close()
