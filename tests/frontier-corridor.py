"""After building, run python tests/frontier-corridor.py.

Four browser profiles negotiate a relief column. Replay its final ten
seconds before transfer with one different decision at the middle nest.
"""
from contextlib import closing
from pathlib import Path
from shutil import which, copyfile
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, order, control, qualify


def play(browser, tmp):
    profiles = [browser.new_context(viewport={'width': 1280, 'height': 800}) for _ in range(4)]
    errors = []

    def tick(t):
        file = tmp / 'next'
        file.write_text(str(1_000_000 + t))
        file.replace(tmp / 'clock')

    def wave(page, site):
        control(page, f'site:{site}').click()
        return order(page, 'claim')

    def conclusion(pages, divert):
        a, b, c, d = pages
        tick(97)
        if divert:
            expect(b.locator('.f-grid')).to_contain_text('No undo')
            order(b, 'corridor:divert:1')
        tick(103)
        control(d, 'site:8').click()
        control(d, 'source').click()
        wave(d, 7)
        wave(d, 7)
        tick(105)
        wave(c, 11)
        tick(114)
        state = order(a, 'policy:harvest')
        rose, honey = [next(n for n in state['nodes'] if n['id']==site)['owner'] for site in (3, 7)]
        assert rose == (relay if divert else rival)
        assert honey == (rival if divert else recipient)
        done = order(c, 'policy:harvest')
        assert 'pledge' not in done['me'] and 'corridor' not in done['me']
        assert bool(done['deals']) != divert
        if divert:
            expect(a.locator('.f-grid')).to_contain_text('diverted aid meant for')
        else:
            assert any('Donor received 3 stock and relay received 2' in line for line in done['me']['chronicle'])
        print('Diverted' if divert else 'Forwarded', 'Rose gate', rose, 'Honeydew stand', honey, flush=True)
        for p in pages:
            p.close()

    tick(0)
    with server(tmp) as port:
        pages = [frontier(p, port, errors) for p in profiles]
        a, b, c, d = pages
        donor, relay, recipient, rival = [qualify(p, site)['id'] for p, site in zip(pages, (2, 3, 7, 4))]
        for person, page in [(donor, a), (recipient, c)]:
            order(b, f'offer:{person}')
            order(page, f'accept:{relay}')
        tick(15)
        wave(d, 8)
        tick(90)
        control(b, 'site:2').click()
        order(b, 'supply')
        control(b, 'site:7').click()
        for p, act in [(b,'offer:2-3-7'), (c,'pledge:1'), (a,'send:1')]:
            expect(p.locator('.f-grid')).to_contain_text('donor spends 5 guards and 5 stock')
            expect(p.locator('.f-grid')).to_contain_text('recipient reserves 5 stock')
            command = order(p, 'corridor:'+act)
        assert command['me']['corridor']['eta'] == 113
        tick(91)
        wave(d, 3)
        outsider = wave(d, 3)
        assert 'corridor' not in outsider['me']
        with closing(connect(tmp/'region.db')) as db, closing(connect(tmp/'decision.db')) as save:
            db.backup(save)
        conclusion(pages, False)

    # Use the same profiles and restore the same authenticated checkpoint.
    copyfile(tmp/'decision.db', tmp/'region.db')
    tick(97)
    with server(tmp, port):
        conclusion([frontier(p, port, errors) for p in profiles], True)
    assert not errors, errors
    for p in profiles:
        p.close()


if __name__ == '__main__':
    with sync_playwright() as pw, TemporaryDirectory() as d:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(d))
        browser.close()
