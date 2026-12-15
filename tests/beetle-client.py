"""Test an earned Oak colony in the self-contained desktop build. No state writes."""
from pathlib import Path
from earned_tools import show_all
from shutil import which
from playwright.sync_api import sync_playwright,expect
import argparse,json
root=Path(__file__).resolve().parents[1]
origin='http://localhost'
parser=argparse.ArgumentParser()
parser.add_argument('--shots',type=Path)
parser.add_argument('--only',choices=['cut','pull'])
args=parser.parse_args()
if args.shots:args.shots.mkdir(parents=True,exist_ok=True)
raw=(root/'tests/fixtures/saves/beetle.json').read_text()
active='ants-of-earth.1'
assert json.loads(raw)['version']==2
def exercise(browser,mode):
    storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':active,'value':raw}]}]}
    p=browser.new_page(viewport={'width':1280,'height':720},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html',content_type='text/html'))
    p.set_default_timeout(90000)
    p.goto(origin+'/')
    key=p.keyboard.press
    def state():
        return p.evaluate("""() => {
        const s=debugGame(),h=s.drag
        return {tick:s.tick,left:s.foods[2].amount,protein:s.protein,stored:s.stats.delivered,fed:s.stats.fed,
          step:h?.step,ids:h?.ids,player:s.player,fragment:s.fragment?.until,scrap:s.scrap?.until,
          ants:s.ants.filter(a=>!a.rival).map(({id,task,load,auto,grip})=>({id,task,load,auto,grip}))}
        }""")
    def shot(label):
        print(mode,label,state(),flush=True)
        if args.shots:p.screenshot(path=args.shots/f'{mode}-{label}.png')
    def wait(check):
        p.wait_for_function('()=>{const s=debugGame();return '+check+'}')
    def click(act):
        p.locator('[data-act="'+act+'"]:visible').first.click()
    def orders():
        key('o')
        p.locator('#panel:visible').wait_for()
    def reload():
        before=state()
        p.reload()
        p.locator('#pauseLabel:visible').wait_for()
        assert state()==before,(state(),before)
        assert p.evaluate('k=>JSON.parse(localStorage.getItem(k)).version',active)==int((root/'src/save.js').read_text().split('export const version=')[1].splitlines()[0])
    try:
        p.locator('#pauseLabel:visible').wait_for()
        before=state()
        orders()
        shot('orders')
        def choose():
            p.locator('#beetle summary').click()
            for act in ('cut-2','2'):
                button=p.locator(f'[data-act="drag:{act}"]')
                expect(button).to_be_visible()
                expect(button).to_be_in_viewport(ratio=.95)
        choose()
        shot('options')
        if mode=='cut':
            click('drag:2')
            orders()
            click('drag:cancel')
            assert state()['left']==10 and not state()['step']
            choose()
            shot('retask')
            click('drag:cut-2')
            key('Space')
            wait('s.foods[2].amount===8')
            key('Space')
            shot('separate')
            reload()
            key('Space')
            wait('s.stats.delivered>='+str(before['stored']+2))
            key('Space')
            shot('stored')
            assert state()['left']==8
        else:
            click('drag:2')
            key('Space')
            wait("s.drag?.step==='pull' && s.drag.y<1460")
            key('Space')
            shot('moving')
            assert state()['left']==7 and state()['step']=='pull'
            reload()
            key('m')
            film=p.locator('#documentary')
            film.wait_for()
            stage=p.locator('#field3d')
            if not stage.is_visible():film.locator('[data-film=mode]').click()
            stage.wait_for()
            expect(film).to_contain_text('Two grips')
            shot('3d')
            # All three explicit release controls should free both workers.
            # Reclaim the same piece each time without taking more protein.
            for release in ['film','dock','orders']:
                if release=='film':
                    film.locator('[data-film=auto]').click()
                    key('Escape')
                elif release=='dock':
                    dock=p.locator('#dock [data-act=auto]')
                    expect(dock).to_contain_text('Let go')
                    dock.click()
                else:
                    orders()
                    click('drag:cancel')
                    key('Escape')
                shot('dropped-'+release)
                dropped=state()
                assert dropped['fragment'] and dropped['left']==7
                assert all(a['auto'] and not a['grip'] for a in dropped['ants'])
                if release=='orders':
                    reload()
                orders()
                click('drag:rescue')
                assert state()['step']=='meet'
                key('Space')
                wait("s.drag?.step==='pull' && !s.fragment")
                if release!='orders':
                    key('Space')
            wait('s.scrap')
            key('Space')
            shot('gate')
            reload()
            key('Space')
            wait('s.stats.delivered>='+str(before['stored']+3))
            key('Space')
            shot('stored')
            assert state()['left']==7 and not state()['scrap']
        portions=2 if mode=='cut' else 3
        result=state()
        assert result['stored']==before['stored']+portions
        assert result['protein']+result['fed']==before['protein']+before['fed']+portions
        if mode=='pull':
            show_all(p)
            key('b')
            journeys=p.get_by_label('Locate a saved journey')
            options=journeys.locator('option').all_text_contents()
            assert any('Grip lost' in x for x in options),options
            ix=next(i for i,x in enumerate(options) if 'Workers ' in x and 'Cut at gate' in x)
            journeys.select_option(index=ix)
            atlas=p.locator('#earth')
            for _ in range(3):
                if not atlas.is_visible():break
                atlas.press('Enter')
            expect(p.locator('.trace-fate')).to_contain_text('Recovered piece')
            expect(p.locator('.trace-draft button')).to_be_hidden()
            p.get_by_label('Distance along the trail').press('Home')
            p.locator('[data-trace=zoom]').click()
            shot('both')
            assert state()==result
        assert not errors,errors
    except Exception:
        print('ERROR',errors,p.locator('#panel').inner_text()[-1100:],flush=True)
        shot('error')
        raise
    finally:
        p.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for mode in ([args.only] if args.only else ['cut','pull']):
        exercise(browser,mode)
    browser.close()
