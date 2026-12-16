"""Run after build. A fresh profile uses visible scent labels and the actual handoff controls."""
from pathlib import Path
from shutil import which
from browser_server import game_origin
from playwright.sync_api import expect,sync_playwright
import sys

def play(p,url):
    errors=[]
    p.on('pageerror',lambda error: errors.append(str(error)))
    p.set_default_timeout(120000)
    expect.set_options(timeout=60000)
    # Read painted label centers, including the border control after a camera move.
    p.add_init_script("""window.chips={}
        const render=CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
            if(this.canvas.id==='game' && /sweet scent|Savory scent|3\\/3 · Brood/.test(text)){
                const pos=new DOMPoint(x,y).matrixTransform(this.getTransform())
                window.chips[text]=[pos.x,pos.y]
            }
            return render.call(this,text,x,y,...args)
        }""")
    goal=p.locator('#goal')
    key=p.keyboard.press
    def wait(expr):
        p.wait_for_function('()=>{const s=debugGame(),a=s.ants[0];return '+expr+'}')
    def label(name):
        x,y=p.evaluate('name=>window.chips[name]',name)
        assert 0<x<1366 and 74<y<705,(name,x,y)
        p.mouse.click(x,y)
    def record(name):
        print(name,goal.inner_text().replace('\n',' | '),flush=True)
        if len(sys.argv)>1:p.screenshot(path=Path(sys.argv[1])/(name+'.jpg'))
    p.goto(url)
    wait('s.time>.33')
    key('Space')
    expect(goal).to_contain_text('shortcut at 4 workers')
    label('Near sweet scent')
    expect(goal).to_contain_text('near sweet')
    expect(goal).to_contain_text('again to stop')
    record('near')
    label('Near sweet scent')
    assert p.evaluate('!debugGame().ants[0].haul')
    key('z')
    expect(goal).to_contain_text('Find the first meal')
    p.keyboard.down('Shift')
    label('Near sweet scent')
    p.keyboard.up('Shift')
    expect(goal).to_contain_text('One trip')
    key('z')
    label('Savory scent')
    expect(goal).to_contain_text('savory scent')
    label('Far sweet scent')
    expect(goal).to_contain_text('far sweet')
    assert not p.evaluate('debugGame().foods[17].seen')
    record('far')
    key('Space')
    wait('s.foods[0].seen')
    key('Space')
    expect(goal).to_contain_text('far sweet')
    assert not p.evaluate('debugGame().foods[17].seen')
    record('past-peach')
    key('Space')
    wait('a.load==="sugar"')
    key('Space')
    expect(goal).to_contain_text('4 workers, 10 sugar and 2 protein')
    record('first-plum')
    # Take over and let the first delivery finish. 02 can learn the run
    # without the original worker being forced to return to it.
    key('t')
    key('Space')
    wait('s.stats.delivered===1')
    key('e')
    wait('!a.inside&&a.task==="idle"')
    key('Space')
    expect(goal).to_contain_text('Teach your plum trail')
    goal.click()
    expect(goal).to_contain_text('Pick a savory scent northwest')
    record('northwest')
    p.locator('#opening [data-act="orders"]').click()
    p.locator('#panel [data-act="repeat:17"]').click()
    key('x');key('x')
    key('Space')
    wait('s.border.ours?.strength===3 && !a.inside && window.chips["3/3 · Brood"]?.[0]<1250')
    key('Space')
    record('marks')
    label('3/3 · Brood')
    expect(p.locator('#panel')).to_contain_text('Inside the nest')
    assert p.evaluate('!debugWorld().trips.length && debugGame().firstTrip.source===17')
    assert not errors,errors
    print('PASS scent order, interruption, handoff and three returned marks')

if __name__=='__main__':
    with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),timeout=120000)
        page=browser.new_page(viewport={'width':1366,'height':768})
        try:play(page,origin+'/Ants-of-Earth.html')
        except Exception:
            print(page.locator('body').inner_text()[:1300],flush=True)
            if len(sys.argv)>1:page.screenshot(path=Path(sys.argv[1])/'failed.jpg')
            raise
        finally:browser.close()
