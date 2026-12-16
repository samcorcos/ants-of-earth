"""After npm run build, run python3 tests/frontier-generation.py [--screenshots DIR].
The two Chromium sessions only issue clicks. Fork SQLite backups at a common
choice and after a mixed mating. Hold the server clock for simultaneous starts.
"""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import which
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, qualify, server, order


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1280, 'height': 720}) for _ in range(2)]

    def tick(t):
        (tmp/'next').write_text(str(1_000_000 + t))
        (tmp/'next').replace(tmp/'clock')

    def backup(old, new):
        with closing(connect(tmp/old)) as db, closing(connect(tmp/new)) as save:
            db.backup(save)

    def shot(page, name):
        if shots:
            page.screenshot(path=shots / (name+'.png'))

    def field(page, site):
        control(page, f'ground:{site}').click()
        expect(page.locator('.sf-tide')).to_be_visible()

    def steer(page, selector):
        with page.expect_response('**/api/order') as response:
            if isinstance(selector, tuple):
                box = page.locator('#frontier canvas').bounding_box()
                page.mouse.click(box['x']+box['width']*selector[0]/900, box['y']+box['height']*selector[1]/410)
            else:
                page.locator(selector).click()
        assert response.value.ok, response.value.json()
        data = response.value.request.post_data_json
        if data['type']=='rear':
            assert set(data)=={'type','to','source','key'}
        return response.value.json()

    def open_fields():
        a, b = [frontier(p, port, errors) for p in profiles]
        field(a, 53)
        field(b, 50)
        return a, b

    tick(0)
    with server(tmp, seed=46) as port:
        a, b = [frontier(p, port, errors) for p in profiles]
        qualify(a, 53, 4)
        qualify(b, 50, 4)
        field(a, 53)
        expect(a.locator('.sf-family')).to_be_hidden()
        steer(a,'[data-food="2"]')
        tick(10)
        steer(a,'[data-teach]')
        tick(120)
        roads=control(a,'practice:roads')
        roads.hover()
        a.mouse.down()
        expect(roads).to_be_focused()
        held=roads.element_handle()
        a.wait_for_event('response', predicate=lambda r: r.url.endswith('/api/state') and r.ok)
        a.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))')
        assert held.evaluate('el => el.isConnected && document.activeElement === el')
        with a.expect_response('**/api/order') as choice:
            a.mouse.up()
        assert choice.value.ok and choice.value.json()['me']['job']['job']=='roads'
        expect(a.locator('.sf-family')).to_contain_text('Raise a daughter')
        backup('region.db','opening.db')
        a.close()
        b.close()
    for mate in ['shade','sun']:
        tick(120)
        backup('opening.db','region.db')
        with server(tmp,port,46):
            a,b = open_fields()
            expect(b.locator('.sf-family')).to_be_hidden()
            a.locator('.sf-family summary').click()
            expect(a.locator('.sf-stake')).to_contain_text('8 stock and 2 guards')
            expect(a.locator('[data-mate="shade"]')).to_be_in_viewport(ratio=1)
            shot(a, 'choice')
            result = steer(a,f'[data-mate="{mate}"]')
            first = next(n for n in result['nodes'] if n['id']==53)['family']['brood']
            assert first['born']==180
            expect(a.locator('.sf-family summary')).to_contain_text('60s to generation 1')
            shot(a,'rearing-'+mate)
            a.close()
            b.close()
        tick(180)
        with server(tmp,port,46):
            a,b = open_fields()
            expect(a.locator('.sf-family summary')).to_contain_text('Generation 1')
            a.locator('.sf-family summary').click()
            steer(a,'[data-mate="mixed"]')
            tick(195)
            steer(b,(240,60))
            tick(200)
            steer(b,'[data-food="0"]')
            tick(240)
            expect(a.locator('.sf-family summary')).to_contain_text('Generation 2')
            expect(a.locator('.sf-line')).to_contain_text('G1 '+mate.title()+' → G2 Mixed')
            shot(a,'family-'+mate)
            backup('region.db','race.db')
            a.close()
            b.close()
        for start in [270,300]:
            tick(start)
            backup('race.db','region.db')
            with server(tmp,port,46):
                a,b = open_fields()
                predicted = '8s wet · 11s dry' if mate=='shade' else '11s wet · 8s dry'
                expect(a.locator('.sf-family summary')).to_contain_text(predicted)
                expect(b.locator('.sf-family')).to_be_hidden()
                out = steer(a,'[data-food="0"]')['shore']['workers'][1]
                assert out['cohort']['generation']==2
                assert 'cohort' not in steer(b,'[data-teach]')['shore']['workers'][1]
                fit = (start==270)==(mate=='shade')
                assert out['leg']['end']-start==(8 if fit else 11)
                tick(start+13)
                expect(a.locator('.sf-report')).to_contain_text('Carrying' if fit else 'Another worker')
                tick(start+28)
                value = (6 if start==270 else 2) if fit else 0
                expect(a.locator('.sf-record')).to_contain_text(str(out['earned']+value)+' stock')
                shot(a,f'{mate}-{start}')
                print(mate,start,'delivered',value,flush=True)
                a.close()
                b.close()
    assert not errors, errors
    for p in profiles:
        p.close()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots',type=Path)
    opts = parser.parse_args()
    if opts.screenshots:
        opts.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser,Path(directory),opts.screenshots)
        browser.close()
