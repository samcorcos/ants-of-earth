"""Desktop Repeat. Run python tests/desktop-repeat.py [--screens /tmp/routes] after build.

Only keyboard and mouse input affect the simulation. The fresh journey starts
from the page itself. The late-game fixture is earned by src/mature.js.
"""
from earned_tools import show_all
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright
import argparse

root=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser()
args.add_argument('--screens',type=Path)
args.add_argument('--dist',type=Path,default=root/'dist')
args=args.parse_args()
if args.screens:args.screens.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
state=check_output(['node','--input-type=module','-e',
  "import {mature} from './src/mature.js';console.log(JSON.stringify(mature()))"],cwd=root,text=True)
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':state}]}]}
clock="""(()=>{
 let now=0,id=0
 const queue=new Map()
 window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
 window.cancelAnimationFrame=id=>queue.delete(id)
 Object.defineProperty(performance,'now',{value:()=>now})
 window.frame=()=>{
    now+=200
    for(const [i,f] of [...queue])if(queue.delete(i))f(now)
 }
})()"""

def run(browser,w,h):
    errors=[]
    def start(mature=False):
        p=browser.new_page(viewport={'width':w,'height':h},storage_state=storage if mature else None)
        p.add_init_script(clock)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(path=(args.dist/'index.html').resolve()))
        p.goto(origin+'/')
        p.evaluate('frame()')
        if not mature:show_all(p)
        return p

    def shot(label):
        if args.screens:p.screenshot(path=args.screens/f'{w}-{label}.jpg',quality=93)

    def wait(condition,frames=100):
        finished=p.evaluate("""()=>{for(let i=0;i<%d;i++){
          frame()
          const s=debugGame(),a=s.ants.find(a=>a.id===s.player)
          if(%s)return true
        }return false}"""%(frames,condition))
        assert finished,condition

    def click(action,shift=False):
        b=p.locator('#panel [data-act="'+action+'"]').first
        box=b.evaluate("""e=>{
           e.scrollIntoView({block:'nearest'})
           const r=e.getBoundingClientRect()
           const x=r.x+r.width/2,y=r.y+r.height/2
           return e.contains(document.elementFromPoint(x,y))?[x,y]:null
        }""")
        assert box,action+' clipped'
        if shift:p.keyboard.down('Shift')
        p.mouse.click(*box)
        if shift:p.keyboard.up('Shift')
        p.evaluate('frame()')

    def orders():
        p.keyboard.press('o')
        p.evaluate('frame()')
        assert p.locator('#atlas').is_visible()
        assert p.evaluate('["panel","sites"].every(id=>{let e=document.getElementById(id);return e.scrollWidth<=e.clientWidth+1})')

    def food(shift=False):
        x,y=p.evaluate("""()=>{const pt=worldToScreen(debugGame().foods[0]);return [pt.x,pt.y]}""")
        if shift:p.keyboard.down('Shift')
        p.mouse.click(x,y)
        if shift:p.keyboard.up('Shift')
        p.evaluate('frame()')

    p=start()
    orders()
    assert not p.locator('[data-repeat^="repeat:"]').count()
    shot('fresh')
    p.keyboard.press('Escape')
    food(shift=True)
    wait('a.load==="sugar"&&!a.haul')
    # Click the actual peach, not its label, while returning with a full crop.
    food()
    assert p.evaluate('debugGame().ants[0].haul?.source===0'), 'Loaded click missed peach'
    food()
    assert p.evaluate('!debugGame().ants[0].haul && debugGame().ants[0].load==="sugar"')
    food()
    wait('a.haul?.loads===1')
    orders()
    shot('first')
    assert '1 load stored' in p.locator('#panel').inner_text()
    click('watch:0')
    wait('a.haul?.loads===2',150)
    orders()
    click('releaseHaul:0')
    assert p.evaluate('debugGame().lastHaul?.loads===2&&!debugGame().ants[0].haul')
    assert not errors,errors
    p.close()

    p=start(True)
    orders()
    shot('mature')
    assert p.locator('[data-site="2"][data-repeat^="repeat:"]').count()==0
    source=p.evaluate('''debugGame().foods.find(f=>f.seen&&f.amount&&!f.heavy&&!(f.alarm>debugGame().time)).id''')
    click('go:'+str(source),shift=True)
    assert p.evaluate('debugGame().ants[0].haul?.source')==source
    orders()
    assert not p.locator(f'[data-repeat="repeat:{source}"]').count()
    shot('active')
    click('workers')
    other=p.evaluate('debugGame().ants.find(a=>!a.rival&&a.id!==0).id')
    click('watch:'+str(other))
    assert p.evaluate('debugGame().player')==other
    orders()
    click('watch:0')
    assert p.evaluate('debugGame().player===0&&debugGame().ants[0].haul?.source')==source
    orders()
    click('workers')
    click('watch:'+str(other))
    orders()
    click('releaseHaul:0')
    assert p.evaluate('debugGame().player')==other
    assert p.evaluate('!debugGame().ants[0].haul&&debugGame().lastHaul.reason==="Released"')
    assert 'Worker 01 · Repeat off' in p.locator('#toast').inner_text()
    shot('released')
    assert not errors,errors
    p.close()
    print(f'PASS · {w}×{h}, fresh and mature, two deposits, Follow and remote Release')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
    for w,h in [(1024,720),(1440,900)]:run(browser,w,h)
    browser.close()
