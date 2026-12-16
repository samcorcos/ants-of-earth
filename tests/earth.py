"""Run after npm run build with Python Playwright and Chromium installed.

The fixture uses ordinary game objects with controlled stocks, a raid, two
opposite shipments and a pledge. This isolates the atlas from random hunger.
"""
import argparse
from browser_server import game_origin
from earned_tools import show_all
import json
import re
from time import monotonic
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import expect, sync_playwright

# Watch the actual source canvas painted into the paused Atlas preview.
# Layer identity keeps a completed job for a different site from passing.
TRACE = """
const atlasPaint=globalThis.atlasPaint={layers:[],log:[],shown:[]}
const drawImage=CanvasRenderingContext2D.prototype.drawImage
CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const result=drawImage.call(this,image,...args)
    const {layers,log,shown}=atlasPaint
    if(this.canvas.width===3200 && this.canvas.height===2200 && args.length===4 &&
       args[2]===3200 && args[3]===2200 && (image.width===800||image.width===3200)){
        if(!layers.includes(this.canvas))layers.push(this.canvas)
        const index=layers.indexOf(this.canvas)
        log.push([index,image.width,Math.round(performance.now())])
    }
    if(this.canvas.id==='earth' && layers.includes(image)){
        const index=layers.indexOf(image)
        shown[index]=log.filter(e=>e[0]===index).at(-1)[1]
    }
    return result
}
"""

