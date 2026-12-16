"""A live bend under colony focus, on a carrier leaving an empty stem."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('carrier', type=Path, help='from tests/rose-silk-return.js --carrier')
parser.add_argument('--evidence', type=Path)
parser.add_argument('--build', type=Path,
                    default=Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(parents=True, exist_ok=True)
print('build', sha256(args.build.read_bytes()).hexdigest(), flush=True)
storage = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': args.carrier.read_text()}]}]}

with sync_playwright() as pw:
    expect.set_options(timeout=90000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180000)
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=storage,
                            reduced_motion='reduce')
    page.set_default_timeout(120000)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    press = page.keyboard.press
    worker = 'debugGame().ants.find(a=>a.id===debugGame().player)'
    goal = page.locator('#goal')
    panel = page.locator('#panel')
    silk = panel.locator('.web')

    def snap(key):
        print(key, page.evaluate('debugGame().time'), flush=True)
        if args.evidence:
            page.screenshot(path=args.evidence / f'{key}.png')

    def warning():
        expect(goal).to_contain_text('Worker 01 is returning with honeydew')
        expect(goal).to_contain_text('right-click a bend')
        expect(goal).to_have_attribute('data-act', 'orders')
        assert goal.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        goal.click()
        expect(silk).to_contain_text('Follow Worker 01')
        expect(silk.locator('[data-act="plan:3"]')).to_have_count(0)

    page.goto(fixture_origin)
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugWorld().active') == 'garden'
    assert page.evaluate(f'{worker}.number===1&&{worker}.roseDrop&&debugGame().foods[3].amount===0')
    start = page.evaluate('debugWorld().tick')
    paid = page.evaluate(f'{worker}.career.delivered')
    snap('warning')
    warning()
    snap('orders')
    panel.locator('[data-act="focus:5"]').click()
    if panel.is_visible():
        press('Escape')
    assert page.evaluate('debugGame().focus') == 5
    warning()
    snap('focused')
    silk.locator('[data-act="watch:0"]').click()
    assert page.evaluate(f'{worker}.number===1&&{worker}.load==="sugar"')
    press('-')
    page.wait_for_function(f'''()=>{{
      const p=worldToScreen({worker})
      return Math.abs(p.x-innerWidth/2)<3&&Math.abs(p.y-innerHeight/2)<3
    }}''')
    target = page.evaluate('worldToScreen({x:920,y:1410})')
    assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.tagName', target) == 'CANVAS'
    page.mouse.click(target['x'], target['y'], button='right')
    expect(goal).not_to_contain_text('Worker 01 is returning with honeydew')
    assert page.evaluate('debugWorld().tick') == start
    assert page.evaluate(f'{worker}.path.some(p=>Math.hypot(p.x-920,p.y-1410)<4)')
    assert page.evaluate('debugGame().focus===5&&!debugGame().foods[3].planned')
    snap('bent')
    press('x')
    press('x')
    expect(page.locator('#speed')).to_contain_text('4')
    press('Space')
    page.wait_for_function(f'{worker}.career.delivered>{paid}')
    press('Space')
    assert page.evaluate('debugGame().spider.lost') == 0
    assert page.evaluate(f'{worker}.career.delivered') == paid+1
    assert page.evaluate('debugGame().focus') == 5
    snap('home')
    assert not errors, errors
    browser.close()
