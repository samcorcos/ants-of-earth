"""Round trip from a specific worker to Earth, back to that ant and into play."""
import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=ROOT/'dist')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True,parents=True)
fixture="""
import {campaign,site} from './src/campaign.js'
import {createGame,worker} from './src/sim.js'
import {prepareHabitat} from './src/ecology.js'
const w=campaign(createGame(42))
const s=createGame(45)
campaign(s)
prepareHabitat(s,'creek')
w.active='creek'
site(w).owner='us'
const f=s.foods[0]
Object.assign(f,{seen:true,taught:true,line:[s.home,{x:1290,y:1190},{x:f.x,y:f.y}]})
Object.assign(worker(s),{x:1320,y:1167,source:f.id,load:f.kind,angle:2.7,auto:true})
const scout=worker(s)
Object.assign(scout,{x:926,y:1339,auto:true})
console.log(JSON.stringify({s,realm:w,muted:true,scout:scout.id}))
"""
save=check_output(['node','--input-type=module','-e',fixture],cwd=ROOT,text=True)
handler=partial(SimpleHTTPRequestHandler,directory=args.dist)
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{server.server_port}'
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1280,'height':800},storage_state=state)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/Ants-of-Earth.html')
    page.keyboard.press('Escape')
    page.locator('#panel [data-act=showAll]').click()
    page.keyboard.press('Escape')
    page.keyboard.press('b')
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    before=page.evaluate('debugWorld()')
    def capture(name):
        if args.screenshots:
            page.wait_for_timeout(800)
            atlas.screenshot(path=args.screenshots/(name+'.png'))
    atlas.press('g')
    atlas.press('ArrowRight')
    assert 'Worker 3' in atlas.get_attribute('aria-label')
    capture('00-scout')
    size=atlas.bounding_box()
    atlas.click(position={'x':440*size['width']/650,'y':427*size['height']/460})
    for index,(name,label) in enumerate([('earth','Earth atlas'),('california','California atlas'),
                                ('bend','Fair Oaks atlas'),('ground','Willow Creek ground'),
                                ('bridge','Willow Creek ground'),('scout','Willow Creek ground')]):
        if index:
            atlas.press('+')
        desc=atlas.get_attribute('aria-label')
        assert label in desc,desc
        assert 'Worker 3' in desc,desc
        capture('0'+str(index+1)+'-'+name)
    # A direct jump should also work with animation disabled. It must
    # show the same individual before Enter actually switches to her.
    page.emulate_media(reduced_motion='reduce')
    atlas.click(position={'x':440*size['width']/650,'y':427*size['height']/460})
    assert 'Earth atlas' in atlas.get_attribute('aria-label')
    atlas.click(position={'x':330*size['width']/650,'y':29*size['height']/460})
    assert 'Willow Creek ground. Worker 3' in atlas.get_attribute('aria-label')
    assert page.evaluate('debugWorld()')==before
    atlas.press('Enter')
    expect(atlas).not_to_be_visible()
    if args.screenshots:
        page.wait_for_timeout(300)
        page.screenshot(path=args.screenshots/'07-arrived.png')
    assert page.evaluate('debugGame().player')==json.loads(save)['scout']
    assert not errors,errors
    browser.close()
    server.shutdown()
