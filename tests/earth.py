"""Run after npm run build with Python Playwright and Chromium installed.

The fixture uses ordinary game objects with controlled stocks, a raid, two
opposite shipments and a pledge. This isolates the atlas from random hunger.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
fixture="""
import {campaign,site} from './src/campaign.js'
import {createGame} from './src/sim.js'
import {prepareHabitat} from './src/ecology.js'
const s=createGame(42),w=campaign(s)
for(const n of w.nodes){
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
site(w,'creek').sim.protein=0
site(w,'house').sim.pledge={to:'coast',kind:'protein',source:1,packed:1,needed:3,state:'packing'}
site(w,'desert').aid='creek'
w.trips=[
 {from:'home',to:'forest',kind:'supply',duration:75,progress:.56,route:['home','garden','creek','forest']},
 {from:'forest',to:'home',kind:'supply',duration:75,progress:.43,cargo:'protein',route:['forest','creek','garden','home']},
 {from:'desert',to:'creek',kind:'theft',duration:30,progress:.5}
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
handler=partial(SimpleHTTPRequestHandler,directory=args.dist)
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{server.server_port}'
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1024,'height':640},storage_state=state)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/Ants-of-Earth.html')
    page.keyboard.press('b')
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    def click(x,y):
        size=atlas.bounding_box()
        atlas.click(position={'x':x*size['width']/650,'y':y*size['height']/460})

    def capture(name):
        if args.screenshots:
            page.screenshot(path=args.screenshots/(name+'.png'))

    before=page.evaluate('debugWorld()')
    label=atlas.get_attribute('aria-label')
    for phrase in ['Supply schematic','Out of sugar','Packing 1/3','Red raid','Protein','Rose Garden','Relay · 2 loads']:
        assert phrase in label, label
    capture('supply-1024')
    # The gold courier is on the second leg, from Rose Garden to Willow Creek.
    click(228,145)
    expect(page.locator('.dispatch h2').first).to_have_text('Sierra Grove')
    assert 'Sugar due in 33s' in atlas.get_attribute('aria-label')
    click(261,145)
    expect(page.locator('.dispatch h2').first).to_have_text('Oak Hollow')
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
    click(547,47)
    assert 'California atlas' in atlas.get_attribute('aria-label')
    click(440,427)
    assert 'Earth atlas' in atlas.get_attribute('aria-label')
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
    assert not errors,errors
    browser.close()
    server.shutdown()
    print('Seven sites, route detail, distress, selection, keyboard and scale switching passed')
