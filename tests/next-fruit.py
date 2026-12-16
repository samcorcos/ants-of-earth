"""Worker 01 can fund space on the search, let 02 finish, or repeat from below."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin, serve_fixture

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser(description=__doc__)
parser.add_argument('folder',type=Path)
parser.add_argument('--shots',type=Path)
args=parser.parse_args()
if args.shots:args.shots.mkdir(parents=True,exist_ok=True)

def play(browser,t,expected,repeat=False):
    raw=(args.folder/(str(t)+'.json')).read_text()
    storage={'cookies':[],'origins':[{'origin':fixture_origin,'localStorage':[
        {'name':'ants-of-earth.1','value':raw}]}]}
    p=browser.new_page(viewport={'width':1024,'height':640},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(120000)
    serve_fixture(p,root/'dist/Ants-of-Earth.html')
    g=p.locator('#goal')
    key=p.keyboard.press
    def until(check):
        p.wait_for_function('()=>{const s=debugGame(),a=s.ants[0];return '+check+'}')
    try:
        p.goto(fixture_origin)
        expect(p.locator('#pauseLabel')).to_be_visible()
        expect(g).to_contain_text(expected)
        expect(g).to_have_attribute('data-act','dig' if t<349 else 'splitFruit:3:3:0')
        assert p.evaluate('debugGame().rooms===0')
        if args.shots:p.screenshot(path=args.shots/(str(t)+'.png'))
        if t==349 and not repeat:key('k')
        else:g.click()
        if repeat:until('s.ants.find(b=>!b.rival&&b.number===2).haul?.source===3')
        key('x')
        key('x')
        key('Space')
        if repeat:
            until('s.rooms===1')
            key('Space')
            expect(g).to_have_attribute('data-act','cutFruit:3:3:0')
            expect(g).to_contain_text('56s')
            expect(g).to_contain_text('34s')
            if args.shots:p.screenshot(path=args.shots/'offer.png')
            carrier='debugGame().ants.find(b=>!b.rival&&b.number===2)'
            original=p.evaluate(carrier+'.path')
            g.click()
            expect(p.locator('#routeTitle')).to_contain_text('Violet dots')
            if args.shots:p.screenshot(path=args.shots/'compare.png')
            p.locator('[data-act="apply"]:visible').first.click()
            assert p.evaluate(carrier+'.path')==original
            assert p.evaluate('debugGame().foods[3].planned.points.length===0')
            key('Space')
            until('s.ants.find(b=>!b.rival&&b.number===2).haul?.loads>=2')
            assert p.evaluate('debugGame().rooms===1&&debugGame().focus<0')
        else:
            until('s.rooms===1')
            if t>=327:until('s.foods[3].taught')
        print(t,'repeat' if repeat else 'dig',p.evaluate('''()=>{
          const s=debugGame()
          return [s.time,s.sugar,s.rooms,s.brood.length,s.stats.delivered]
        }'''),flush=True)
        assert not errors,errors
    except Exception:
        if args.shots:p.screenshot(path=args.shots/'failed.png')
        print(g.inner_text(),errors,flush=True)
        raise
    finally:p.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=120000)
    play(browser,349,'Plum trail ready',True)
    play(browser,300,'scouting')
    play(browser,327,'Worker 02 carries Plum')
    play(browser,349,'Plum trail ready')
    browser.close()
