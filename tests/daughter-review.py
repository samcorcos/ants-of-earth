"""First daughter, an unliftable scent, a queued meal, and a live trip at home."""
from pathlib import Path
from shutil import which
import sys
from browser_server import game_origin
from playwright.sync_api import sync_playwright,expect
with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=120000)
    p=browser.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(150000)
    expect.set_options(timeout=30000)
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    panel,goal=p.locator('#panel'),p.locator('#goal')
    key=p.keyboard.press
    def click(name):
        p.locator('[data-act="'+name+'"]:visible').first.click()
    def select(name):
        target=panel.locator('[data-act="'+name+'"]')
        for _ in range(20):
            if target.evaluate('el=>document.activeElement===el'):break
            key('Tab')
        expect(target).to_be_focused()
        key('Enter')
    def food(id):
        key('y')
        expect(panel).to_have_accessible_name('Food in view')
        expect(panel.get_by_role('button',name='Close',exact=True)).to_be_visible()
        print('Y',panel.inner_text().replace('\n',' | '),flush=True)
        select('yardFood:'+str(id)+':repeat')
        expect(panel).to_be_hidden()
    def wait(expr):
        p.wait_for_function('()=>{const s=debugGame(),a=s.ants[0];return '+expr+'}')
    def capture(name):
        print(name,p.evaluate('[debugWorld().tick,debugGame().time,debugGame().ants[0].task]'),goal.inner_text().replace('\n',' | '),flush=True)
        if len(sys.argv)>1:p.screenshot(path=Path(sys.argv[1])/(name+'.jpg'))
    def profile():
        return p.evaluate('''()=>{const s=debugGame(),a=s.ants[0];return [debugWorld().tick,s.seed,s.time,s.sugar,a.x,a.y,a.task,a.scentId,a.haul?.source]}''')
    def saves():
        return p.evaluate('[localStorage["ants-of-earth.1"],localStorage["ants-of-earth.archive.1"]]')
    try:
        p.goto(origin+'/Ants-of-Earth.html')
        wait('s.time>.3')
        key('Space')
        food(0)
        home=profile()
        assert home[-1]==0
        key('Escape')
        assert 1<=panel.locator('button:visible').count()<=6
        expect(p.locator('#territory')).to_be_hidden()
        click('showAll')
        click('turns')
        click('tryTurn:creek')
        expect(panel).to_contain_text('Press Play after choosing')
        original=saves()
        click('inspectSite:creek')
        expect(panel).to_have_accessible_name('Colony atlas')
        select('guideFound:1')
        expect(p.locator('#queenRide [data-act="flyToggle"]')).to_be_focused()
        key('ArrowRight')
        key('Enter')
        key('x');key('x')
        wait('debugWorld().active==="creek"&&!debugWorld().journey&&s.foods[3].seen')
        key('Space')
        capture('arrival')
        expect(p.locator('#birth')).to_contain_text('Collect Plum')
        food(2)
        capture('south')
        expect(p.locator('#birth')).not_to_be_visible()
        key('Space')
        wait('a.task==="waiting"')
        key('Space')
        capture('waiting')
        expect(goal).to_contain_text('BACKTRACK')
        goal.click()
        key('Space')
        wait('a.task==="idle" && !a.inside')
        key('Space')
        food(1)
        key('Space')
        wait('a.load==="protein"&&a.inside')
        key('Space')
        capture('nest')
        expect(goal).to_contain_text('Press N')
        key('n')
        expect(goal).to_contain_text('Meal queued')
        capture('meal')
        key('Space')
        wait('s.stats.fed===1&&!a.inside')
        key('Space')
        capture('fed')
        key('Escape')
        expect(panel).to_have_accessible_name('The race for the creek')
        assert saves()==original
        select('returnHome')
        wait('s.seed===42')
        expect(p.locator('#pauseLabel')).to_be_visible()
        capture('original')
        assert profile()==home,(home,profile())
        assert saves()==original
        key('Space')
        wait('s.stats.delivered===1')
        assert not errors,errors
        print('PASS daughter recovery, queued meal and restored active colony')
    except Exception:
        print(p.locator('body').inner_text()[:1400],flush=True)
        capture('failure')
        raise
    finally:browser.close()
