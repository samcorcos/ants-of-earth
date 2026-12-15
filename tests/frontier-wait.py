"""Teach a fig trail, then fork the same two authenticated clients at second 27.
Run python3 tests/frontier-wait.py after building. Only server time is stepped.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import copyfile, which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, qualify, server, order


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1360, 'height': 820}) for _ in range(2)]

    def tick(t):
        clock = tmp/'next'
        clock.write_text(str(1_000_000+t))
        clock.replace(tmp/'clock')

    def click(page, selector):
        with page.expect_response('**/api/order') as response:
            page.locator(selector).click()
        result = response.value
        assert result.ok, result.json()
        expect(page.locator('#f-connection')).to_have_text('Connected')
        return result.json()

    def capture(page, name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    tick(0)
    with server(tmp) as port:
        a, b = [frontier(ctx, port, errors) for ctx in profiles]
        west = qualify(a, 5)
        east = qualify(b, 6)
        order(a, 'policy:harvest')
        control(a, 'ground:5').click()
        click(a, '[data-food="0"]')
        tick(15)
        control(a, 'fieldBack').click()
        order(a, 'policy:guard')
        control(a, 'ground:5').click()
        tick(19)
        click(a, '[data-teach]')
        click(a, '[data-wait]')
        tick(27)
        expect(a.locator('.sf-report')).to_contain_text('Dry creek first in line')
        capture(a, 'wait')
        a.close()
        b.close()
    copyfile(tmp/'region.db', tmp/'start.db')
    for branch in ['race', 'attack', 'guard', 'bait']:
        copyfile(tmp/'start.db', tmp/'region.db')
        tick(27)
        with server(tmp, port):
            a, b = [frontier(ctx, port, errors) for ctx in profiles]
            control(a, 'ground:5').click()
            expect(control(b, 'site:5')).to_contain_text('Waiting · 21s')
            control(b, 'site:5').click()
            expect(b.locator('.f-sighting-detail')).to_contain_text('first in line at the split fig')
            expect(b.locator('.f-grid')).to_contain_text('A raid may draw her away')
            capture(b, 'map')
            if branch == 'bait':
                # The waiting worker is visible. Whether she follows Guard
                # is unknown until we send the raid and watch her turn.
                click(a, '[data-duty]')
                tick(31)
                order(b, 'raid')
                expect(control(b, 'site:5')).to_contain_text('Gate · 8s')
                expect(b.locator('.f-sighting-detail')).to_contain_text('empty-handed')
                expect(b.locator('.f-grid')).not_to_contain_text('A raid may draw her away')
                capture(b, 'turned')
                control(b, 'ground:6').click()
                tick(40)
                click(b, '[data-food="0"]')
                tick(59)
                expect(b.locator('.sf-record')).to_contain_text('4 stock brought home')
                expect(a.locator('.sf-record')).to_contain_text('4 stock brought home')
                print('Raid pulled the guard from the fig', flush=True)
            elif branch == 'race':
                control(b, 'ground:6').click()
                expect(b.locator('.sf-report')).to_contain_text('Dry creek first in line')
                expect(b.locator('.f-notice')).not_to_contain_text('Choose your frontier landing')
                capture(b, 'rival')
                tick(40)
                click(b, '[data-food="0"]')
                tick(48)
                expect(b.locator('.sf-report')).to_contain_text('Another worker')
                tick(59)
                expect(a.locator('.sf-record')).to_contain_text('8 stock brought home')
                expect(b.locator('.sf-record')).to_contain_text('0 stock brought home')
                print('Early arrival wins both figs', flush=True)
            else:
                if branch == 'guard':
                    click(a, '[data-duty]')
                tick(45)
                for _ in range(2):
                    control(b, 'site:5').click()
                    order(b, 'claim')
                if branch == 'guard':
                    expect(a.locator('.sf-report')).to_contain_text('Retracing')
                    capture(a, 'recall')
                tick(56)
                state = order(b, 'policy:harvest')
                site = next(n for n in state['nodes'] if n['id'] == 5)
                assert site['owner'] == (west if branch == 'guard' else east)['id']
                assert site['guard'] == int(branch == 'attack')
                capture(b, branch)
                print(branch, site['owner'], site['guard'], flush=True)
            a.close()
            b.close()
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
