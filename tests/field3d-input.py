"""Measure event-to-render latency in the actual bundle, with a test-only GPU fence."""
from pathlib import Path
from shutil import which
from statistics import median
from playwright.sync_api import sync_playwright,expect
import argparse
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=Path(__file__).resolve().parents[1]/'dist')
parser.add_argument('--compare',type=Path)
parser.add_argument('--samples',type=int,default=8)
parser.add_argument('--phone',action='store_true')
args=parser.parse_args()
def measure(browser,folder):
    viewport={'width':390,'height':844} if args.phone else {'width':1280,'height':720}
    p=browser.new_page(viewport=viewport,has_touch=args.phone,is_mobile=args.phone)
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('http://localhost/',lambda r:r.fulfill(body=(folder/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    p.add_init_script("""(()=>{
      const raf=window.requestAnimationFrame.bind(window)
      window.times=[]
      window.frames=0
      const player=()=>debugGame().ants.find(a=>a.id===debugGame().player)
      let key
      addEventListener('keydown',e=>{
        if(e.key==='d'||e.key==='a')key={start:e.timeStamp,x:player().x,sign:e.key==='d'?1:-1}
      },true)
      const clear=WebGL2RenderingContext.prototype.clear
      WebGL2RenderingContext.prototype.clear=function(mask){
        if(this.canvas.id==='field3d')frames++
        return clear.call(this,mask)
      }
      window.requestAnimationFrame=f=>raf(t=>{
        const count=frames
        f(t)
        if(count===frames||!key||(player().x-key.x)*key.sign<1)return
        const gl=document.getElementById('field3d').getContext('webgl2')
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        times.push(performance.now()-key.start)
        key=null
      })
    })()""")
    p.goto('http://localhost/')
    if args.phone:
        p.locator('#clock [data-act=menu]').tap()
        p.locator('[data-act=showAll]').tap()
        p.locator('[data-act=lens]').tap()
    else:
        from earned_tools import show_all
        show_all(p)
        p.keyboard.press('m')
    canvas=p.locator('#field3d')
    if not canvas.is_visible():
        toggle=p.locator('[data-film=mode]')
        if args.phone:toggle.tap()
        else:toggle.click()
    expect(canvas).to_be_visible(timeout=90000)
    p.wait_for_function('frames>8')
    for i in range(args.samples):
        key='da'[i%2]
        p.keyboard.down(key)
        p.wait_for_function('n=>times.length>n',arg=i)
        p.keyboard.up(key)
        p.wait_for_timeout(120)
    data=p.evaluate('times')
    print(folder,viewport,'median ms',round(median(data),1),[round(t) for t in data],flush=True)
    assert not errors,errors
    p.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    if args.compare:measure(browser,args.compare)
    measure(browser,args.dist)
    browser.close()