ROOT=Path(__file__).resolve().parents[1]
fixture="""
import {campaign,site} from './src/campaign.js'
import {createGame,worker} from './src/sim.js'
import {redDeparture,settleRed} from './src/red-region.js'
import {prepareHabitat} from './src/ecology.js'
const s=createGame(42),w=campaign(s)
for(const n of w.nodes){
  if(n.id==='desert')continue
  n.owner='us'
  if(n.id!=='home'){
    const sim=createGame(42+n.index)
    campaign(sim)
    prepareHabitat(sim,n.id)
    n.sim=sim
  }
  Object.assign(n.sim,{sugar:12,protein:3})
}
Object.assign(site(w,'forest').sim,{sugar:0,hungry:70})
const creek=site(w,'creek').sim
creek.protein=0
const f=creek.foods[0]
Object.assign(f,{seen:true,taught:true,line:[creek.home,{x:1290,y:1190},{x:f.x,y:f.y}]})
Object.assign(worker(creek),{x:1320,y:1167,source:f.id,load:f.kind,angle:2.7,auto:true})
site(w,'house').sim.pledge={to:'coast',kind:'protein',source:1,packed:1,needed:3,state:'packing'}
site(w,'coast').aid='creek'
const source=site(w,'desert')
Object.assign(source,{owner:'red',stores:12,defense:3})
const red=settleRed(w,source)
for(let i=0;i<5;i++)worker(red,true)
const raid=redDeparture(source,'creek',w.time)
if(!raid)throw Error('Raid did not leave')
w.trips=[
 {from:'home',to:'forest',kind:'supply',duration:75,progress:.56,route:['home','garden','creek','forest']},
 {from:'forest',to:'home',kind:'supply',duration:75,progress:.43,cargo:'protein',route:['forest','creek','garden','home']},
 {...raid,from:'desert',to:'creek',kind:'theft',field:true,duration:45,start:w.time,progress:0,destSeed:creek.seed}
]
delete site(w).sim
console.log(JSON.stringify({s,realm:w,muted:true}))
"""
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=ROOT/'dist')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True,parents=True)
save=check_output(['node','--input-type=module','-e',fixture],cwd=ROOT,text=True)
assert json.loads(save)['realm']['trips'][0]['kind']=='supply'
with game_origin(args.dist) as origin, sync_playwright() as pw:
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1024,'height':640},storage_state=state)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script(TRACE)
    page.goto(origin+'/Ants-of-Earth.html',timeout=90000)
    show_all(page)
    page.keyboard.press('b')
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    def click(x,y):
        size=atlas.bounding_box()
        atlas.click(position={'x':x*size['width']/650,'y':y*size['height']/460})

    def capture(name):
        if args.screenshots:
            page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
            page.screenshot(path=args.screenshots/(name+'.png'))

    before=page.evaluate('debugWorld()')
    label=atlas.get_attribute('aria-label')
    for phrase in ['Supply schematic','Out of sugar','Packing 1/3','Red raid in 25s','Protein','Rose Garden','Relay · 2 loads']:
        assert phrase in label, label
    expect(page.locator('.dispatch .moving').filter(has_text='Red raid')).to_contain_text('entry 25s · theft 45s')
    capture('supply-1024')
    # The gold courier is on the second leg, from Rose Garden to Willow Creek.
    click(228,145)
    expect(page.locator('.dispatch h2').first).to_have_text('Sierra Grove')
    assert 'Sugar due in 33s' in atlas.get_attribute('aria-label')
    click(261,145)
    expect(page.locator('.places .active')).to_contain_text('Oak Hollow')
    assert 'Protein · 43s' in atlas.get_attribute('aria-label')
    click(478,88)
    expect(page.locator('.dispatch h2').first).to_have_text('Sierra Grove')
    assert '50s' in atlas.get_attribute('aria-label')
    page.set_viewport_size({'width':1440,'height':900})
    capture('forest-1440')
    click(185,292)
    expect(page.locator('.dispatch h2').first).to_have_text('Pantry Lane')
    assert 'Monterey Dunes' in atlas.get_attribute('aria-label').split('. Arrows')[0].split('. ')[-1]
    capture('pledge-1440')
    atlas.press('s')
    assert 'Fair Oaks atlas' in atlas.get_attribute('aria-label')
    capture('fair-oaks-1440')
    click(547,47)
    assert 'California atlas' in atlas.get_attribute('aria-label')
    capture('california-1440')
    click(440,427)
    assert 'Earth atlas' in atlas.get_attribute('aria-label')
    capture('globe-1440')
    atlas.press('+')
    assert 'California atlas' in atlas.get_attribute('aria-label')
    click(423,308)
    expect(page.locator('.dispatch h2').first).to_have_text('Mojave Wash')
    assert 'California atlas' in atlas.get_attribute('aria-label')
    click(573,427)
    atlas.press('ArrowRight')
    atlas.press('Enter')
    expect(page.locator('.dispatch h2').first).to_have_text('Sierra Grove')
    assert 'Supply schematic' in atlas.get_attribute('aria-label')
    assert before==page.evaluate('debugWorld()')
    click(292,190)
    started=monotonic()
    click(75,427)
    expect(atlas).to_have_attribute('aria-label',re.compile('Willow Creek ground'))
    assert 'Worker 2' in atlas.get_attribute('aria-label')
    print('Willow Creek first view',round(monotonic()-started,3),page.evaluate('atlasPaint.log'),flush=True)
    capture('creek-1440')
    atlas.press('r')
    assert 'Explore the south bank' in atlas.get_attribute('aria-label')
    assert 'Cricket' not in atlas.get_attribute('aria-label')
    assert 'Scout far bank' not in atlas.get_attribute('aria-label')
    capture('unseen-1440')
    atlas.press('r')
    atlas.press('ArrowRight')
    assert 'Worker 1' in atlas.get_attribute('aria-label')
    atlas.press('ArrowLeft')
    assert 'Worker 2' in atlas.get_attribute('aria-label')
    capture('worker-1440')
    atlas.press('+')
    atlas.press('+')
    page.wait_for_function('atlasPaint.shown.some(width=>width===3200)',timeout=120000)
    draws=page.evaluate('atlasPaint.log')
    print('Willow Creek detail',draws,flush=True)
    assert [width for i,width,_ in draws if i==0]==[800,3200],draws
    assert 'Willow Creek ground' in atlas.get_attribute('aria-label')
    assert 'Worker 2' in atlas.get_attribute('aria-label')
    capture('detail-1440')
    atlas.press('-')
    atlas.press('g')
    assert 'Supply schematic' in atlas.get_attribute('aria-label')
    assert before==page.evaluate('debugWorld()')
    click(440,427)
    atlas.press('+')
    atlas.press('+')
    assert 'Fair Oaks atlas' in atlas.get_attribute('aria-label')
    atlas.press('+')
    assert 'Willow Creek ground' in atlas.get_attribute('aria-label')
    page.set_viewport_size({'width':1024,'height':640})
    capture('creek-1024')
    click(541,370)
    expect(atlas).not_to_be_visible()
    assert page.evaluate('debugWorld().active')=='creek'
    assert page.evaluate('debugGame().player')==3
    assert page.evaluate('debugGame().ants.find(a=>a.id===3).auto')
    capture('arrived-1024')
    assert not errors,errors
    # Second world has an available scout. Walk to the bend and discover
    # food through gameplay, then review both drafts before committing.
    page.close()
    page=browser.new_page(viewport={'width':1024,'height':640},storage_state=state)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/Ants-of-Earth.html')
    show_all(page)
    page.keyboard.press('b')
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    click(292,190)
    atlas.press('g')
    click(327,27)
    atlas.press('ArrowLeft')
    assert 'Scout far bank' in atlas.get_attribute('aria-label'),atlas.get_attribute('aria-label')
    capture('scouting-1024')
    click(453,302)
    expect(atlas).not_to_be_visible()
    assert page.evaluate('debugWorld().active')=='creek'
    page.keyboard.press('x')
    page.keyboard.press('x')
    page.keyboard.press('Space') # Restored saves start paused.
    page.wait_for_function('debugGame().foods[11].seen',timeout=60000)
    page.keyboard.press('Space')
    page.keyboard.press('b')
    expect(atlas).to_be_visible()
    atlas.press('g')
    atlas.press('r')
    assert 'Cricket' in atlas.get_attribute('aria-label'),atlas.get_attribute('aria-label')
    capture('crossing-1024')
    atlas.press('1')
    expect(page.locator('#routeTitle')).to_contain_text('30s')
    page.keyboard.press('Escape')
    assert not page.evaluate('!!debugGame().foods[11].planned')
    page.keyboard.press('b')
    expect(atlas).to_be_visible()
    atlas.press('g')
    atlas.press('r')
    click(521,301)
    expect(page.locator('#routeTitle')).to_contain_text('35s')
    capture('draft-1024')
    page.keyboard.press('Enter')
    assert page.evaluate('debugGame().foods[11].planned.points')==[{'x':910,'y':1230},{'x':910,'y':1590}]
    assert not errors,errors
    browser.close()
    print('Seven sites, distress, two-way shipments, projections, zoom and worker follow passed')
