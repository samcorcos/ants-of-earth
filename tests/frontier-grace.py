"""Exercise a delayed initial connection and explicit recovery from HTTP 408."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, control, order


def play(browser, folder):
    (folder / 'clock').write_text('1000000')
    errors = []
    profile = browser.new_context()
    with server(folder) as port:
        page = frontier(profile, port, errors, invite=True)
        held = []
        joins = []
        page.on('request', lambda req: joins.append(req.url) if req.url.endswith('/api/join') else None)
        # Hold only transport. The actual join and cookie come from SQLite.
        page.route('**/api/join', lambda route: held.append(route), times=1)
        with page.expect_response(lambda r: r.url.endswith('/api/progress'), timeout=18000) as probe:
            control(page, 'manual').click()
        assert probe.value.status == 404
        # A ticket still in transit cannot establish that replay has started.
        expect(page.locator('#f-connection')).to_have_text('Sending…')
        expect(page.locator('.f-notice')).to_contain_text('catching up', timeout=18000)
        expect(page.locator('#f-connection')).to_have_text('Still connecting…')
        assert len(held) == len(joins) == 1
        with page.expect_response(lambda r: r.url.endswith('/api/join')) as response:
            held.pop().continue_()
        assert response.value.ok
        player = response.value.json()['me']
        expect(page.locator('#f-connection')).to_have_text('Connected')
        expect(page.locator('.f-notice')).not_to_contain_text('catching up')
        assert len(joins) == 1

        # Keep a real order in flight past the early threshold. A fresh
        # player should not send another request at 400 ms on every click.
        page.evaluate('performance.clearResourceTimings()')
        page.route('**/api/order', lambda route: held.append(route), times=1)
        with page.expect_request(lambda r: r.url.endswith('/api/order')):
            control(page, 'yard:defend').click()
        page.wait_for_timeout(1100)
        with page.expect_response(lambda r: r.url.endswith('/api/order')) as done:
            held.pop().continue_()
        assert done.value.ok and done.value.json()['me']['home']['guards'] == 1
        # Use fetch start times, including the intercepted request's hold.
        # Transport timings can start on release after the progress check.
        page.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.endsWith('/api/order'))")
        timings = page.evaluate("""() => performance.getEntriesByType('resource')
            .filter(e=>e.name.endsWith('/api/order') || e.name.endsWith('/api/progress'))
            .map(e=>[e.name.split('/').pop(), e.startTime])""")
        sent = next(t for kind, t in timings if kind == 'order')
        assert not any(kind == 'progress' and 0 <= t-sent < 2000 for kind, t in timings), timings
        print('Fresh order timing', timings, flush=True)
        page.close()
    with server(folder, port) as port:
        page = frontier(profile, port, errors, invite=True)
        page.on('request', lambda req: joins.append(req.url) if req.url.endswith('/api/join') else None)
        page.route('**/api/join', lambda route: route.fulfill(status=408), times=1)
        control(page, 'manual').click()
        expect(page.locator('#frontier main')).to_contain_text('taking longer than expected')
        expect(control(page, 'manual')).to_have_text('Retry connection')
        assert len(joins) == 2
        assert order(page, 'manual')['me']['id'] == player['id']
        assert len(joins) == 3
        profile.close()
    assert not errors, errors
    print('One slow join, explicit timeout retry, same profile after SQLite restart')


if __name__ == '__main__':
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(directory))
        browser.close()
