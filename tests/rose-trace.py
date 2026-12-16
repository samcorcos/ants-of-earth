"""Answer an observed sugar-trail alarm by walking a second worker to the stem."""
import argparse
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--dist', type=Path, default=root/'dist')
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--fixture', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
save = args.fixture.read_text() if args.fixture else check_output(
    ['node','tests/rose-trace.js','--fixture'], text=True, cwd=root)

with sync_playwright() as pw:
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name':'ants-of-earth.1','value':save}]}]}
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width':1280,'height':800}, storage_state=storage)
    errors = []
    p.on('pageerror', lambda e:errors.append(str(e)))
    p.route(origin+'/', lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),
        content_type='text/html'))
    p.goto(origin, timeout=120000)
    panel = p.locator('#panel')
    press = p.keyboard.press
    def click(key):
        panel.locator('[data-act="'+key+'"]').first.click(timeout=30000)
    def snap(label):
        if args.screenshots:
            p.screenshot(path=args.screenshots/(label+'.png'))

    expect(p.locator('#pauseLabel')).to_be_visible()
    press('b')
    expect(panel).to_contain_text('An escort can deter scouts')
    snap('alarm')
    press('Escape')
    press('o')
    click('workers')
    spare = p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===3).id')
    click(f'inspect:{spare}')
    click(f'take:{spare}')
    assert p.evaluate('debugGame().player') == spare
    press('Tab')
    x,y = p.evaluate('''()=>{const f=debugGame().foods[3];return [f.x,f.y]}''')
    mini = p.locator('#map')
    size = mini.bounding_box()
    mini.click(position={'x':size['width']*x/3200,'y':size['height']*y/2200})
    p.wait_for_function('worldToScreen(debugGame().foods[3]).x>200')
    aim = p.evaluate('''()=>{const f=debugGame().foods[3]
        return worldToScreen({x:f.x-65,y:f.y+12})}''')
    p.mouse.click(aim['x'],aim['y'])
    assert p.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).outbound?.job')=='move'
    press('x')
    press('x')
    press('Space')
    p.wait_for_function('debugGame().events.some(e=>e.text.includes("of 2 free to tend"))',timeout=90000)
    press('Space')
    press('j')
    expect(panel).to_contain_text('1 of 2 free to tend')
    if args.screenshots:
        panel.get_by_text('1 of 2 free to tend').first.scroll_into_view_if_needed()
    snap('reply')
    assert not errors, errors
    print('Red scout observed. Worker 03 backed up the tender.',flush=True)
    browser.close()
