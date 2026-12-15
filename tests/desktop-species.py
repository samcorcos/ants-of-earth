"""Check overhead sprite caches across lineage changes, queens, growth and cargo."""
from pathlib import Path
from shutil import which
from subprocess import run
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
bundle = run([root / 'node_modules/.bin/esbuild', '--bundle', '--global-name=art'],
             cwd=root, text=True, capture_output=True, check=True,
             input="""
export {drawAnt} from './src/art.js'
export {createGame,step,command} from './src/sim.js'
export {campaign,advance} from './src/campaign.js'
""").stdout
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'), args=['--disable-gpu'])
    p = b.new_page(viewport={'width':1366,'height':768})
    p.add_script_tag(content=bundle)
    result = p.evaluate("""()=>{
      const types=['trail','guard','seed','fungus']
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=420
      const c=canvas.getContext('2d',{willReadFrequently:true})
      function print(species,scale,features={}){
        c.resetTransform()
        c.clearRect(0,0,420,420)
        c.translate(210,210)
        c.scale(scale,scale)
        const a=Object.freeze({x:0,y:0,id:0,angle:0,...features})
        art.drawAnt(c,a,1,a,species)
        let hash=0,green=0
        const pixels=c.getImageData(0,0,420,420).data
        for(let i=0;i<pixels.length;i+=4){
          const [r,g,b,alpha]=[pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]]
          if(g>r+20&&g>b+20&&alpha>170)green++
          hash=Math.imul(hash^((r<<24)|(g<<16)|(b<<8)|alpha),16777619)
        }
        return {hash,green}
      }
      for(const k of [1.35,3.5]){
        const workers=types.map(t=>print(t,k).hash)
        const queens=types.map(t=>print(t,k,{queen:true}).hash)
        const rivals=types.map(t=>print(t,k,{rival:true}).hash)
        if(new Set([...workers,...queens]).size!==8||new Set(rivals).size!==1)
          throw Error('lineage or queen sprite reused')
        const large=print('fungus',k,{career:{frame:{size:1,raised:true}}})
        if(large.hash===workers[3]||print('fungus',k).hash!==workers[3])
          throw Error('large worker changed ordinary sisters')
        if(print(undefined,k).hash!==workers[0]||print('trail',k,{role:'guard'}).hash!==workers[0])
          throw Error('appearance depends on duty or stale cache')
      }
      const s=art.createGame(42),w=art.campaign(s,'fungus')
      const tick=()=>{art.step(s);art.advance(w,1/30)}
      art.command(s,{type:'move',x:s.foods[0].x,y:s.foods[0].y})
      while(s.tick<300&&!s.foods[0].seen)tick()
      art.command(s,{type:'food',id:0})
      while(s.tick<420&&!s.ants[0].load)tick()
      const a=s.ants[0],saved=JSON.stringify(s)
      const patch=types.map(t=>print(t,3.5,{...a,x:0,y:0}).green)
      if(saved!==JSON.stringify(s))throw Error('drawing mutated colony')
      while(s.tick<700&&!s.stats.delivered)tick()
      return {patch,leaves:s.lineage.economy.garden,delivered:s.stats.delivered}
    }""")
    assert result['patch'][:3] == [0,0,0] and result['patch'][3] > 100, result
    assert result['leaves'] == result['delivered'] == 1, result
    print('Worker and queen caches, size inheritance and peach clipping passed.', result)
    b.close()
