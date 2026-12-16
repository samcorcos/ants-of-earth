"""Click through an earned flood, teach the bend, then reload in the middle of a second trip."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from frontier import control, frontier, qualify, server


def play(browser, tmp, shots):
    errors = []
    profile = browser.new_context(viewport={'width': 1366, 'height': 768})
    profile.set_default_timeout(60000)
    profile.set_default_navigation_timeout(90000)

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def read(page, t):
        tick(t)
        for _ in range(4):
            with page.expect_response('**/api/state') as response:
                pass
            state = response.value.json()
            if state['tick'] == t:
                return state
        raise AssertionError('No update at '+str(t))

    def capture(page, tag):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=shots/('sunrise-'+tag+'.png'))

    def worker(state):
        return next(f for f in state['grounds'] if f['id'] == 27)['workers'][1]

    def send(page, click):
        with page.expect_response('**/api/order') as response:
            click()
        assert response.value.ok, response.value.json()
        return worker(response.value.json())

    tick(0)
    with server(tmp) as port:
        page = frontier(profile, port, errors)
        qualify(page, 28, 2)
        control(page, 'atlas').click()
        page.locator('.f-world [data-front="region:1"]').click()
        expect(page.locator('.f-map [data-water="natoma"]')).to_be_visible()
        control(page, 'site:15').click()
        expect(page.locator('svg[aria-label^="Cove above"]')).to_be_visible()
        capture(page, 'natoma')
        control(page, 'atlas').click()
        page.locator('.f-world [data-front="region:2"]').click()
        expect(page.locator('.f-map [data-water="sunrise"]')).to_be_visible()
        control(page, 'site:28').click()
        read(page, 51)
        overview = page.locator('svg[aria-label^="Ford above"]')
        expect(overview).to_be_visible()
        overview.scroll_into_view_if_needed()
        capture(page, 'region')
        control(page, 'ground:28').first.click()
        guide = page.locator('[data-river]')
        expect(guide).to_contain_text('Straight loses the load')
        expect(guide).to_contain_text('Ledge 13s')
        expect(page.locator('.ff-goal')).to_contain_text('Walk to the gold ledge')
        canvas = page.locator('#frontier canvas')
        canvas.scroll_into_view_if_needed()
        capture(page, 'rising')
        direct = send(page, page.locator('[data-food="2"]').click)
        assert direct['leg']['end'] == 55
        returning = worker(read(page, 55))
        assert returning['load'] == 3 and returning['leg']['end'] == 60
        assert returning['leg']['blocked']
        expect(page.locator('.ff-goal')).to_contain_text('home empty')
        lost = worker(read(page, 61))
        assert lost['earned'] == 0 and not lost['away']
        expect(page.locator('.sf-report')).to_contain_text('Sunrise flood took the load')
        expect(page.locator('.ff-goal')).to_contain_text('The seed is gone')
        capture(page, 'loss')
        read(page, 90)
        page.set_viewport_size({'width': 1024, 'height': 768})
        canvas.scroll_into_view_if_needed()
        bounds = canvas.bounding_box()
        capture(page, 'ledge')
        leg = send(page, lambda: page.mouse.click(bounds['x']+712*bounds['width']/900,
                                                   bounds['y']+107*bounds['height']/410))['leg']
        assert leg['to'] == {'x': 712, 'y': 107} and leg['end'] == 93
        read(page, 94)
        button = guide.locator('button')
        expect(button).to_have_text('Take east cache')
        assert send(page, button.click)['leg']['end'] == 97
        result = worker(read(page, 104))
        assert result['earned'] == 1 and result['route'][0] == leg['to']
        assert send(page, page.locator('[data-teach]').click)['auto']
        capture(page, 'taught')
        outbound = worker(read(page, 136))
        assert outbound['leg']['to'] == leg['to']
        page.close()

    with server(tmp, port):
        page = frontier(profile, port, errors)
        control(page, 'ground:28').first.click()
        loaded = worker(read(page, 141))
        assert loaded['leg']['to'] == leg['to'] and loaded['load'] == 3
        capture(page, 'replay')
        delivered = worker(read(page, 148))
        assert delivered['earned'] == 2 and delivered['runs'] == 1
        page.close()
    profile.close()
    assert not errors, errors
    print('Ford lost a seed at 60, turned at Sunrise and delivered at 104. A taught return survived a server restart and paid again at 148.')


if __name__ == '__main__':
    expect.set_options(timeout=60000)
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        client = pw.chromium.launch(executable_path=which('chromium'))
        play(client, Path(directory), args.screenshots)
        client.close()
