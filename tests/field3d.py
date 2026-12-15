"""Exercise the perspective camera against real sim ticks, also on software GL.

Run python tests/field3d.py after npm ci, with Chromium and Playwright available.
"""
import argparse
from pathlib import Path
from shutil import which
from subprocess import run

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
bundle = run([root / 'node_modules/.bin/esbuild', '--bundle', '--global-name=field'],
             cwd=root, text=True, capture_output=True, check=True,
             input="""
export {field3D} from './src/field3d.js'
export {arriveParty,withdrawParty} from './src/incursion.js'
export {prepareHabitat} from './src/ecology.js'
export {createGame, step, command} from './src/sim.js'
""").stdout
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=[])
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: print(m.text))
    page.set_content('<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas>')
    page.add_script_tag(content=bundle)
    page.evaluate("""()=>{
        window.s=field.createGame(42)
        window.c=document.querySelector('canvas')
        window.frame=(dt=1/30)=> {
          const before=JSON.stringify(s)
          const ok=field.field3D(c,s,dt,new Set())
          if (before!==JSON.stringify(s)) throw Error('Perspective view mutated simulation')
          return ok
        }
    }""")

    def draw(name):
        assert page.evaluate("frame()"), 'WebGL2 rendering failed'
        if args.screenshots:
            page.screenshot(path=args.screenshots / (name + '.png'))

    draw('start')
    page.evaluate("""()=>{
        const peach=s.foods[0]
        field.command(s,{type:'move',x:peach.x,y:peach.y})
        for(let i=0;i<900&&!peach.seen;i++)field.step(s)
        field.command(s,{type:'food',id:peach.id})
        for(let i=0;i<900&&Math.hypot(peach.x-s.ants[0].x,peach.y-s.ants[0].y)>57;i++)field.step(s)
    }""")
    draw('peach')
    page.evaluate("""()=>{
        for(let i=0;i<900&&!s.ants[0].load;i++)field.step(s)
        if(!s.ants[0].load)throw Error('Crop not collected')
        for(let j=0;j<18;j++){
            for(let i=0;i<3;i++)field.step(s)
            if(!frame())throw Error('Frame failed')
        }
    }""")
    draw('carrying')
    assert page.evaluate('c.width===960'), 'Normal mode should keep native resolution'
    page.evaluate('''()=>{
        for(let i=0;i<16;i++)if(!frame(.1))throw Error('Slow frames failed')
        if(c.width>600||Math.abs(c.width/c.height-16/9)>.01)throw Error('Adaptive resize failed')
        s.shaft={x:s.home.x+360,y:s.home.y+40}
        Object.assign(s.ants[0],s.shaft)
        s.time+=2
    }''')
    draw('second-shaft')
    page.evaluate("""()=>{
        window.party={}
        field.arriveParty(s,party)
        Object.assign(s.ants[0],{x:s.shaft.x,y:s.shaft.y+70})
        s.time+=2
    }""")
    draw('incursion')
    page.evaluate("""()=>{
        field.withdrawParty(s,party)
        field.prepareHabitat(s,'coast')
        s.ants[0].load=null
        // Sample a patch of ground just beyond the right antenna. Monterey
        // has a narrow inlet north of the old straight-line shore and dry
        // ground south of that line at the opposite headland.
        window.patch=(x,y,age)=>{
            Object.assign(s.ants[0],{x:x-24,y:y+8})
            s.ecology.age=age
            s.time+=2
            if(!frame())throw Error('Shore failed to draw')
            const gl=c.getContext('webgl2'), pixels=new Uint8Array(4*8*8)
            gl.readPixels(c.width/2+c.height*.272-4,c.height*.47-4,8,8,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
            let blue=0
            for(let i=0;i<pixels.length;i+=4)blue+=pixels[i+2]-pixels[i]
            return blue/64
        }
    }""")
    low = page.evaluate('patch(1152,1295,20)')
    draw('low-tide')
    high = page.evaluate('patch(1152,1295,100)')
    draw('high-tide')
    headland = page.evaluate('patch(2830,1410,100)')
    assert high > low + 35 and headland < high - 35, (low,high,headland)
    for habitat, age in [('coast', 110), ('creek', 100)]:
        page.evaluate('''([id,age])=>{
          field.prepareHabitat(s,id)
          Object.assign(s.ecology,{age,secured:true})
          Object.assign(s.ants[0],{x:1130,y:id==='coast'?1394:1310,load:null})
          s.time+=2
        }''',[habitat,age])
        draw(habitat)

    river = page.evaluate('patch(1013,1397,100)')
    bridge = page.evaluate('patch(910,1410,100)')
    draw('driftwood')
    assert river > bridge + 35, (river,bridge)

    assert page.evaluate("""()=>{
      const unsupported=document.createElement('canvas')
      unsupported.getContext('2d')
      return field.field3D(unsupported,s,1/30,new Set())===false
    }""")
    assert not errors, errors
    browser.close()
    print('WebGL2, movement, cargo, adaptive resize, shaft, incursion, mapped tide, river, isolation and fallback passed.')
