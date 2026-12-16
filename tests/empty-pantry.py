"""Resume a real unassisted two-chamber opening with a blocked Moth lesson."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import expect, sync_playwright
from browser_server import static_server

root = Path(__file__).resolve().parents[1]
raw = Path(sys.argv[1]).read_text()
with sync_playwright() as pw, static_server(root/'dist/web') as url:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    state = {'cookies': [], 'origins': [{'origin': url, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, storage_state=state)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(90000)
    def watch(time, stage):
        page.wait_for_function(f'()=>debugGame().time>={time}||debugGame().over')
        page.keyboard.press('Space')
        print(stage, page.evaluate('''()=>{const s=debugGame()
            return [s.time,s.sugar,s.foods[0].seen,s.stats.lost]}'''),
            page.locator('#handoff').all_inner_texts(), flush=True)
        if len(sys.argv) > 2:
            page.screenshot(path=Path(sys.argv[2])/(stage+'.png'))
    page.goto(url)
    page.wait_for_function('()=>debugGame().tick===145*30')
    key = page.keyboard.press
    page.locator('#stores button').nth(2).click()
    expect(page.locator('#panel')).to_contain_text('drops the protein lesson')
    key('Escape')
    key('x')
    key('x')
    key('Space')
    watch(176, 'before')
    key('x')
    key('Space')
    watch(180.35, 'search')
    card = page.locator('#handoff')
    expect(card).to_contain_text('checking a sweet scent')
    expect(card).not_to_contain_text('Peach')
    assert not page.evaluate('debugGame().foods[0].seen')
    key('Space')
    watch(187, 'bringing')
    expect(card).to_contain_text('bringing sugar back')
    key('Space')
    watch(197, 'safe')
    expect(card).to_contain_text('stored 2 sugar from the peach')
    assert page.evaluate('debugGame().sugar===2 && debugGame().stats.lost===0')
    assert not errors, errors
    browser.close()
