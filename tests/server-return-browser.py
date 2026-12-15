"""Run python tests/server-return-browser.py after building.

A remote ally keeps a SQLite world moving while the first profile is away.
Replay a 72-hour return with ordinary and advance relief after a restart.
"""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, qualify, control, order


def play(browser, folder, mobilize):
    def tick(seconds):
        path = folder/'next'
        path.write_text(str(1000000 + seconds))
        path.replace(folder/'clock')

    def wait(page, seconds):
        with page.expect_response(lambda r: r.url.endswith('/api/state') and
                                  r.ok and r.json().get('tick') == seconds) as response:
            tick(seconds)
        return response.value.json()

    tick(0)
    errors = []
    profiles = [browser.new_context(viewport={'width': 1300, 'height': 800}) for _ in range(2)]
    # In this world the new site faces a claim within the next minute.
    with server(folder, seed=45) as port:
        a, b = [frontier(context, port, errors) for context in profiles]
        first = qualify(a, 4)
        second = qualify(b, 3)
        order(a, f"offer:{second['id']}")
        order(b, f"accept:{first['id']}")
        tick(15)
        control(b, 'site:4').click()
        order(b, 'supply')
        tick(120)
        called = order(a, 'duty:start:4')
        assert called['me']['duty']['until'] == 28920
        a.close()
        for day in [1, 2]:
            partner = wait(b, 120+day*86400)
            assert 'Nurses called' not in str(partner)
        b.close()

    tick(120 + 3*86400)
    with server(folder, port, seed=45):
        a = frontier(profiles[0], port, errors)
        expect(a.locator('.f-grid')).to_contain_text('Your brood survived.', timeout=15000)
        a.get_by_role('button', name='Review the loss').click()
        report = a.locator('.f-book')
        for detail in ['Day 4', 'Grove 2 reinforced your colony at Mill pond',
                       'Grove 2 · Pact expired', 'Nurses called 4 reserve guards', 'Cinder took Mill pond']:
            expect(report).to_contain_text(detail)
        control(a, 'history').click()
        now = 300+3*86400
        state = wait(a, now)
        assert state['me']['home'] == first['home'] and state['me']['qualified']
        n = state['me']['landing']
        assert n['id'] == 152
        control(a, f"landing:{n['id']}:{n['region']}").click()
        result = order(a, 'rally' if mobilize else 'found')
        assert result['me']['stock'] == (60 if mobilize else 72)
        later = wait(a, now+60)
        home = next(site for site in later['nodes'] if site['id'] == 152)
        assert (home['owner'] == first['id']) == mobilize
        print('Hour 72 ·', home['name'], 'advance relief', mobilize, 'owner after 60s', home['owner'], flush=True)
        for context in profiles:
            context.close()
        assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for mobilize in [False, True]:
            with TemporaryDirectory() as directory:
                play(browser, Path(directory), mobilize)
        browser.close()
