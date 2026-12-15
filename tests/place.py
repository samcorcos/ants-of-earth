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
    page.set_default_timeout(30000)
    page.goto(f'http://127.0.0.1:{server.server_port}/{path.name}')

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()

    for pin, name, mode in [('bend','West Bend','oak'), ('hook','South Hook','lean'),
                            ('reach','Upper Reach','crossing'), ('natoma','Lake Natoma','natoma'), ('park','Fair Oaks Park','park'), ('random',None,None)]:
        seed = page.evaluate('debugWorld().seed')
        page.keyboard.press('Escape')
        if pin=='bend':click('showAll')
        click('restart')
        click('place')
        if pin == 'random':
            click('settleHere:random')
            assert page.evaluate('debugWorld().seed') in (38628406,38620524,38633778,38642723,38661476)
            continue
        page.locator(f'label[for="place-{pin}"]').click()
        expect(page.locator('.place-picker .primary')).to_have_text('Start at '+name, use_inner_text=True)
        assert page.evaluate('debugWorld().seed') == seed
        if pin == 'natoma':
            page.evaluate('''() => {
              new MutationObserver(changes=>{
                for(const c of changes)for(const n of c.addedNodes)
                  if(n.id==='lake-arrival')window.lakeFlight=true
              }).observe(document.body,{childList:true})
            }''')
        click('settleHere:selected')
        assert page.evaluate('debugGame().mode') == mode
        if pin == 'natoma':
            assert page.evaluate('!!window.lakeFlight')
            expect(page.locator('#lake-arrival')).not_to_be_attached()
            page.keyboard.press('b')
            atlas=page.locator('#earth')
            atlas.press('g')
            atlas.press('r')
            assert 'Scout far bank' in atlas.get_attribute('aria-label')
            atlas.press('1')
            expect(atlas).not_to_be_visible()
            page.keyboard.press('x')
            page.keyboard.press('x')
            page.wait_for_function('debugGame().foods[10].seen',timeout=60000)
            page.keyboard.press('Space')
            page.keyboard.press('b')
            atlas.press('g')
            atlas.press('r')
            assert 'East tip' in atlas.get_attribute('aria-label')
            atlas.press('2')
            expect(page.locator('#routeTitle')).to_contain_text('42s')
            page.keyboard.press('Enter')
            assert page.evaluate('debugGame().foods[10].planned.points')==[{'x':1650,'y':805}]
        page.keyboard.press('Escape')
        expect(page.locator('#panel')).to_contain_text(name)
        click('save')
        page.reload()
        assert page.evaluate('debugGame().mode') == mode

    assert not errors, errors
    browser.close()
    server.shutdown()
    print('All five river, park and lake openings, reload and random selection passed')
