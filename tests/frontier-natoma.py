"""Use three synthetic profiles and replay an earned checkpoint on the local server."""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import copyfile, which
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, qualify, server


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1366, 'height': 768}) for _ in range(3)]
    for profile in profiles:
        profile.set_default_timeout(60000)
        profile.set_default_navigation_timeout(90000)

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def read(page, t):
        tick(t)
        for _ in range(4):
            with page.expect_response('**/api/state') as handle:
                pass
            state = handle.value.json()
            if state['tick'] == t:
                return state
        raise AssertionError('No update at '+str(t))

    def capture(page, title):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=shots/(title+'.png'))

    def worker(response):
        assert response.ok, response.json()
        return response.json()['grounds'][0]['workers'][0]

    tick(0)
    with server(tmp) as port:
        cove, shale, granite = [frontier(p, port, errors) for p in profiles]
        owner = qualify(cove, 15, 1)
        qualify(shale, 14, 1)
        invader = qualify(granite, 19, 1)
        control(shale, 'site:15').click()
        tick(5)
        order(shale, 'raid')
        read(cove, 9)
        expect(cove.locator('.f-warning')).to_contain_text('RAID · 7s')
        expect(cove.locator('svg[aria-label^="Cove above"]')).to_be_visible()
        capture(cove, 'natoma-region')
        for page in [cove, shale, granite]:
            page.close()
        with closing(connect(tmp/'region.db')) as db, closing(connect(tmp/'start.db')) as save:
            db.backup(save)

    for width, around in [(1024, True), (1366, True), (1366, False)]:
        copyfile(tmp/'start.db', tmp/'region.db')
        tick(9)
        with server(tmp, port):
            cove = frontier(profiles[0], port, errors)
            granite = frontier(profiles[2], port, errors)
            cove.set_viewport_size({'width': width, 'height': 768})
            control(granite, 'site:15').click()
            control(cove, 'ground:15').first.click()
            canvas = cove.locator('#frontier canvas')
            expect(cove.locator('[data-tip]')).to_contain_text('20s across or 12s')
            canvas.scroll_into_view_if_needed()
            expect(cove.locator('[data-tip] button')).to_be_in_viewport()
            bounds = canvas.bounding_box()
            x, y = (190, 125) if around else (188, 205)
            capture(cove, 'natoma-'+str(width))
            with cove.expect_response('**/api/order') as move:
                cove.mouse.click(bounds['x']+x*bounds['width']/900, bounds['y']+y*bounds['height']/410)
            leg = worker(move.value)['leg']
            assert leg['to'] == {'x':x, 'y':y}
            assert leg['end'] == (12 if around else 15)
            if around:
                read(cove, 12)
                button = cove.locator('[data-tip] button')
                expect(button).to_have_text('Take west seed')
                with cove.expect_response('**/api/order') as seed:
                    button.click()
                assert worker(seed.value)['leg']['end'] == 14
            read(granite, 15)
            order(granite, 'claim')
            state = read(cove, 19)
            ant = state['grounds'][0]['workers'][0]
            assert ant['load'] == 2
            assert ant['leg']['end'] == (21 if around else 29)
            capture(cove, 'natoma-return-'+('point' if around else 'mud'))
            state = read(granite, 27)
            winner = next(n['owner'] for n in state['nodes'] if n['id'] == 15)
            assert winner == (owner if around else invader)['id']
            cove.close()
            granite.close()
    for profile in profiles:
        profile.close()
    assert not errors, errors
    print('Natoma point held Cove at both widths. The direct crossing lost the gate.')


if __name__ == '__main__':
    expect.set_options(timeout=60000)
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(directory), args.screenshots)
        browser.close()
