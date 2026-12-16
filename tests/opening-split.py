"""Teach Peach through the visible fork, then leave on this run or the next one."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from browser_server import game_origin
from playwright.sync_api import expect,sync_playwright

def play(browser,url,shots,keep):
    p=browser.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    # Observe only the last paint of the surface. Use the label centers
    # instead of the coordinates of any undiscovered food.
    p.add_init_script("""window.chips={}
        const draw=CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...more){
            if(this.canvas.id==='game'){
                if(text==='Nest')window.chips={}
                const pos=new DOMPoint(x,y).matrixTransform(this.getTransform())
                window.chips[text]=[pos.x/devicePixelRatio,pos.y/devicePixelRatio]
            }
            return draw.call(this,text,x,y,...more)
        }""")
    p.goto(url)
    goal=p.locator('#goal')
    key=p.keyboard.press
    def pause():
        key('Space')
        p.wait_for_selector('#pauseLabel')
    def click(label):
        x,y=p.evaluate('label=>chips[label]',label)
        assert p.evaluate("([x,y])=>document.elementFromPoint(x,y).id==='game'",[x,y])
        p.mouse.click(x,y)
    def shot(name):
        if shots:p.screenshot(path=shots/(name+'.png'))
    def until(expr):
        p.wait_for_function('()=>{const s=debugGame(), a=s.ants[0];return '+expr+'}')
    try:
        until('s.tick>0 && Object.keys(chips).some(t=>/sweet scent/i.test(t))')
        first=p.evaluate("""Object.keys(chips).find(t=>/near sweet scent/i.test(t))""")
        assert first, p.evaluate('Object.keys(chips)')
        click(first)
        until('a.haul?.source===0')
        key('x')
        key('x')
        expect(goal).to_have_attribute('data-act','teachTurn:0:1',timeout=90000)
        pause()
        until("chips['01 · Seek protein'] && chips['02 · Teach Peach']")
        assert p.evaluate('!debugGame().foods[1].seen && debugGame().stats.delivered===2')
        expect(goal.locator('small')).to_have_css('background-color','rgb(255, 213, 129)')
        expect(goal).to_contain_text('Skip the next +2 sugar')
        shot('fork')
        if keep:
            p.set_viewport_size({'width':1024,'height':640})
            until("chips['01 · Seek protein']?.[0]<460&&chips['02 · Teach Peach']?.[0]<770")
            assert p.locator('#toast').evaluate("el=>getComputedStyle(el).top==='88px'")
            shot('compact')
            click('02 · Teach Peach')
            until('s.firstTrip?.repeat&&s.firstTrip.source===0&&a.haul.source===0')
            expect(goal).to_have_attribute('data-act','mealScent:1')
            key('Space')
            until("a.load==='sugar'")
            pause()
            shot('third')
            key('y')
            follow=p.locator('#panel').get_by_role('button',name='Follow northwest')
            expect(follow).to_be_visible()
            follow.focus()
            key('Enter')
            until("a.load==='sugar'&&a.afterDrop?.scentId===1")
            print('Kept third load. Queued northwest with Enter.',flush=True)
        else:
            click('01 · Seek protein')
        until('s.firstTrip?.source===0&&s.firstTrip.repeat&&(a.haul?.source===1||a.afterDrop?.scentId===1)')
        key('Space')
        until("a.load==='protein'")
        assert p.evaluate('debugGame().stats.delivered')==(3 if keep else 2)
        key('n')
        key('k')
        until('s.stats.fed>=1&&s.rooms===1')
        pause()
        print('Taught Peach, started Moth, fed and dug',p.evaluate('''()=>{
            const s=debugGame()
            return [s.time,s.stats.delivered,s.sugar,s.firstTrip.name,s.ants[0].haul.source]
        }'''),flush=True)
        assert p.evaluate('debugGame().firstTrip.source===0&&debugGame().ants[0].haul.source===1')
        assert not errors, errors
    except Exception:
        print(errors,p.evaluate('Object.keys(chips)'),goal.inner_text(),flush=True)
        shot('failed')
        raise
    finally:
        p.close()

if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--shots',type=Path)
    args=parser.parse_args()
    if args.shots:args.shots.mkdir(exist_ok=True,parents=True)
    with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),timeout=120000)
        for keep in (True,False):play(browser,origin+'/Ants-of-Earth.html',args.shots,keep)
        browser.close()
