"""Compare two responses to the same attack from a neighboring Red outpost."""
import json
from pathlib import Path
from shutil import which
import subprocess

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
# Build an earned parent and daughter, stage a threat at the garden, and
# leave the camera on the daughter. A staffed Red party leaves its nest and chooses its approach.
fixture = subprocess.check_output(['node','--input-type=module','-e',"""
import {campaign,site,advance,launch,visit} from './src/campaign.js'
import {mature} from './src/mature.js'
import {settleRed,redDeparture} from './src/red-region.js'
import {step,worker} from './src/sim.js'
const w=campaign(mature().s)
function run(seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
launch(w,'house',2)
run(36)
visit(w,'house')
const garden=site(w,'garden')
Object.assign(garden,{owner:'red',defense:3,stores:12})
const red=settleRed(w,garden)
for(let i=0;i<5;i++)worker(red,true)
const team=redDeparture(garden,'home',w.time)
if(!team)throw Error('Raid did not leave')
w.trips.push({...team,from:'garden',to:'home',duration:45,start:w.time,
  field:true,kind:'theft',progress:0,destSeed:site(w,'home').sim.seed})
run(26)
const s=site(w).sim
delete site(w).sim
console.log(JSON.stringify({realm:w,s,muted:true,scents:true}))
"""],cwd=root,text=True)
assert json.loads(fixture)['realm']['trips'][0]['to']=='home'
state={'cookies':[],'origins':[{'origin':'http://localhost','localStorage':[
    {'name':'ants-of-earth.1','value':fixture}]}]}

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=which('chromium'))
    for respond in (False,True):
        page=browser.new_page(viewport={'width':1440,'height':900},storage_state=state)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('http://localhost/',lambda r:r.fulfill(path=root/'dist'/'Ants-of-Earth.html',content_type='text/html'))
        page.goto('http://localhost/')
        assert page.evaluate('debugWorld().active')=='house'
        page.keyboard.press('Space')
        lead=page.locator('[data-act="intercept:home"]')
        expect(lead).to_be_visible()
        if respond:
            lead.click()
            assert page.evaluate('debugWorld().active')=='home'
            page.locator('[data-act="group:size-4"]').click()
            page.locator('[data-act="group:gate"]').click()
            assert page.evaluate('debugGame().group.mode')=='gate'
        for _ in range(3):
            page.keyboard.press('x')
        page.wait_for_function('debugWorld().trips.length === 0')
        reports=page.evaluate('debugWorld().log.map(e=>e.text)')
        print(reports[-1])
        assert any(('scattered Red' if respond else 'Red took 8') in text for text in reports),reports
        assert not errors,errors
        page.close()
    browser.close()
