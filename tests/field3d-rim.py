"""Return with a peach through the 3D lens in the built client.

A controlled display clock reproduces the same footsteps in both builds.
The probe counts draw calls and waits for one GPU pixel. Each page has its own
copy of an earned colony, and all actions use mouse and keyboard controls.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import check_output
from statistics import median
from playwright.sync_api import sync_playwright

from earned_tools import show_all

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser(description=__doc__)
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--compare',type=Path,help='Directory containing a previous Ants-of-Earth.html')
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
save=check_output(['node','--input-type=module','-e',"""
import {createGame,command,step} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
const s=createGame(42),w=campaign(s),f=s.foods[0]
command(s,{type:'move',x:f.x,y:f.y})
function next(){step(s);advance(w,1/30)}
while(!f.seen&&s.tick<200)next()
command(s,{type:'food',id:0})
while(s.tick<285)next()
if(s.ants[0].load!=='sugar')throw Error('No fruit')
delete w.nodes[0].sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""],cwd=root,text=True)
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}

def view(browser,folder):
    p=browser.new_page(viewport={'width':1280,'height':720},storage_state=storage)
    p.set_default_timeout(180000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.route(origin+'/',lambda r:r.fulfill(body=(folder/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    p.add_init_script("""(()=>{
      let t=100,n=0,q=new Map
      const real=performance.now.bind(performance)
      let draws=0,triangles=0
      const proto=WebGL2RenderingContext.prototype
      for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
        const draw=proto[key]
        proto[key]=function(...args){
          if(this.canvas.id==='field3d'&&args[0]===this.TRIANGLES){
            draws++
            triangles+=args[key.includes('Elements')?1:2]/3*(key.endsWith('Instanced')?args.at(-1):1)
          }
          return draw.apply(this,args)
        }
      }
      window.requestAnimationFrame=f=>{q.set(++n,f);return n}
      window.cancelAnimationFrame=id=>q.delete(id)
      Object.defineProperty(performance,'now',{value:()=>t})
      window.stepFrame=(ticks=1)=>{
        t+=1000*ticks/30+.001
        draws=triangles=0
        const start=real()
        for(const [id,f] of [...q])if(q.delete(id))f(t)
        const canvas=document.getElementById('field3d')
        if(canvas&&!canvas.hidden){
          const gl=canvas.getContext('webgl2')
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        const s=debugGame(),a=s.ants[0]
        return {ms:real()-start,draws,triangles,tick:s.tick,task:a.task,x:a.x,y:a.y,load:a.load,
          delivered:a.career.delivered,inside:a.inside,w:canvas?.width}
      }
    })()""")
    p.goto(origin+'/')
    def advance(ticks=1):
        return p.evaluate('n=>stepFrame(n)',ticks)
    advance()
    show_all(p)
    p.keyboard.press('m')
    advance()
    if not p.locator('#field3d').is_visible():
        b=p.locator('#documentary [data-film=mode]').bounding_box()
        p.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
        advance()
        advance()
    assert p.locator('#field3d').is_visible(),errors
    assert p.evaluate("debugGame().tick===285")
    return p,advance,errors

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],timeout=120000)
    runs={}
    if args.compare:runs['before']=view(browser,args.compare)
    runs['after']=view(browser,root/'dist')
    def snap(p,label,state):
        if args.screenshots:
            p.screenshot(path=args.screenshots/f'{label}-t{state["tick"]}.png')
    samples={key:[] for key in runs}
    for i in range(14):
        previous=None
        for label in (reversed(runs) if i%2 else runs):
            p,advance,errors=runs[label]
            if i==0:p.keyboard.press('Space')
            state=advance(2)
            samples[label].append([state.pop(k) for k in ['ms','draws','triangles']])
            assert state['tick']==287+2*i and state['load']=='sugar',state
            if previous:assert state==previous,(state,previous)
            if state['tick'] in (293,307):snap(p,label,state)
            if state['tick'] in (291,303,311):
                p.keyboard.press('Space')
                still=advance()
                assert still['tick']==state['tick']
                snap(p,label,still)
                p.keyboard.press('Space')
                print(label,state,flush=True)
            previous=state
            assert not errors,errors
    for label,(p,advance,errors) in runs.items():
        times,draws,triangles=zip(*samples[label])
        assert min(draws)>0 and min(triangles)>0
        print(label,'median synchronized ms',round(median(times),2),'samples',len(times),
              'draws',median(draws),'median triangles',median(triangles),'peak',max(triangles),flush=True)
        # Turn back a step at the threshold. Keep the peach while steering,
        # then let Home put the same load into storage exactly once.
        x=p.evaluate('debugGame().ants[0].x')
        p.keyboard.down('d')
        state=advance(5)
        p.keyboard.up('d')
        assert state['x']>x+3 and not state['inside'] and state['load']=='sugar',state
        p.keyboard.press('h')
        for _ in range(8):
            state=advance(6)
            if state['inside']:break
        assert state['inside'],state
        for _ in range(45):
            state=advance(6)
            if state['delivered']:break
        assert state['delivered']==1 and not state['load'],state
        p.keyboard.press('Escape')
        advance()
        assert not p.locator('#documentary').is_visible()
        assert not errors,errors
        print(label,'delivered',state,flush=True)
        p.close()
    browser.close()
