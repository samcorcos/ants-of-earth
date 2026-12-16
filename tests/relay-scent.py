"""Set a fruit cache and stand guard from the earned 860s Oak opening."""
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
parser.add_argument('--guard-only',action='store_true')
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
          return {at:s.time-860,who:a.number,job:a.task,auto:a.auto,goal:a.target,
            cache:r&&r.cache,passed:r&&r.passed,stolen:r&&r.stolen,closed:s.lastRelay,
            delivered:s.stats.delivered,sugar:s.sugar,plum:s.foods[17].amount,
            guard:[a.x,a.y],red3:s.ants.find(b=>b.rival&&b.number===3)?.career.delivered,
            scout:s.events.filter(e=>/Red turned toward|Red took a load/.test(e.text)).map(e=>[e.time-860,e.text]),
            porter:s.ants.find(b=>!b.rival&&b.number===3)?.career.delivered}
        }''')
    def until(seconds):
        p.wait_for_function('t=>debugGame().time>=860+t',arg=seconds)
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
        click(1750,1062)
        action('apply').click()
        p.wait_for_function('debugGame().foods[17].planned?.points.length===1')
        if not panel.is_visible():press('o')
        standing=p.locator('#standing')
        if not standing.evaluate('e=>e.open'):standing.locator(':scope>summary').click()
        relay=standing.locator('details').filter(has_text='Fruit relay').first
        if not relay.evaluate('e=>e.open'):relay.locator('summary').first.click()
        card=relay.locator('.relayPlan').filter(has_text='Plum 18')
        card.scroll_into_view_if_needed()
        expect(relay).to_contain_text('Keep a sister by the cache to deter Red scouts.')
        expect(card).to_contain_text('#04 picks')
        expect(card).to_contain_text('#03 hauls')
        assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        print(mode,'offer',card.inner_text().replace('\n',' | '),flush=True)
        capture('forecast')
        action('satellite:17-at-1').click()
        expect(panel).to_contain_text('The cache stays put')
        p.reload()
        ready()
        assert p.evaluate('JSON.parse(localStorage.getItem("ants-of-earth.1")).version')>=11
        r=stats()
        assert r['at']==before['at'] and abs(r['cache']['x']-1750)<3 and abs(r['cache']['y']-1062)<3
        if hold:
            action('minus').click()
            p.wait_for_function('worldToScreen({x:1718,y:1116}).x<1000')
            click(1718,1116)
            r=stats()
            print(mode,'intercept',r,flush=True)
            assert not panel.is_visible() and not r['auto'] and r['job']=='move'
            assert abs(r['goal']['x']-1718)<3 and abs(r['goal']['y']-1116)<3

        capture('post')
        press('x')
        press('x')
        press('Space')
        contact=until(17.2)
        print(mode,'contact',contact,flush=True)
        capture('contact')
        if hold:
            assert not contact['auto'] and contact['passed']==1 and contact['stolen']==0
            assert not contact['scout']
            assert abs(contact['guard'][0]-1718)<3 and abs(contact['guard'][1]-1116)<3
        else:
            assert contact['closed']['stolen']==1 and contact['closed']['passed']==1
            assert any('Red turned toward' in msg for time,msg in contact['scout'])
            assert any('Red took a load' in msg for time,msg in contact['scout'])
        p.reload()
        ready()
        after=stats()
        assert abs(after['at']-contact['at'])<.05 and after['auto']==contact['auto']
        press('x')
        press('x')
        press('Space')
        returned=until(40)
        print(mode,'handoffs',returned,flush=True)
        assert returned['closed']['passed']==(2 if hold else 1)
        assert returned['closed']['stolen']==(0 if hold else 1)
        if hold:
            press('t')
            assert stats()['auto']
        else:
            assert returned['red3']==before['red3']+1
        press('o')
        report=p.locator('#relayReport')
        if not p.locator('#standing').evaluate('e=>e.open'):p.locator('#standing>summary').first.click()
        report.scroll_into_view_if_needed()
        expect(report).to_contain_text('2 collected · 0 missing' if hold else '1 collected · 1 missing')
        print(mode,'known result',report.inner_text().replace('\n',' | '),flush=True)
        capture('report')
        press('Escape')
        ready()
        press('Space')
        end=until(56)
        print(mode,'stored',end,flush=True)
        assert end['porter']==before['porter']+(2 if hold else 1)
        capture('paid')
        assert not errors,errors
        return end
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
        alone=None if args.guard_only else play(browser,False)
        guarded=play(browser,True)
        if alone:assert guarded['sugar']>alone['sugar']
    finally:
        browser.close()
