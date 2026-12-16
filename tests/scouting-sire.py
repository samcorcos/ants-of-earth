"""Run after node tests/scouting-sire-run.js DIR and node build.js."""
from pathlib import Path
from shutil import which
import sys
from browser_server import serve_fixture, fixture_origin as origin
from playwright.sync_api import sync_playwright

folder = Path(sys.argv[1])

def trial(browser, width, daughter=False):
    save = (folder / ('house-scout-140.json' if daughter else 'flight.json')).read_text()
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    page = browser.new_page(viewport={'width': width, 'height': 720 if width==1024 else 900}, storage_state=state)
    page.set_default_timeout(18000)
    serve_fixture(page, Path('dist/index.html').resolve())
    page.goto(origin, timeout=120_000)
    panel = page.locator('#panel')
    page.locator('#stores button').nth(2).wait_for()
    page.keyboard.press('b')
    panel.locator('.places [data-act="site:house"]').click()
    if daughter:
        panel.locator('[data-act="visit:house"]').click(timeout=90_000)
        page.keyboard.press('o')
        panel.locator('#standing > summary').click()
        override = panel.locator('[data-act="search:classic"]')
        override.evaluate('e=>e.scrollIntoView({block:"center"})')
        assert 'New sisters favor Fan out' in panel.inner_text()
        page.screenshot(path=folder/('orders'+str(width)+'.jpg'))
        override.click()
        assert page.evaluate("debugGame().searchPolicy") == 'classic'
        assert page.evaluate("debugGame().lineage.search") == 'fan'
        page.close()
        return
    panel.locator('.sire summary').click()
    offer=panel.locator('[data-act="mates:scout"]')
    assert 'Fan out' in offer.inner_text()
    offer.evaluate('e=>e.scrollIntoView({block:"center"})')
    page.screenshot(path=folder/('offer'+str(width)+'.jpg'))
    offer.click()
    panel.locator('.sire summary').evaluate('e=>e.scrollIntoView({block:"center"})')
    page.screenshot(path=folder/('paid'+str(width)+'.jpg'))
    assert 'Fan out' in panel.locator('.sire summary').inner_text()
    panel.locator('[data-act="found:0"]').click()
    page.keyboard.press('Escape')
    trip = page.evaluate("JSON.parse(localStorage.getItem('ants-of-earth.1')).realm.trips[0]")
    assert trip['lineage']['search']=='fan'
    page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    trial(browser,1024)
    trial(browser,1440)
    trial(browser,1024,True)
    browser.close()
