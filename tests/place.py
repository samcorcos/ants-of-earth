"""Run python tests/place.py against a fresh npm run build."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from shutil import which
from playwright.sync_api import sync_playwright, expect

path = Path(__file__).resolve().parents[1] / 'dist/Ants-of-Earth.html'
handler = partial(SimpleHTTPRequestHandler, directory=path.parent)
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1024, 'height': 640})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(12000)
    page.goto(f'http://127.0.0.1:{server.server_port}/{path.name}')

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()

    for pin, name, mode in [('bend','West Bend','oak'), ('hook','South Hook','lean'),
                            ('reach','Upper Reach','crossing'), ('random',None,None)]:
        seed = page.evaluate('debugWorld().seed')
        page.keyboard.press('Escape')
        click('restart')
        click('place')
        if pin == 'random':
            click('settleHere:random')
            assert page.evaluate('debugWorld().seed') in (38628406,38620524,38633778)
            continue
        page.locator(f'label[for="place-{pin}"]').click()
        expect(page.locator('.place-picker .primary')).to_have_text('Start at '+name, use_inner_text=True)
        assert page.evaluate('debugWorld().seed') == seed
        click('settleHere:selected')
        assert page.evaluate('debugGame().mode') == mode
        page.keyboard.press('Escape')
        expect(page.locator('#panel')).to_contain_text(name)
        click('save')
        page.reload()
        assert page.evaluate('debugGame().mode') == mode

    assert not errors, errors
    browser.close()
    server.shutdown()
    print('All three Fair Oaks openings, reload and random selection passed')
