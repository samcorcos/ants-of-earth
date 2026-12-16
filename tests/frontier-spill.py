"""Two profiles race for dropped relief. Replay an earned return with or without pursuit."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import copyfile, which
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, qualify, server


def play(browser, tmp, shots):
    profiles = [browser.new_context(viewport={'width': 1280, 'height': 820}) for _ in range(2)]
    errors = []
    for profile in profiles:
        profile.set_default_timeout(60000)
        profile.set_default_navigation_timeout(90000)

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def enter(i):
        return frontier(profiles[i], port, errors)

    def see(page, t):
        tick(t)
        for _ in range(3):
            with page.expect_response('**/api/state') as response:
                pass
            state = response.value.json()
            if state['tick'] == t:
                return state['grounds'][0]
        raise AssertionError('Did not see clock advance')

    def walk(page, target):
        with page.expect_response('**/api/order') as event:
            if isinstance(target, tuple):
                canvas = page.locator('#frontier canvas')
                canvas.scroll_into_view_if_needed()
                box = canvas.bounding_box()
                page.mouse.click(box['x'] + box['width']*target[0]/900, box['y'] + box['height']*target[1]/410)
            else:
                page.locator(target).click()
        assert event.value.ok, event.value.json()
        return event.value.json()['grounds'][0]

    def capture(page, name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    def ground(page, site):
        control(page, f'ground:{site}').first.click()
        expect(page.locator('.sf-tide')).to_contain_text('other nest')

    tick(0)
    with server(tmp) as port:
        rival, owner = enter(0), enter(1)
        qualify(rival, 4)
        qualify(owner, 3)
        control(owner, 'field:3').first.click()
        control(owner, 'switchTrip').click()
        tick(65)
        control(rival, 'site:3').click()
        order(rival, 'watch')
        see(owner, 71)
        order(owner, 'scout:4')
        see(owner, 76)
        expect(owner.locator('.ff-live')).to_contain_text('can leave 3 stock')
        order(owner, 'scout:5')
        see(owner, 83)
        expect(owner.locator('.ff-live')).to_contain_text('A ration fell')
        expect(control(owner, 'ground:3')).to_contain_text('Race for 3 stock')
        sight = see(rival, 83)
        assert sight['crops'][1]['until'] == 119
        expect(control(rival, 'ground:4')).to_contain_text('Race for 3 stock')
        ground(rival, 4)
        expect(rival.locator('.sf-spill')).to_contain_text('left seed site')
        capture(rival, 'dropped')
        # A straight crossing hits roots. Go above both stumps, then turn south.
        first = walk(rival, (188, 56))['workers'][1]
        assert first['leg']['end'] == 97
        tick(97)
        walk(rival, (188, 205))
        picked = see(rival, 101)
        assert picked['workers'][1]['ration'] and picked['crops'][1]['name'] == 'Seed'
        expect(rival.locator('.sf-report')).to_contain_text('Carrying spilled ration')
        capture(rival, 'carrying')
        see(owner, 101)
        expect(control(owner, 'ground:3')).to_have_text('Forage as a worker · Rival moving')
        rival.close()
        owner.close()

    # Resume mid-carry. The food is safe in the worker's jaws past expiry.
    tick(125)
    with server(tmp, port):
        rival, owner = enter(0), enter(1)
        ground(rival, 4)
        expect(rival.locator('.sf-record')).to_contain_text('3 stock brought home')
        control(rival, 'fieldBack').click()
        tick(151)
        control(rival, 'site:3').click()
        order(rival, 'watch')
        control(rival, 'site:4').click()
        ground(rival, 4)
        control(owner, 'field:3').first.click()
        see(owner, 157)
        order(owner, 'scout:4')
        tick(159)
        assert walk(rival, '[data-teach]')['workers'][1]['auto']
        tick(161)
        order(owner, 'scout:5')
        see(owner, 169)
        expect(owner.locator('.ff-live')).to_contain_text('A ration fell')
        owner.close()
        rival.close()

    copyfile(tmp/'region.db', tmp/'cut.db')
    for recover in [False, True]:
        copyfile(tmp/'cut.db', tmp/'region.db')
        tick(169)
        with server(tmp, port):
            rival, owner = enter(0), enter(1)
            ground(owner, 3)
            ground(rival, 4)
            expect(owner.locator('[data-food="1"]')).to_have_text('Ration +3')
            capture(owner, 'counter')
            if recover:
                tick(170)
                walk(owner, '[data-food="1"]')
                assert see(owner, 174)['workers'][0]['ration']
                expect(owner.locator('[data-food="1"]')).to_have_text('Seed')
            race = see(rival, 177)
            assert bool(race['workers'][1].get('ration')) == (not recover)
            expect(rival.locator('.sf-report')).to_contain_text('Another worker' if recover else 'Carrying spilled ration')
            capture(rival, 'denied' if recover else 'repeat')
            assert see(rival, 201)['workers'][1]['earned'] == (3 if recover else 6)
            if recover:
                assert see(owner, 201)['workers'][0]['earned'] == 3
            owner.close()
            rival.close()
    assert not errors, errors
    for profile in profiles:
        profile.close()
    print('One ration per loaded cut. Taught trail took the second ration unless the owner arrived three seconds earlier.')


if __name__ == '__main__':
    expect.set_options(timeout=30000)
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, Path(directory), args.screenshots)
        browser.close()
