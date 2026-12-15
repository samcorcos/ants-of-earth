"""After building, run python tests/frontier-compact.py.

Four isolated profiles. Restore one SQLite checkpoint to compare a failed
promise, a switch and a deliberate diversion. Keep the picker phone-sized.
"""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import which, copyfile
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, order, control, qualify


def frontier(context, port, errors):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{port}/')
    page.locator('[data-act="menu"]:visible').first.click()
    page.locator('[data-act="frontier"]').click()
    return page


def play(browser, tmp, shots):
    profiles = [browser.new_context(viewport={'width': 390 if i == 1 else 1220, 'height': 844})
                for i in range(4)]
    errors = []

    def tick(t):
        file = tmp / 'next'
        file.write_text(str(1_000_000 + t))
        file.replace(tmp / 'clock')

    def collect(page):
        control(page, 'ground:6').click()
        for selector in ('[data-pack]', '[data-food="0"]'):
            with page.expect_response(lambda r: r.url.endswith('/api/order')) as response:
                page.locator(selector).click()
            assert response.value.ok, response.value.text()
        control(page, 'fieldBack').click()

    def claim(page, site):
        control(page, f'site:{site}').click()
        order(page, 'claim')

    def finish(pages, mode):
        a, b, c, d = pages
        expect(b.locator('.f-grid')).to_contain_text('Possible attack before delivery')
        expect(b.locator('.f-grid')).to_contain_text('Sending ends your pact')
        assert b.locator('#frontier').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
        send = '1-0' if mode == 'stay' else '2-1'
        if shots and mode == 'switch':
            control(b, 'compact:send:'+send).scroll_into_view_if_needed()
            b.screenshot(path=shots/'switch.png')
        order(b, 'compact:send:'+send)
        if mode == 'keep':
            order(c, 'compact:keep:2')
        tick(170)
        if mode == 'stay':
            expect(b.locator('.f-grid')).to_contain_text('No diversion confirmed')
        claim(b, 2)
        claim(d, 6)
        claim(d, 6)
        tick(181)
        state = order(a, 'policy:harvest')
        assert state['me']['crest'] == 'sugar'
        home = next(n for n in state['nodes'] if n['id'] == 6)
        assert home['owner'] == (picker if mode == 'switch' else attacker)
        events = {row['id']: row['events'] for row in state['evidence']}
        assert any(e['kind'] == 'switch' for e in events.get(picker, [])) == (mode != 'stay')
        assert any(e['kind'] == 'hoard' for e in events.get(other, [])) == (mode == 'keep')
        assert not any(e['kind'] == 'hoard' for e in events.get(first, []))
        print(mode, 'Fallen peach owner', home['owner'], flush=True)
        for page in pages:
            page.close()

    tick(0)
    with server(tmp) as port:
        pages = [frontier(context, port, errors) for context in profiles]
        a, b, c, d = pages
        first, picker, other, attacker = [qualify(p, site)['id'] for p, site in zip(pages, (7, 6, 10, 5))]
        control(a, 'book').click()
        order(a, 'crest:sugar')
        control(a, 'book').click()
        for person, page in [(first, a), (other, c)]:
            order(b, f'offer:{person}')
            order(page, f'accept:{picker}')
        collect(b)
        tick(45)
        for page, site in [(a, 7), (c, 10)]:
            control(page, 'site:6').click()
            expect(page.locator('.f-grid')).to_contain_text('Commit to up to two trips')
            order(page, f'compact:offer:{site}-6-{picker}')
        order(b, 'compact:send:1-0')
        tick(120)
        collect(b)
        tick(155)
        order(b, 'policy:harvest')
        with closing(connect(tmp/'region.db')) as db, closing(connect(tmp/'decision.db')) as save:
            db.backup(save)
        finish(pages, 'stay')

    for outcome in ('switch', 'keep'):
        tick(155)
        copyfile(tmp/'decision.db', tmp/'region.db')
        with server(tmp, port):
            finish([frontier(context, port, errors) for context in profiles], outcome)
    for context in profiles:
        context.close()
    assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    shots = parser.parse_args().screenshots
    if shots:
        shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(tmp), shots)
        browser.close()
