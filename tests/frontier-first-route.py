"""Run after building. Two local players, only the server clock is stepped."""
import gzip
import json
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright
from frontier import ROOT, control, qualify, server, order


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width': 1360, 'height': 820}) for _ in range(2)]

    expect.set_options(timeout=30000)
    for profile in profiles:
        profile.set_default_navigation_timeout(90000)
        profile.set_default_timeout(90000)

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

    def enter(ctx, yard):
        page = ctx.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script("localStorage.setItem('ants-of-earth.1', " + json.dumps(yard) + ")")
        page.goto(f'http://127.0.0.1:{port}/')
        page.locator('#brand').click()
        page.locator('#panel [data-act="frontier"]').click()
        order(page, 'manual')
        return page

    original = gzip.decompress((ROOT/'tests/fixtures/saves/summer-v6.json.gz').read_bytes()).decode()
    repeated = check_output(['node', 'tests/first-route-save.js'], cwd=ROOT, text=True)
    tick(0)
    with server(tmp) as port:
        a, b = enter(profiles[0], repeated), enter(profiles[1], original)
        qualify(a, 5)
        qualify(b, 6)
        order(a, 'policy:harvest')
        control(a, 'ground:5').click()
        click(a, '[data-food="0"]')
        tick(15)
        control(a, 'fieldBack').click()
        order(a, 'policy:guard')
        control(a, 'ground:5').click()
        tick(19)
        plan = a.locator('[data-plan]')
        lesson = a.locator('#sf-lesson')
        expect(plan).to_have_value('')
        expect(lesson).to_contain_text('Dry creek worker')
        expect(lesson).to_contain_text('You repeated loads at home')
        capture(a, 'advice')
        plan.focus()
        a.keyboard.press('ArrowDown')
        expect(plan).to_have_value('crop')
        expect(lesson).to_contain_text('fewer guard')
        a.keyboard.press('ArrowDown')
        expect(plan).to_have_value('recall')
        expect(lesson).to_contain_text('before pickup')
        for width in [1024, 1366]:
            a.set_viewport_size({'width': width, 'height': 768})
            plan.scroll_into_view_if_needed()
            expect(plan).to_be_in_viewport()
            expect(a.locator('[data-teach]')).to_be_in_viewport()
            teaching = a.locator('.sf-teaching:has(> [data-plan])')
            expect(teaching).to_be_visible()
            assert teaching.evaluate('(el)=>el.scrollWidth <= el.clientWidth')
            capture(a, 'first-route-'+str(width))
        with a.expect_request('**/api/order') as req:
            click(a, '[data-teach]')
        sent = req.value.post_data_json
        assert sent.pop('key')
        assert sent == {'type':'forage', 'to':5, 'action':'teach', 'plan':'recall'}, sent
        expect(plan).to_be_hidden()
        for k in ['wait', 'duty']:
            expect(a.locator('[data-'+k+']')).to_have_attribute('aria-pressed', 'true')
        tick(27)
        expect(a.locator('.sf-report')).to_contain_text('Dry creek first in line')
        expect(control(b, 'site:5')).to_contain_text('Waiting · 21s')
        control(b, 'site:5').click()
        expect(b.locator('.f-sighting-detail')).to_contain_text('first in line')
        tick(31)
        order(b, 'raid')
        expect(control(b, 'site:5')).to_contain_text('Gate · 8s')
        expect(lesson).to_contain_text('1 recall')
        expect(a.locator('.sf-report')).to_contain_text('Attack in 11s. Gate in 8s.')
        capture(a, 'early-recall')
        control(b, 'ground:6').click()
        tick(40)
        click(b, '[data-food="0"]')
        tick(59)
        expect(b.locator('[data-plan]')).to_be_visible()
        expect(b.locator('#sf-lesson')).not_to_contain_text('You repeated')
        for page in [a, b]:
            expect(page.locator('.sf-record')).to_contain_text('4 stock brought home')
            page.close()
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
        browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
        play(browser, Path(folder), options.screenshots)
        browser.close()
