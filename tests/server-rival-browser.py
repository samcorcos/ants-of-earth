"""After npm run build, run python tests/server-rival-browser.py.

One fresh profile per timeline. Control only the server clock.
"""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, qualify, order, control


def timeline(browser, folder, sweep):
    def tick(seconds):
        clock = folder / 'next'
        clock.write_text(str(1000000 + seconds))
        clock.replace(folder / 'clock')

    tick(0)
    errors = []
    profile = browser.new_context(viewport={'width': 1300, 'height': 800})
    with server(folder) as port:
        page = frontier(profile, port, errors)
        me = qualify(page, 58, 4)
        tick(822)
        expect(control(page, 'sweep:58')).to_be_visible()
        expect(page.locator('.f-notice')).to_contain_text('a scout is checking for support')
        if sweep:
            state = order(page, 'sweep:58')
            assert any('turned away a scout from Rain' in line for line in state['log'])
        tick(870)
        reason = 'lost its scout' if sweep else 'found no support'
        expect(page.locator('.f-notice')).to_contain_text(reason)
        tick(882)
        with page.expect_response(lambda r: r.url.endswith('/api/state') and r.json().get('tick') == 882) as res:
            pass
        state = res.value.json()
        gully = next(n for n in state['nodes'] if n['id'] == 58)
        assert (gully['owner'] == me['id']) == sweep
        print('sweep', sweep, 'Vancouver Gully owner', gully['owner'], flush=True)
        assert not errors, errors
        profile.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for response in [True, False]:
            with TemporaryDirectory() as directory:
                timeline(browser, Path(directory), response)
        browser.close()
