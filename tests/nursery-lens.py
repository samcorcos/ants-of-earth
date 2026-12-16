"""After npm run build, python tests/nursery-lens.py [--screens /tmp/nursery].

Desktop Chromium + Python Playwright. Node earns checkpoints through normal
commands and follows one object through the brood queue. The browser advances
a controlled render clock, never writing to the simulation.
"""
import argparse
import json
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--screens', type=Path)
options = parser.parse_args()
if options.screens:
    options.screens.mkdir(exist_ok=True, parents=True)

checkpoints = json.loads(check_output(['node','--input-type=module','-e',"""
import {createGame,command,step} from './src/sim.js'
import assert from 'node:assert/strict'
const s=createGame(), first=s.ants[0], moth=s.foods[1], saves={}
function until(fn){
  for(let i=0;i<18000;i++){
    if(fn())return
    step(s,1/30)
  }
  throw Error('Stalled at '+s.time+' · '+first.reason)
}
function save(key){saves[key]=JSON.stringify({s})}
function deliver(){
  command(s,{type:'food',id:moth.id})
  until(()=>s.protein&&first.inside)
}
command(s,{type:'move',x:moth.x,y:moth.y})
until(()=>moth.seen)
deliver()
until(()=>s.time>=110)
const sister=s.brood[2]
assert.equal(sister.stage,'egg')
save('egg')
// The egg waits for its turn while the older larva eats the first meal.
command(s,{type:'feed'})
until(()=>s.stats.fed===1)
assert.equal(sister.stage,'egg')
deliver()
until(()=>sister.stage==='larva')
assert.equal(s.brood.indexOf(sister),2)
save('hungry')
command(s,{type:'feed'})
until(()=>sister.stage==='pupa')
assert.deepEqual(sister.nurses,[{number:1,hand:true}])
until(()=>sister.progress>=.997)
assert.equal(s.brood.indexOf(sister),0)
save('ready')
until(()=>sister.stage==='born')
const born=s.events.at(-1)
assert.equal(born.number,4)
assert.equal(s.ants.find(a=>a.id===born.id).career.nurses,sister.nurses)
console.log(JSON.stringify(saves))
"""], cwd=root))
from browser_server import fixture_origin as origin, serve_fixture
build=root/'dist/index.html'
errors=[]
width,height=1440,900
k=min((width-12)/1100,(height-200)/470)
def point(x,y):
    return width/2+(x-550)*k, height/2+(y-235)*k

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])

    def load(key):
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[
            {'name':'ants-of-earth.1','value':checkpoints[key]}]}]}
        page=browser.new_page(viewport={'width':width,'height':height},storage_state=state)
        page.on('pageerror',lambda error:errors.append(str(error)))
        serve_fixture(page,build)
        page.add_init_script("""(()=>{
          const queue=new Map(),proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
          let time=0,id=0
          Object.defineProperty(performance,'now',{value:()=>time})
          window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
          window.cancelAnimationFrame=i=>queue.delete(i)
          proto.fillText=function(text,...rest){
            if(this.canvas.id==='game')window.labels.push(String(text))
            return draw.call(this,text,...rest)
          }
          window.advance=(n=1)=>{
            while(n-->0){
              time+=100
              window.labels=[]
              for(const [i,f] of [...queue])if(queue.delete(i))f(time)
            }
          }
        })()""")
        page.goto(origin+'/')
        page.evaluate('advance()')
        return page

    def capture(name,*expected):
        page.evaluate('advance()')
        labels=page.evaluate('labels')
        for text in expected:
            assert text in labels,(name,text,labels)
        if options.screens:
            page.screenshot(path=options.screens/(name+'.png'))

    page=load('egg')
    page.mouse.move(*point(891,213))
    capture('01-egg','Egg','No meals until she hatches.','Gold dot · next to eat')
    assert page.evaluate('debugGame().protein===1 && debugGame().brood[2].stage==="egg"')
    page.close()

    page=load('hungry')
    here=point(891,213)
    page.mouse.move(*here)
    capture('02-larva','Larva','Next meal · 1 protein')
    page.mouse.click(*here)
    page.keyboard.press('Space')
    page.keyboard.press('x')
    page.evaluate('advance(33)')
    capture('03-feeding','Larva','Worker 01 is feeding her.')
    page.evaluate('advance(15)')
    capture('04-pupa','Pupa','Folded legs. No more meals.')
    assert page.evaluate('debugGame().protein===0 && debugGame().brood[2].nurses[0].hand')
    page.close()

    page=load('ready')
    page.mouse.move(*point(891,177))
    capture('05-eyes','Pupa','Eyes darken. Legs stay folded.')
    page.keyboard.press('Space')
    page.evaluate('advance(9)')
    capture('06-worker','Worker 04','Watch her cuticle darken.')
    assert page.evaluate('debugGame().ants.some(a=>!a.rival&&a.number===4&&a.career.nurses[0].number===1)')
    page.mouse.move(600,400)
    page.evaluate('advance()')
    assert 'Watch her cuticle darken.' not in page.evaluate('labels')
    assert not errors,errors
    browser.close()
    print('PASS · egg → Worker 04, Worker 01 served her meal, 1440 × 900')
