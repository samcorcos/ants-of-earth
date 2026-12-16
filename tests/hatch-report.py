"""Play the reported Moth from the earned summer. Use keys and clicks for every order."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

parser = ArgumentParser(description=__doc__)
parser.add_argument('save', type=Path)
parser.add_argument('--fruit', action='store_true', help='Follow a second worker to fruit and answer the raid')
parser.add_argument('--build', type=Path, default=Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(parents=True, exist_ok=True)
storage = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': args.save.read_text()}]}]}
print('Build', sha256(args.build.read_bytes()).hexdigest(), flush=True)
print('Save', sha256(args.save.read_bytes()).hexdigest(), flush=True)

with sync_playwright() as pw:
    expect.set_options(timeout=120000)
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=180000)
    page = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=storage, reduced_motion='reduce')
    page.set_default_timeout(240000)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    press = page.keyboard.press
    goal = page.locator('#goal')
    panel = page.locator('#panel')
    report = panel.locator('[data-hatch="14"]')
    once = report.locator('[data-act^="checkPrey:"]')
    actor = 'debugGame().ants.find(a=>a.id===debugGame().player)'

    def read():
        return page.evaluate(f"""()=>{{
          const a={actor}
          return {{tick:debugGame().tick,time:debugGame().time,worker:a?.number,job:a?.task,
            automatic:a?.auto,source:a?.source,load:a?.load,stored:a?.career.delivered}}
        }}""")

    def snap(name):
        print(name, read(), flush=True)
        if args.evidence:
            page.screenshot(path=args.evidence / (name+'.png'))

    def available():
        expect(report).to_contain_text('Possible hatch')
        expect(report).to_contain_text('Red’s entrance is closer')
        expect(report).to_contain_text('Auto has enough protein')
        expect(once).to_be_visible()
        assert panel.evaluate('p=>!p.scrollTop && p.scrollWidth<=p.clientWidth+1')
        assert not panel.locator('#standing').evaluate('e=>e.open')
        assert once.evaluate("""button=>{
          const r=button.getBoundingClientRect()
          return [r.top+5,r.bottom-5].every(y=>
            button.contains(document.elementFromPoint(r.x+r.width/2,y)))
        }""")

    def inspect_fruit(initial):
        # Watch another free worker. Following her must not end her Auto shift.
        panel.locator('[data-act="workers"]').click()
        panel.locator('[data-act="watch:16"]').click()
        assert read()['worker'] == 10 and read()['automatic']
        press('x')
        press('x')
        expect(page.locator('#speed')).to_have_text('4×')
        press('o')
        panel.locator('[data-act="focus:10"]').click()
        expect(goal).to_contain_text('Possible host')
        press('Space')
        page.wait_for_function(f'debugGame().tick>{initial["tick"]}')
        goal.click()
        available()
        walk = report.locator('[data-act^="inspectFruit:"]')
        expect(walk).to_have_text('Inspect #11')
        expect(walk).to_be_in_viewport(ratio=1)
        snap('fruit-orders')
        walk.click()
        press('Space')
        expect(page.locator('#pauseLabel')).to_be_visible()
        before = read()
        assert before['worker'] == 10 and before['job'] == 'move' and not before['automatic']
        assert page.evaluate('debugGame().focus===10&&debugGame().ants.find(a=>a.number===6&&!a.rival).auto')
        press('Escape')
        panel.locator('[data-act="save"]').click()
        page.reload()
        expect(page.locator('#pauseLabel')).to_be_visible()
        assert read() == before and page.evaluate('debugGame().focus===10')
        snap('resumed-walk')

        press('x')
        press('x')
        expect(page.locator('#speed')).to_have_text('4×')
        press('Space')
        # Wait for the visible count, never read remote stock to time an order.
        page.wait_for_function(r"""()=>{
          const title=document.querySelector('#goal b')?.innerText||''
          const count=title.match(/Peach #11.*?(\d+) left/)
          return (count&&Number(count[1])<=8)||debugGame().time>4990
        }""")
        expect(goal).to_contain_text('Restore balance')
        goal.click()
        expect(report).to_contain_text('left here')
        assert read()['worker'] == 10 and read()['load'] is None
        assert page.evaluate(f"""()=>{{
            const a={actor},f=debugGame().foods[10]
            return Math.hypot(a.x-f.x,a.y-f.y)<180&&f.amount>=2&&f.amount<=8
        }}""")
        print('At the fruit', report.inner_text(), flush=True)
        snap('fruit-count')
        panel.locator('[data-act="focus:-1"]').click()
        assert page.evaluate('debugGame().focus===-1')
        page.wait_for_function("document.querySelector('#goal').dataset.act==='groupPanel'||debugGame().time>5011")
        expect(goal).to_contain_text('Raid')
        goal.click()
        gate = panel.locator('[data-act="group:gate"]')
        expect(gate).to_be_enabled()
        snap('gate-cost')
        gate.click()
        assert page.evaluate("debugGame().group?.mode==='gate'")
        press('t')
        page.wait_for_function('debugGame().time>=5010.2')
        press('o')
        moth = panel.locator('[data-act="focus:14"]')
        expect(moth).to_be_visible()
        moth.click()
        page.wait_for_function('debugGame().time>=5065||debugGame().over')
        press('Space')
        expect(page.locator('#pauseLabel')).to_be_visible()
        snap('fruit-result')
        print('Raid', page.evaluate("debugWorld().log.filter(e=>e.time>4980&&e.id==='home')"), flush=True)
        print('Stores', page.evaluate('[debugGame().sugar,debugGame().protein]'), flush=True)
        assert page.evaluate('!debugGame().over&&debugGame().protein>6')

    try:
        page.goto(fixture_origin)
        expect(page.locator('#pauseLabel')).to_be_visible()
        initial = read()
        snap('field')
        print('Goal', goal.inner_text(), flush=True)
        assert initial['worker'] == 6
        assert 'Moth #15' in goal.inner_text()
        assert goal.get_attribute('data-act') == 'orders'
        press('o')
        available()
        snap('paused-orders')
        if args.fruit:
            inspect_fruit(initial)
        else:
            press('Escape')
            assert read() == initial
            press('x')
            press('x')
            expect(page.locator('#speed')).to_have_text('4×')
            press('Space')
            page.wait_for_function(f'debugGame().tick>{initial["tick"]}')
            goal.click()
            available()
            held = read()
            snap('running-orders')
            assert held == read() and held['tick'] > initial['tick']
            once.click()
            current = read()
            assert current['worker'] == 6 and not current['automatic'] and current['source'] == 14
            page.wait_for_function(f"{actor}?.load==='protein'||debugGame().time>4990")
            snap('carrying')
            assert read()['load'] == 'protein'
            page.wait_for_function(f"{actor}?.career.delivered>{initial['stored']}||debugGame().time>4990")
            press('Space')
            expect(page.locator('#pauseLabel')).to_be_visible()
            snap('stored')
            assert read()['stored'] == initial['stored']+1
        assert not errors, errors
    except Exception:
        print('page errors', errors, flush=True)
        print('goal text', goal.inner_text(timeout=5000), flush=True)
        print('panel text', panel.inner_text(timeout=5000)[:550], flush=True)
        snap('failure')
        raise
    finally:
        browser.close()
