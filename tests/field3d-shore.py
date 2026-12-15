"""Reproduce two real Natoma hauls and sample visibility through software GL."""
from pathlib import Path
from shutil import which
from subprocess import run
from playwright.sync_api import sync_playwright
import argparse

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--source',type=Path,default=root/'src/field3d.js')
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--north',action='store_true',help='Test fixed camera instead')
parser.add_argument('--compare',type=Path,help='Paired reference field3d.js')
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
def build(path,alias):
    source=path.read_text().replace('  r.renderer.render(r.scene,r.camera)', '''
  r.renderer.render(r.scene,r.camera)
  const gl=r.renderer.getContext()
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  const {triangles}=r.renderer.info.render
  const first=a.path.find(q=>Math.hypot(a.x-q.x,a.y-q.y)>1)
  const d=first&&Math.hypot(a.x-first.x,a.y-first.y)
  const q=d>=120?v(a.x+120*(first.x-a.x)/d,1,a.y+120*(first.y-a.y)/d).project(r.camera):null
  globalThis.result={triangles,elapsed:performance.now()-originMs,
    visible:q&&Math.abs(q.x)<1&&Math.abs(q.y)<1&&q.z<1&&q.z>-1}
''')
    source+="""
export {createGame,step,command} from './sim.js'
export {lakeSeed} from './natoma.js'
export {shorePlan} from './shore-plan.js'
"""
    return run([root/'node_modules/.bin/esbuild','--bundle','--global-name='+alias],cwd=root/'src',
           text=True,capture_output=True,check=True,input=source).stdout
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':960,'height':540})
    page.set_content('<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas>')
    page.add_script_tag(content=build(args.source,'field'))
    if args.compare:
        page.add_script_tag(content=build(args.compare,'reference'))
    page.evaluate('''trail=>{
        window.c=document.querySelector('canvas')
        const second=c.cloneNode()
        window.reset=detour=>{
          window.s=field.createGame(field.lakeSeed,'natoma')
          field.command(s,{type:'move',...field.shorePlan(s).scout})
          while(!s.foods[10].seen)field.step(s)
          field.command(s,{type:'trail',id:10,points:detour?field.shorePlan(s).bridge.waypoints:[]})
          field.command(s,{type:'food',id:10})
        }
        window.tick=(tick,still=false,baseline=false)=>{
          while(s.tick<tick)field.step(s)
          const before=JSON.stringify(s)
          window.originMs=performance.now()
          const lib=baseline?reference:field
          if(!lib.field3D(baseline?second:c,s,1/10,new Set(),true,still,!baseline&&trail))throw Error('GL failed')
          if(before!==JSON.stringify(s))throw Error('View mutated worker')
          return result
        }
    }''',not args.north)
    for name,frames in [('direct',[790,1140,1500,1650]),('tip',[970,1058,1160,1350])]:
        page.evaluate('reset('+('true' if name=='tip' else 'false')+')')
        if args.screenshots:
            for frame in frames:
                page.evaluate('tick('+str(frame)+',true)')
                page.screenshot(path=args.screenshots/(name+'-'+str(frame)+'.jpg'))
        result=page.evaluate('''tip=>{
          reset(tip)
          const samples=window.reference?{north:[],current:[]}:{current:[]}
          // A 10 Hz display at 4× speed advances 12 simulation ticks per frame.
          // Alternate submission order to reduce scheduling bias on shared CPUs.
          let order=Object.keys(samples)
          for(let i=tip?810:745;i<(tip?1415:1725);i+=12){
            for(const key of order.reverse())samples[key].push(tick(i,false,key==='north'))
          }
          while(!s.stats.delivered&&s.time<80)field.step(s)
          if(!s.stats.delivered)throw Error('Failed return')
          const stats={seconds:s.time}
          for(const [key,data] of Object.entries(samples)){
            const rows=data.slice(1),valid=rows.filter(r=>r.visible!==null)
            const median=k=>rows.map(d=>d[k]).sort((a,b)=>a-b)[Math.floor(rows.length/2)]
            stats[key]={ms:median('elapsed'),triangles:median('triangles'),
              visible:valid.filter(r=>r.visible).length,total:valid.length}
          }
          return stats
        }''',name=='tip')
        print(name,result,flush=True)
        if not args.north:
            stats=result['current']
            assert stats['visible'] >= .8*stats['total']>0
    browser.close()
