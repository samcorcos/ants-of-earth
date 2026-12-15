"""After building, python tests/frontier-shore.py [--screenshots PATH].
Fork the same ripe-fruit run with three authenticated Chromium profiles.
"""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import copyfile, which
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, qualify, server, order


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1350, 'height': 850}) for _ in range(3)]

    def tick(t):
        file = tmp / 'next'
        file.write_text(str(1_000_000 + t))
        file.replace(tmp / 'clock')

    def open_pages(port):
        return [frontier(p, port, errors) for p in profiles]

    def steer(fn):
        with a.expect_response('**/api/order') as action:
            fn()
        assert action.value.ok, action.value.json()
        return action.value.json()['shore']['workers'][0]

    def capture(page, name):
        if shots:
            page.screenshot(path=shots / (name+'.png'))

    tick(0)
    with server(tmp) as port:
        a, b, c = open_pages(port)
        supplier = qualify(a, 50, 4)
        keeper = qualify(b, 23, 1)
        invader = qualify(c, 22, 1)
        order(a, 'offer:'+str(keeper['id']))
        order(b, 'accept:'+str(supplier['id']))
        control(a, 'ground:50').click()
        edge = a.locator('#frontier canvas')
        expect(a.locator('.sf-tide')).to_contain_text('Bloom')
        assert steer(a.locator('[data-pack]').click)['pack']
        box = edge.bounding_box()
        steer(lambda: a.mouse.click(box['x']+box['width']*240/900, box['y']+box['height']*60/410))
        tick(5)
        steer(a.locator('[data-food="0"]').click)
        tick(24)
        expect(a.locator('.sf-pack')).to_contain_text('Fresh for 226s')
        capture(a, 'shore')
        with closing(connect(tmp/'region.db')) as db, closing(connect(tmp/'berry.db')) as save:
            db.backup(save)
        for page in (a, b, c):
            page.close()

    for ship in [False, True]:
        copyfile(tmp/'berry.db', tmp/'region.db')
        tick(24)
        with server(tmp, port):
            a, b, c = open_pages(port)
            if not ship:
                control(a, 'ground:50').click()
                assert steer(a.locator('[data-pack]').click)['earned'] == 6
                control(a, 'fieldBack').click()
            control(a, 'cross:23').click()
            if ship:
                expect(a.locator('.f-grid')).to_contain_text('Send within 24s')
                capture(a, 'crossing')
            state = order(a, 'trade:berry' if ship else 'trade')
            voyage = next(r for r in state['routes'] if r['type'] == 'trade')
            assert voyage['arrival'] == 226
            assert ('berryUntil' in voyage) == ship
            for page in (a, b, c):
                page.close()
        tick(210)
        with server(tmp, port):
            b, c = [frontier(p, port, errors) for p in profiles[1:]]
            order(b, 'policy:harvest')
            tick(219)
            for _ in range(2):
                control(c, 'site:23').click()
                order(c, 'claim')
            tick(220)
            control(b, 'site:19').click()
            order(b, 'claim')
            tick(230)
            result = order(c, 'policy:harvest')
            site = next(n for n in result['nodes'] if n['id'] == 23)
            assert site['owner'] == (keeper if ship else invader)['id']
            assert site['guard'] == (1 if ship else 2)
            capture(b, 'held' if ship else 'lost')
            print('Packed' if ship else 'Ate locally', 'Ridge owner', site['owner'], 'guards', site['guard'], flush=True)
            b.close()
            c.close()
    assert not errors, errors
    for profile in profiles:
        profile.close()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    options = parser.parse_args()
    if options.screenshots:
        options.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(folder), options.screenshots)
        browser.close()
