"""Replay an established Oak through real Orders, follow scouts, reopen the save."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = 'http://localhost'
save = check_output(['node', 'tests/mature.js'], cwd=ROOT, text=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    state = {'cookies': [], 'origins': [{'origin': URL, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': save}]}]}
    page = browser.new_page(viewport={'width':1280,'height':720}, storage_state=state)
    page.route(URL+'/', lambda r: r.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    press = page.keyboard.press
    panel = page.locator('#panel')
    press('o')
    page.locator('#standing>summary').click()
    assert not errors,errors
    panel.get_by_text('Move nest',exact=False).first.click(timeout=3500)
    btn=panel.locator('[data-act="resettle:2"]')
    btn.scroll_into_view_if_needed(timeout=3000)
    page.screenshot(path='/tmp/new-hollow.jpg')
    btn.click()
    for _ in range(2):
        press('x')
    press('Space')
    page.wait_for_function('debugGame().searchNest?.step==="escort"',timeout=22000)
    page.wait_for_function('debugGame().ants.find(a=>a.id===debugGame().player).x>1310')
    press('Space')
    page.screenshot(path='/tmp/new-escort.jpg')
    press('Space')
    page.wait_for_function('debugGame().relocated?.goal.id===2',timeout=12000)
    press('Space')
    print(page.evaluate('debugGame().relocated'))
    page.screenshot(path='/tmp/new-arrival.jpg')
    page.reload()
    assert page.evaluate('debugGame().home.x===1670')
    assert not errors,errors
    browser.close()
