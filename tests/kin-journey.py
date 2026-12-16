"""After a build and ANTS_KIN_SAVES=/tmp/path node --test tests/kin-journey.test.js,
run python3 tests/kin-journey.py /tmp/path. The directory must already exist.
"""
from datetime import datetime, timezone
from json import dumps
from pathlib import Path
from shutil import which
from sys import argv

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin, serve_fixture

folder = Path(argv[1])
expected = 'Worker 101 · Rose Garden'
build = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'
expect.set_options(timeout=90000)


def replay(browser, name):
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    raw = (folder / (name + '.json')).read_text()
    page.add_init_script(f"""if(location.origin==='{origin}'&&!localStorage.getItem('ants-of-earth.1'))
                             localStorage.setItem('ants-of-earth.1',{dumps(raw)})""")
    serve_fixture(page, build)
    page.goto(origin + '/')
    panel = page.locator('#panel')
    expect(page.locator('#pauseLabel')).to_be_visible()

    def act(action):
        prefix = '.places ' if action.startswith('site:') else ''
        page.locator(f'{prefix}[data-act="{action}"]:visible').first.click()

    def release(site, warning):
        act('site:' + site)
        act('branch:' + site)
        expect(panel).to_contain_text(warning)
        print(datetime.now(timezone.utc), name, panel.inner_text(), flush=True)
        page.screenshot(path=folder / (name + '-' + site + '.png'))
        act('split:' + site)

    try:
        page.keyboard.press('b')
        if name == 'relief':
            release('garden', 'Due back at Pantry Lane')
            release('house', 'Worker 101 · still due at Pantry Lane')
        else:
            release('home', 'Up to 8 sugar at risk')
        page.reload()
        expect(page.locator('#pauseLabel')).to_be_visible()
        act('distress')
        expect(panel.locator('.d-kin').first).to_contain_text(expected if name == 'relief' else 'Red raid')
        act('close')
        page.keyboard.press('Space')
        page.wait_for_function("!debugWorld().trips.some(t=>['theft','move'].includes(t.kind))")
        page.keyboard.press('Space')
        act('distress')
        if name == 'relief':
            expect(panel).to_contain_text('#101 from Pantry Lane is now #102 · Rose Garden is independent')
            assert page.evaluate("""debugWorld().nodes.find(n=>n.id==='house').sim.ants
                .filter(a=>a.career?.originKey==='765135249/697').map(a=>a.number)""") == [102]
        else:
            expect(panel).to_contain_text('Red took 8 sugar from Oak Hollow')
        print(datetime.now(timezone.utc), name, panel.inner_text(), flush=True)
        assert not errors, errors
    finally:
        page.screenshot(path=folder / (name + '-result.png'))
        page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
    for case in ('relief', 'breach'):
        replay(browser, case)
    browser.close()
