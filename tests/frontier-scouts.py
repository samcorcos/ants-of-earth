"""After npm run build, run python tests/frontier-scouts.py.

Three independent browser profiles. Only the shared wall clock is injected.
Compare leaving Mill pond alone, intervening and clearing the scout.
"""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import server, frontier, qualify, order, control


def scenario(browser, tmp, response):
    def tick(seconds):
        clock = tmp / 'next'
        clock.write_text(str(1000000+seconds))
        clock.replace(tmp / 'clock')

    tick(0)
    errors = []
    profiles = [browser.new_context(viewport={'width': 1300, 'height': 800}) for _ in range(3)]
    with server(tmp) as port:
        a, b, c = [frontier(p, port, errors) for p in profiles]
        observer = qualify(a, 3)
        farmer = qualify(b, 4)
        order(b, 'policy:harvest')
        rival = qualify(c, 13, 1)
        tick(45)
        control(a, 'site:4').click()
        if response != 'alone':
            sent = order(a, 'watch')
            assert any(r['type'] == 'watch' and r['arrival'] == 56 for r in sent['routes'])
        tick(60)
        control(c, 'cross:4').click()
        for _ in range(2):
            control(c, 'site:4').click()
            state = order(c, 'claim')
        assert sum(r['to'] == 4 and r['arrival'] == 143 for r in state['routes']) == 2
        tick(72)
        if response != 'alone':
            expect(a.locator('.f-grid')).to_contain_text('claim from Bluff to Mill pond')
            expect(control(b, 'sweep:4')).to_be_visible()
            if response == 'sweep':
                order(b, 'sweep:4')
                expect(a.locator('.f-grid')).not_to_contain_text('claim from Bluff to Mill pond')
            else:
                order(a, 'offer:'+str(farmer['id']))
                order(b, 'accept:'+str(observer['id']))
        tick(120)
        control(b, 'site:8').click()
        order(b, 'claim')
        tick(125)
        if response == 'aid':
            control(a, 'site:4').click()
            state = order(a, 'supply')
            assert any(r['type'] == 'supply' and r['arrival'] == 136 for r in state['routes'])
        tick(143)
        view = order(a, 'policy:harvest')
        pond = next(n for n in view['nodes'] if n['id'] == 4)
        assert pond['owner'] == (farmer if response == 'aid' else rival)['id']
        assert pond['guard'] == 2
        if response == 'aid':
            expect(b.locator('.f-grid')).to_contain_text('reinforced Grove 2 at Mill pond')
        for profile in profiles:
            profile.close()
        assert not errors, errors
        print(response, 'Mill pond held by', pond['owner'], 'with', pond['guard'], 'guards', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for response in ('aid', 'sweep', 'alone'):
            with TemporaryDirectory() as folder:
                scenario(browser, Path(folder), response)
        browser.close()
