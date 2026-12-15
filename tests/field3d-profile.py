"""Diagnostic costs on a controlled software renderer. Includes GPU fence.
Run after npm ci. No instrumentation is shipped with the game.
"""
from pathlib import Path
from shutil import which
from subprocess import run
from playwright.sync_api import sync_playwright
import argparse

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--source',type=Path,default=root/'src/field3d.js')
parser.add_argument('--samples',type=int,default=14)
args=parser.parse_args()
source=args.source.read_text().replace('  r.renderer.render(r.scene,r.camera)', '''
  if (globalThis.profiling) {
    const start=performance.now()
    r.renderer.render(r.scene,r.camera)
    const submit=performance.now()
    const gl=r.renderer.getContext()
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    const {calls,triangles}=r.renderer.info.render
    const end=performance.now()
    globalThis.result={calls,triangles,prepare:start-globalThis.originMs,
      submit:submit-start,wait:end-submit,total:end-globalThis.originMs}
  } else r.renderer.render(r.scene,r.camera)''')
source+="""
export {createGame,worker as sister,step,command} from './sim.js'
"""
bundle=run([root/'node_modules/.bin/esbuild','--bundle','--global-name=field'],cwd=root/'src',
           text=True,capture_output=True,check=True,input=source).stdout
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':960,'height':540})
    page.set_content('<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas>')
    page.add_script_tag(content=bundle)
    page.evaluate('''()=>{
        window.c=document.querySelector('canvas')
        window.profiling=true
        window.s=field.createGame(42)
        field.command(s,{type:'move',x:1490,y:1050})
        window.tick=(still=false)=>{
          for(let i=0;i<2;i++)field.step(s)
          window.originMs=performance.now()
          if(!field.field3D(c,s,1/15,new Set(),true,still))throw Error('GL failed')
          return result
        }
        tick();tick()
    }''')
    for title in ['single','colony','still']:
        if title=='colony':
            page.evaluate('''()=>{
              for(let i=0;i<24;i++){
                const a=field.sister(s)
                Object.assign(a,{x:s.ants[0].x+220*Math.cos(i*2.4),y:s.ants[0].y+215*Math.sin(i*2.4),inside:false,auto:false})
              }
            }''')
        data=page.evaluate('''([n,still])=>{
          tick(still);tick(still)
          const data=Array.from({length:n},()=>tick(still))
          const median=k=>data.map(d=>d[k]).sort((a,b)=>a-b)[Math.floor(n/2)]
          const stats={size:c.width+'x'+c.height}
          for(const k of Object.keys(result))stats[k]=Math.round(median(k)*100)/100
          return stats
        }''',[args.samples,title=='still'])
        print(title,data,flush=True)
    browser.close()
