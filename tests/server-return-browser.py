"""Run python tests/server-return-browser.py after building.

A remote ally keeps a SQLite world moving while the first profile is away.
Replay a 72-hour return with ordinary and advance relief after a restart.
"""
from pathlib import Path
from shutil import copytree, which
from tempfile import TemporaryDirectory
from time import monotonic

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, qualify, control, order


def play(browser, folder):
    def tick(seconds):
        path = folder/'next'
        path.write_text(str(1000000 + seconds))
        path.replace(folder/'clock')

    def wait(page, seconds, *, day=None):
        # A live poll may extend its deadline only while replay advances.
        # Cover that full 180s budget solely on explicit day jumps.
        start = monotonic()
        with page.expect_response(lambda r: r.url.endswith('/api/state') and
                                  r.ok and r.json().get('tick') == seconds,
                                  timeout=185_000 if day else 30_000) as response:
            tick(seconds)
        if day:
            print(f'Day {day} · 24h poll took {monotonic()-start:.2f} wall seconds', flush=True)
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
            partner = wait(b, 120+day*86400, day=day)
            assert 'Nurses called' not in str(partner)
        b.close()

    tick(120 + 3*86400)
    with server(folder, port, seed=45):
        a = frontier(profiles[0], port, errors, invite=True)
        start = monotonic()
        with a.expect_response(lambda r: r.url.endswith('/api/join'), timeout=185_000) as response:
            control(a, 'manual').click()
        result = response.value
        assert result.ok and result.json()['tick'] == 120 + 3*86400
        expect(a.locator('#f-connection')).to_have_text('Connected')
        print(f'Day 3 · 24h restart took {monotonic()-start:.2f} wall seconds', flush=True)
        expect(a.locator('.f-grid')).to_contain_text('Your brood survived.', timeout=15000)
        a.get_by_role('button', name='Review the loss').click()
        report = a.locator('.f-book')
        for detail in ['Day 4', 'Grove 2 reinforced your colony at Mill pond',
                       'Grove 2 · Pact expired', 'Day 1 · 01:06:42',
                       'Rallied for 12 stock. 0 teams left.',
                       'Nurses called 48 reserve guards for 132 stock',
                       'Sable took Mill pond, your last nest.']:
            expect(report).to_contain_text(detail)
        control(a, 'history').click()
        now = 300+3*86400
        state = wait(a, now)
        assert state['me']['home'] == first['home'] and state['me']['qualified']
        # After the pact expires the two synthetic clients compete for
        # Cape Clearing. Grove 2 takes the last opening, forcing Lake to
        # release a different site for Grove 1 under the ordinary rules.
        b = frontier(profiles[1], port, errors)
        control(b, 'landing:123:10').click()
        rebuilt = order(b, 'found')
        assert rebuilt['me']['id'] == second['id']
        a.close()
        b.close()

    # Clone only a stopped, complete private save, including the WAL if
    # present. Each branch has its own server and two independent sessions.
    original = folder
    cookies = [context.cookies() for context in profiles]
    for context in profiles:
        context.close()
    for mobilize in [False, True]:
        with TemporaryDirectory() as branch:
            folder = copytree(original, Path(branch)/'region')
            with server(folder, port, seed=45):
                contexts = [browser.new_context(viewport={'width': 1300, 'height': 800})
                            for _ in cookies]
                for context, jar in zip(contexts, cookies):
                    context.add_cookies(jar)
                a, b = [frontier(context, port, errors) for context in contexts]
                control(a, 'landing:126:10').click()
                result = order(a, 'rally' if mobilize else 'found')
                assert result['me']['id'] == first['id']
                assert result['me']['stock'] == (60 if mobilize else 72)

                def claim(page):
                    control(page, 'site:127').click()
                    return order(page, 'claim')

                # Same policies. Grove 1 sends two waves at the earliest
                # opportunity. Grove 2 sends one after the first harvest.
                if mobilize:
                    claim(a)
                    claim(a)
                wait(b, now+15)
                claim(b)
                if not mobilize:
                    wait(a, now+15)
                    claim(a)
                    wait(a, now+45)
                    claim(a)
                later = wait(a, now+60)
                sites = {n['id']: n for n in later['nodes']}
                assert sites[126]['owner'] == first['id']
                assert sites[123]['owner'] == second['id']
                winner = second if mobilize else first
                assert sites[127]['owner'] == winner['id']
                expect(control(a, 'site:127')).to_contain_text(second['name'] if mobilize else 'Yours')
                expect(control(b, 'site:127')).to_contain_text('Yours' if mobilize else first['name'], timeout=12000)
                print('Hour 72 · Cape Clearing · advance relief', mobilize,
                      'owner after 60s', winner['name'], flush=True)
                for context in contexts:
                    context.close()
                assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        with TemporaryDirectory() as directory:
            play(browser, Path(directory))
        browser.close()
