"""Run npm run build, then python3 tests/red-flight.py [capture.png]."""
from pathlib import Path
from shutil import which
import subprocess
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
fixture=subprocess.check_output(['node','--input-type=module','-e',"""
import {command} from './src/sim.js'
import {start,act,play} from './tests/border-run.js'
import {site} from './src/campaign.js'
import {redCache} from './src/red-flight.js'
const realm=start(42),s=site(realm).sim
for(let t=0;t<1600&&!redCache(s);t++){act(realm,t);play(realm,1)}
if(!redCache(s))throw Error('No exposed Red stores')
const free=s.ants.find(a=>!a.rival&&!a.load)
command(s,{type:'switch',id:free.id})
delete site(realm).sim
console.log(JSON.stringify({s,realm,muted:true,scents:true}))
"""],cwd=root,text=True)
state={'cookies':[],'origins':[{'origin':'http://localhost','localStorage':[
    {'name':'ants-of-earth.1','value':fixture}]}]}

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1440,'height':900},storage_state=state)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('http://localhost/',lambda r:r.fulfill(path=root/'dist'/'Ants-of-Earth.html',content_type='text/html'))
    # Measure the real canvas badge rather than hardcoding its position.
    page.add_init_script("""const draw=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
      if(String(text).startsWith('Raid protein')) window.raid=[x,y]
      return draw.call(this,text,x,y,...args)
    }""")
    page.goto('http://localhost/',timeout=90000)
    page.wait_for_function('window.debugGame && debugGame().rival.flight')
    assert not page.evaluate("debugWorld().log.some(l=>l.text.startsWith('Red queens'))")
    scene=page.locator('#scene')
    if page.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).inside'):
        scene.click()
    point=page.evaluate("debugGame().rival.flight.cache")
    m=page.locator('#map').bounding_box()
    page.mouse.click(m['x']+point['x']*m['width']/3200,m['y']+point['y']*m['height']/2200)
    # Wait for the canvas badge to stop panning after the map jump.
    page.wait_for_function("""() => {
        if (!window.raid) return false
        const before = window.previousRaid
        window.previousRaid = window.raid
        return before && before !== window.raid &&
            Math.hypot(before[0]-window.raid[0], before[1]-window.raid[1]) < 1
    }""")
    if len(sys.argv)>1:
        page.screenshot(path=sys.argv[1])
    page.mouse.click(*page.evaluate('window.raid'))
    page.keyboard.press('Space')
    for _ in range(3):page.keyboard.press('x')
    page.wait_for_function('debugGame().rival.flight?.raided',timeout=15000)
    print('Red flight delayed by raid at',round(page.evaluate('debugGame().rival.flight.raided')))
    assert not errors,errors
    browser.close()
