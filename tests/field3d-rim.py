"""Return with a peach or follow a taught bend through the 3D lens.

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
parser.add_argument('--handoff',action='store_true',help='Follow 02 around the bend and test Q in the lens')
parser.add_argument('--compare',type=Path,help='Directory containing a previous Ants-of-Earth.html')
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
save=check_output(['node','--input-type=module','-e',"""
import {createGame,command,step} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {chooseTrip} from './src/first-trip.js'
import {recordHistory} from './src/history.js'
import {dump} from './src/save.js'
const s=createGame(42),w=campaign(s),f=s.foods[0],handoff=process.argv[1]==='handoff'
function next(){step(s);if(handoff)recordHistory(s);advance(w,1/30)}
function drive(dx,dy,n){for(let i=0;i<n;i++){command(s,{type:'drive',dx,dy});next()}}
if(handoff){
  drive(0,-1,62)
  drive(1,0,55)
}else command(s,{type:'move',x:f.x,y:f.y})
while(!f.seen&&s.tick<200)next()
command(s,{type:'food',id:0})
if(handoff){
  while(!s.ants[0].career.delivered&&s.tick<1000)next()
  chooseTrip(s,0,true)
  if(!s.firstTrip?.repeat)throw Error('Route unavailable')
  command(s,{type:'exit'})
  while(s.tick<5398)next()
}else{
  while(s.tick<285)next()
  if(s.ants[0].load!=='sugar')throw Error('No fruit')
}
delete w.nodes[0].sim
console.log(dump({s,realm:w,muted:true,scents:true}))
""","handoff" if args.handoff else "rim"],cwd=root,text=True)
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}

def click(p,key):
    b=p.locator(f'#documentary [data-film={key}]').bounding_box()
    p.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)

def snap(p,label,state,suffix=''):
    if args.screenshots:
        p.screenshot(path=args.screenshots/f'{label}-t{state["tick"]}{suffix}.png')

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
        const s=debugGame(),a=s.ants.find(b=>b.id===s.player)
        return {ms:real()-start,draws,triangles,tick:s.tick,task:a.task,x:a.x,y:a.y,load:a.load,
          worker:a.number,stored:a.haul?.loads,delivered:a.career.delivered,inside:a.inside,w:canvas?.width}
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
        click(p,'mode')
        advance()
        advance()
    assert p.locator('#field3d').is_visible(),errors
    if args.handoff:
        p.keyboard.press('Space')
        advance(2)
        p.keyboard.press('Space')
        click(p,'next')
        state=advance()
        assert state['tick']==5400 and state['worker']==2 and state['task']=='forage',state
    else:assert p.evaluate("debugGame().tick===285")
    return p,advance,errors

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'],timeout=120000)
    runs={}
    if args.compare:runs['before']=view(browser,args.compare)
    runs['after']=view(browser,root/'dist')
    samples={key:[] for key in runs}
    # Compare two-tick frames at the bend and the rim. Walk longer
    # stretches between inspections without changing simulation speed.
    steps=[6]*8+[2]*24+[6]*25 if args.handoff else [2]*14
    tick=5400 if args.handoff else 285
    for i,dt in enumerate(steps):
        tick+=dt
        previous=None
        for label in (reversed(runs) if i%2 else runs):
            p,advance,errors=runs[label]
            if i==0:p.keyboard.press('Space')
            state=advance(dt)
            sample=[state.pop(k) for k in ['ms','draws','triangles']]
            if dt==2:samples[label].append(sample)
            assert state['tick']==tick,state
            if args.handoff:
                assert state['worker']==2 and state.get('stored')==0,state
                assert state['task']==('home' if tick>5640 else 'forage'),state
                if tick==5460:assert abs(state['x']-1150)<1 and state['y']<1070,state
                if tick==5556:assert state['x']>1270 and state['y']<1000,state
            else:assert state['load']=='sugar',state
            if previous:assert state==previous,(state,previous)
            if tick in (293,307,5442,5484,5526,5646):snap(p,label,state)
            if tick in (291,303,311,5406,5460,5490,5556):
                p.keyboard.press('Space')
                still=advance()
                assert still['tick']==tick
                snap(p,label,still)
                if tick==5460:
                    if label=='after':
                        # A preference-only check while the simulation is frozen.
                        p.keyboard.press('q')
                        off=advance()
                        assert p.locator('#field3d').is_visible()
                        assert off['draws']==still['draws'] and 0<still['triangles']-off['triangles']<=128,(off,still)
                        snap(p,label,off,'-off')
                        p.keyboard.press('q')
                        assert advance()['triangles']==still['triangles']
                    click(p,'trail')
                    turn=advance()
                    assert turn['tick']==tick and turn['worker']==2
                    snap(p,label,turn,'-trail')
                p.keyboard.press('Space')
                print(label,state,flush=True)
            previous=state
            assert not errors,errors
    for label,(p,advance,errors) in runs.items():
        times,draws,triangles=zip(*samples[label])
        assert min(draws)>0 and min(triangles)>0
        print(label,'median synchronized ms',round(median(times),2),'samples',len(times),
              'draws',median(draws),'median triangles',median(triangles),'peak',max(triangles),flush=True)
        if args.handoff:
            # Take the preference back to the yard with the same fruit.
            if label=='after':p.keyboard.press('q')
            assert advance()['load']=='sugar' and p.locator('#field3d').is_visible()
            p.keyboard.press('Escape')
            advance()
            assert not p.locator('#documentary').is_visible()
            button=p.locator('#dock [data-act=scents]')
            if label=='after':
                assert 'active' not in button.get_attribute('class')
                p.keyboard.press('q')
            advance()
            assert 'active' in button.get_attribute('class')
        else:
            # Turn back a step at the threshold, then let Home finish.
            x=p.evaluate('debugGame().ants[0].x')
            p.keyboard.down('d')
            state=advance(5)
            p.keyboard.up('d')
            assert state['x']>x+3 and not state['inside'] and state['load']=='sugar',state
            p.keyboard.press('h')
        for _ in range(60):
            state=advance(6)
            if state['delivered']:break
        assert state['inside'] and state['delivered']==1 and not state['load'],state
        if args.handoff:assert state.get('stored')==1,state
        else:
            p.keyboard.press('Escape')
            advance()
            assert not p.locator('#documentary').is_visible()
        assert not errors,errors
        print(label,'delivered',state,flush=True)
        p.close()
    browser.close()
