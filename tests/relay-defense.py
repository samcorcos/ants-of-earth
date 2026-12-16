"""Place a fruit cache and intercept a scout from the 820-second Oak save.
node tests/relay-defense.js --start /tmp/oak820.json
python3 tests/relay-defense.py /tmp/oak820.json
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from shutil import which

from browser_server import fixture_origin, serve_fixture
from playwright.sync_api import sync_playwright,expect

parser=ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--build',type=Path,default=Path(__file__).resolve().parents[1]/'dist/Ants-of-Earth.html')
parser.add_argument('--shots',type=Path)
parser.add_argument('--notice-only',action='store_true',help='Play through the interrupted relay and inspect the field report')
args=parser.parse_args()
if args.shots:args.shots.mkdir(parents=True,exist_ok=True)
print('build',sha256(args.build.read_bytes()).hexdigest(),flush=True)

def play(browser,hold):
    mode='hold' if hold else 'leave'
    storage={'cookies':[],'origins':[{'origin':fixture_origin,'localStorage':[
        {'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
    p=browser.new_page(viewport={'width':1024,'height':768},storage_state=storage,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    serve_fixture(p,args.build)
    p.set_default_navigation_timeout(180_000)
    p.set_default_timeout(140_000)
    press=p.keyboard.press
    panel=p.locator('#panel')
    def action(key):
        return p.locator(f'[data-act="{key}"]:visible').first
    def capture(label):
        if args.shots:p.screenshot(path=args.shots/f'{mode}-{label}.jpg',quality=91)
    def click(x,y):
        point=p.evaluate('q=>worldToScreen(q)',{'x':x,'y':y})
        print(mode,'click',x,y,point,flush=True)
        assert p.evaluate('p=>document.elementFromPoint(p.x,p.y)?.tagName',point)=='CANVAS'
        p.mouse.click(point['x'],point['y'])
    def ready():
        expect(p.locator('#pauseLabel')).to_be_visible()
    def stats():
        return p.evaluate('''()=>{
          const s=debugGame(),a=s.ants.find(b=>b.id===s.player),r=s.satellite
          return {at:s.time-820,who:a.number,job:a.task,auto:a.auto,goal:a.target,
            cache:r&&r.cache,passed:r&&r.passed,stolen:r&&r.stolen,closed:s.lastRelay,
            delivered:s.stats.delivered,sugar:s.sugar,plum:s.foods[17].amount,
            porter:s.ants.find(b=>!b.rival&&b.number===3)?.career.delivered}
        }''')
    def until(seconds):
        p.wait_for_function('t=>debugGame().time>=820+t',arg=seconds)
        press('Space')
        ready()
        return stats()
    try:
        p.goto(fixture_origin)
        ready()
        before=stats()
        print(mode,'initial',before,flush=True)
        assert abs(before['at'])<.05 and before['who']==1
        press('o')
        action('plan:17').click()
        expect(action('apply')).to_be_visible()
        click(1786,1054)
        action('apply').click()
        p.wait_for_function('debugGame().foods[17].planned?.points.length===1')
        if not panel.is_visible():press('o')
        standing=p.locator('#standing')
        if not standing.evaluate('e=>e.open'):standing.locator(':scope>summary').click()
        relay=standing.locator('details').filter(has_text='Fruit relay').first
        if not relay.evaluate('e=>e.open'):relay.locator('summary').first.click()
        card=relay.locator('.relayPlan').filter(has_text='Plum 18')
        card.scroll_into_view_if_needed()
        expect(card).to_contain_text('Red near cache')
        expect(card).to_contain_text('#04 picks')
        expect(card).to_contain_text('#03 hauls')
        assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        print(mode,'offer',card.inner_text().replace('\n',' | '),flush=True)
        capture('forecast')
        action('satellite:17-at-1').click()
        expect(panel).to_contain_text('The cache stays put')
        p.reload()
        ready()
        assert p.evaluate('JSON.parse(localStorage.getItem("ants-of-earth.1")).version')>=10
        r=stats()
        assert r['at']==before['at'] and abs(r['cache']['x']-1786)<3 and abs(r['cache']['y']-1054)<3
        if hold:
            click(1752,1088)
            r=stats()
            print(mode,'intercept',r,flush=True)
            assert not panel.is_visible() and not r['auto'] and r['job']=='move'
            assert abs(r['goal']['x']-1752)<3 and abs(r['goal']['y']-1088)<3
        capture('post')
        press('Space')
        r=until(7)
        print(mode,'at contact',r,flush=True)
        capture('contact')
        if hold:
            assert r['stolen']==0
            press('t')
            assert stats()['auto']
            p.reload()
            ready()
            assert stats()['auto']
            press('x')
            press('x')
            press('Space')
            r=until(31)
            print(mode,'first receipt',r,flush=True)
            assert r['porter']>before['porter']
            capture('stored')
            press('Space')
            r=until(63)
            print(mode,'return',r,flush=True)
            assert r['porter']>=before['porter']+2
            assert r['closed']['passed']>=2 and r['closed']['stolen']
            capture('return')
        else:
            assert r['closed']['stolen'] and r['closed']['lost'] and not r['closed']['passed']
            goal=p.locator('#goal')
            expect(goal).to_contain_text('Relay interrupted')
            expect(goal).to_contain_text('Patch 18, 1 missing, 1 uncollected')
            expect(goal).to_contain_text('Guard the approach')
            print(mode,'notice',goal.inner_text().replace('\n',' | '),flush=True)
            goal.click()
            report=p.locator('#relayReport')
            expect(report).to_be_in_viewport()
            expect(report).to_contain_text('0 collected · 1 missing · 1 uncollected')
            assert stats()['at']==r['at']
            capture('report')
        assert not errors,errors
        return r
    except Exception:
        print(mode,'failure',stats(),errors,flush=True)
        capture('failure')
        raise
    finally:
        p.close()

with sync_playwright() as pw:
    expect.set_options(timeout=90_000)
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=160_000)
    try:
        alone=play(browser,False)
        if not args.notice_only:play(browser,True)
    finally:
        browser.close()
