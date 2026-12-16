"""Check a shared web, bend one standing route and personally teach another load."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('web', type=Path)
parser.add_argument('--carrier', type=Path)
parser.add_argument('--approach', type=Path)
parser.add_argument('--build', type=Path,
                    default=Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(parents=True, exist_ok=True)
print('build', sha256(args.build.read_bytes()).hexdigest(), flush=True)


def exercise(browser, path, mode='web'):
    carrier = mode == 'carrier'
    storage = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': path.read_text()}]}]}
    page = browser.new_page(viewport={'width': 1024, 'height': 768},
                            storage_state=storage, reduced_motion='reduce')
    page.set_default_timeout(180000)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    press = page.keyboard.press
    worker = 'debugGame().ants.find(a=>a.id===debugGame().player)'
    goal = page.locator('#goal')
    panel = page.locator('#panel')
    hazard = panel.locator('.web')
    peach = panel.locator('.site[data-site="0"]')
    plum = panel.locator('.site[data-site="17"]')
    title = page.locator('#routeTitle')

    def snap(key):
        print(key, page.evaluate('debugGame().time'), flush=True)
        if args.evidence:
            page.screenshot(path=args.evidence / f'{mode}-{key}.png')

    def bend(button):
        target = page.evaluate('worldToScreen({x:1240,y:1020})')
        assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)?.tagName', target) == 'CANVAS'
        page.mouse.click(target['x'], target['y'], button=button)

    page.goto(fixture_origin)
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugWorld().active') == 'garden'
    start = page.evaluate('debugWorld().tick')
    expected = {'web': 'Spider spinning', 'pull': 'Spider spinning',
                'approach': 'Worker 04 is heading for peach',
                'carrier': 'Worker 04 is returning with peach'}
    expect(goal).to_contain_text(expected[mode])
    expect(goal).to_have_attribute('data-act', 'orders')
    if mode == 'approach':
        expect(goal).to_contain_text('Reroute before pickup')
    if carrier:
        expect(goal).to_contain_text('right-click a bend')
    snap('current' if carrier else 'warning')
    goal.click()
    for row in [plum, peach]:
        expect(row).to_contain_text('Crosses web')
        assert row.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    expect(hazard).to_contain_text('Several routes cross')
    # Verify that each recourse is visible before an automated click can
    # silently scroll the Orders panel on the player's behalf.
    choices = hazard.locator('button')
    assert choices.count() == (2 if mode in ('pull', 'web') else 3)
    assert choices.evaluate_all('''buttons=>buttons.every(button=>{
      const r=button.getBoundingClientRect()
      return [r.top+2,r.bottom-2].every(y=>
        document.elementFromPoint(r.x+r.width/2,y)===button)
    })''')
    if mode == 'pull':
        assert page.evaluate(f'{worker}.number') == 1
        assert page.evaluate(f'{worker}.auto')
        snap('orders')
        press('Escape')
        press('t')
        strand = page.evaluate('''()=>{const w=debugGame().web
            return worldToScreen({x:w.x-32,y:w.y+4})}''')
        page.mouse.click(strand['x'], strand['y'])
        assert page.evaluate(f'{worker}.task') == 'move'
        assert page.evaluate(f'{worker}.target.x===debugGame().web.x')
        assert page.evaluate('debugWorld().tick') == start
        for key in ['x', 'x', 'Space']:
            press(key)
        page.wait_for_function('debugGame().web===null')
        press('Space')
        assert page.evaluate('debugGame().spider.cleared') == 1
        assert page.evaluate('debugGame().spider.lost') == 0
        press('t')
        assert page.evaluate(f'{worker}.auto')
        snap('cleared')
    elif carrier:
        hazard.locator('[data-act="watch:5"]').click()
        assert page.evaluate(f'{worker}.number') == 4
        assert page.evaluate(f'{worker}.auto')
        before = page.evaluate(f'{worker}.career.delivered')
        press('-')
        page.wait_for_function(f'''()=>{{
          const p=worldToScreen({worker})
          return Math.abs(p.x-innerWidth/2)<2&&Math.abs(p.y-innerHeight/2)<2
        }}''')
        bend('right')
        assert not page.evaluate(f'{worker}.auto')
        assert not page.evaluate('debugGame().foods[0].planned')
        assert page.evaluate('debugWorld().tick') == start
        snap('guided')
        for key in ['x', 'x', 'x', 'Space']:
            press(key)
        page.wait_for_function(f'{worker}.career.delivered>{before}')
        press('Space')
        press('t')
        assert page.evaluate(f'{worker}.auto')
        press('o')
        panel.locator('[data-act="detour"]').click()
        expect(title).to_contain_text('TEACH A DETOUR')
        expect(title.locator('b')).not_to_contain_text('Crosses web')
        snap('teach')
        page.locator('[data-act="apply"]').click()
        assert page.evaluate('debugGame().foods[0].planned.points.length') >= 1
    else:
        snap('orders')
        hazard.scroll_into_view_if_needed()
        snap('shared')
        hazard.locator('[data-act="plan:0"]').click()
        expect(title).to_contain_text('Peach')
        expect(title).to_contain_text('Crosses web')
        bend('left')
        expect(title).not_to_contain_text('Crosses web')
        page.locator('[data-act="apply"]').click()
        assert page.evaluate('debugGame().foods[0].planned.points.length') == 1
        press('o')
        expect(plum).to_contain_text('Crosses web')
        expect(peach).not_to_contain_text('Crosses web')
        expect(hazard.locator('[data-act="plan:0"]')).to_have_count(0)
        expect(hazard.locator('[data-act="plan:17"]')).to_be_visible()
        assert page.evaluate('debugWorld().tick') == start
        snap('diverted')
    assert not errors, errors
    page.close()


with sync_playwright() as pw:
    expect.set_options(timeout=120000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180000)
    exercise(browser, args.web, mode='pull' if args.approach else 'web')
    if args.approach:
        exercise(browser, args.approach, mode='approach')
    if args.carrier:
        exercise(browser, args.carrier, mode='carrier')
    browser.close()
