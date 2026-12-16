"""Worker and food hits during the first return. Optionally check an earned clash.

npm run build
node tests/clash-run.js /tmp/approach.json
python3 tests/worker-pointer.py --approach /tmp/approach.json --screens /tmp/pointer
"""
import argparse
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from earned_tools import show_all
from browser_server import game_origin

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--screens',type=Path)
parser.add_argument('--approach',type=Path)
args=parser.parse_args()
if args.screens:args.screens.mkdir(parents=True,exist_ok=True)

# Deterministic browser frames, including a long pause with no game ticks.
clock="""(()=>{
  let now=0,id=0
  const queue=new Map()
  window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
  window.cancelAnimationFrame=id=>queue.delete(id)
  Object.defineProperty(performance,'now',{value:()=>now})
  window.frame=(ms=200)=>{
    now+=ms
    for(const [i,f] of [...queue])if(queue.delete(i))f(now)
  }
})()"""

def review(browser,origin,width,height,approach=None):
    state=None
    if approach:
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[
            {'name':'ants-of-earth.1','value':approach.read_text()}]}]}
    p=browser.new_page(viewport={'width':width,'height':height},storage_state=state)
    p.set_default_timeout(90000)
    p.add_init_script(clock)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'/Ants-of-Earth.html')
    def frame(ms=200):p.evaluate("ms=>frame(ms)",ms)
    def key(k):
        p.keyboard.press(k)
        frame()
    def click(x,y):
        p.mouse.click(x,y)
        frame()
    def snap(name):
        if args.screens:p.screenshot(path=args.screens/f'{name}-{width}.jpg',quality=90)
    def wait(condition,count=100):
        assert p.evaluate("""()=>{
          for(let i=0;i<%d;i++){
            frame()
            const s=debugGame(), a=s.ants.find(b=>b.id===s.player)
            if(%s)return true
          }return false
        }"""%(count,condition)),condition
    def xy(expression):
        pt=p.evaluate('worldToScreen('+expression+')')
        return pt['x'],pt['y']
    try:
        frame()
        if approach:
            key('Space')
            wait('s.clash && !document.querySelector("#birth").hidden')
            key('Space')
            review=p.locator('#birth [data-act="groupPanel"]')
            assert review.is_visible()
            before=p.evaluate('debugGame().tick')
            frame(25000)
            assert review.is_visible() and p.evaluate('debugGame().tick')==before
            snap('review')
            key('p')
            assert 'Both sides broke contact' in p.locator('#panel').inner_text()
            key('Escape')
            assert p.locator('#pauseLabel').is_visible()
            print('PASS paused review and keyboard shortcut',flush=True)
            return
        key('Space')
        pause=p.locator('#pauseLabel').bounding_box()
        assert pause['y']+pause['height']<=74,pause
        click(*xy('debugGame().foods[0]'))
        key('Space')
        wait('a.load==="sugar" && Math.hypot(a.x-s.foods[0].x,a.y-s.foods[0].y)>22')
        key('Space')
        def worker():
            return xy('debugGame().ants[0]')
        def peach():
            return xy('debugGame().foods[0]')
        def repeating():
            return p.evaluate('debugGame().ants[0].haul?.source===0')
        assert repeating()
        click(*worker())
        assert repeating()
        assert 'second worker' in p.locator('#toast').inner_text()
        snap('locked')
        show_all(p)
        frame()
        click(*worker())
        assert 'Worker 01' in p.locator('#panel').inner_text()
        assert repeating()
        snap('inspect')
        key('Escape')
        click(*peach())
        assert not repeating()
        click(*peach())
        assert repeating()
        key('Space')
        wait("a.inside&&a.load")
        key('k')
        wait("s.rooms===1")
        key('Space')
        snap('dig')
        print('PASS',width,'body, locked and open inspector, peach toggles, delivery and dig',flush=True)
    except Exception:
        print(errors,p.locator('body').inner_text()[:620],flush=True)
        snap('failure')
        raise
    finally:
        p.close()
        assert not errors,errors

with game_origin(root/'dist') as url, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
    for width,height in [(1024,720),(1366,768)]:review(browser,url,width,height)
    if args.approach:review(browser,url,1366,768,args.approach)
    browser.close()
