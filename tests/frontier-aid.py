"""Three local profiles. An absent founder returns to a pact after capture."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, order, qualify, server, frontier


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1366, 'height': 768}) for _ in range(3)]
    for profile in profiles:
        profile.set_default_navigation_timeout(90000)
        profile.set_default_timeout(90000)
    expect.set_options(timeout=60000)

    def tick(t):
        clock = tmp/'next'
        clock.write_text(str(1_000_000+t))
        clock.replace(tmp/'clock')

    def wait(page, t):
        with page.expect_response(lambda r: r.url.endswith('/api/state') and
                                  r.ok and r.json().get('tick') == t) as response:
            tick(t)
        return response.value.json()

    def shot(page, name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    def wave(site, keyboard=False):
        target = control(c, 'site:'+str(site))
        expect(target).to_be_visible()
        if keyboard:
            target.press('Enter')
        else:
            target.click()
        order(c, 'claim')

    tick(0)
    with server(tmp) as port:
        a, b, c = [frontier(profile, port, errors) for profile in profiles]
        first = qualify(a, 4)
        second = qualify(b, 7)
        qualify(c, 3)
        order(a, 'offer:'+str(second['id']))
        order(b, 'accept:'+str(first['id']))
        a.close()
        wait(c, 45)
        wave(4)
        wave(4)
        wait(c, 90)
        wave(4)
        wait(c, 150)
        b.close()
        c.close()

    with server(tmp, port):
        a, b, c = [frontier(profile, port, errors) for profile in profiles]
        expect(a.locator('.f-grid')).to_contain_text('Your brood survived.')
        expect(a.locator('.f-grid')).to_contain_text('No aid is promised')
        expect(control(a, 'landing:6:0')).to_be_visible()
        shot(a, 'return')
        control(a, 'landing:8:0').click()
        expect(a.locator('.f-grid')).to_contain_text('Honeydew stand is 11s away')
        result = order(a, 'found')
        assert result['me']['stock'] == 26
        expect(control(b, 'rescue:7:8')).to_be_visible()
        shot(b, 'decision')
        control(b, 'rescue:7:8').click()
        expect(b.locator('.f-grid')).to_contain_text('7 stay here')
        paid = order(b, 'supply')
        assert paid['me']['stock'] == 48
        assert next(n for n in paid['nodes'] if n['id'] == 7)['guard'] == 7
        b.close()
        wait(c, 174)
        wave(8)
        # The first claim clears selection. Re-select the same public
        # site via keyboard, then confirm the next spend with the mouse.
        wave(8, keyboard=True)
        c.close()
        defended = wait(a, 190)
        home = next(n for n in defended['nodes'] if n['id'] == 8)
        assert home['owner'] == first['id'] and home['guard'] == 2
        later = wait(a, 600)
        assert next(n for n in later['nodes'] if n['id'] == 8)['owner'] == first['id']
        assert later['me']['stock'] == 29
        shot(a, 'held')
        print('East bank held at 600 with 29 stock', flush=True)
        for profile in profiles:
            profile.close()
    assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    options = parser.parse_args()
    if options.screenshots:
        options.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
        play(browser, Path(folder), options.screenshots)
        browser.close()
