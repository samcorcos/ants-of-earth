"""Respond to a predator pair with the mini-map and a real reinforcement."""
import argparse
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import expect, sync_playwright
root=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser()
args.add_argument('--screenshots',type=Path)
args.add_argument('--dist',type=Path,default=root/'dist')
opt=args.parse_args()
if opt.screenshots:opt.screenshots.mkdir(exist_ok=True,parents=True)
save=check_output(['node','--input-type=module','-e',"""
  import {createGame,command,worker,step} from './src/sim.js'
  import {campaign,site,advance} from './src/campaign.js'
  import {prepareHabitat,ecologyOrder} from './src/ecology.js'
  const w=campaign(createGame(42)),s=createGame(42)
  campaign(s)
  prepareHabitat(s,'garden')
  Object.assign(site(w,'garden'),{owner:'us',sim:s})
  w.active='garden'
  const play=n=>{for(let i=0;i<n*30;i++){step(s);advance(w,1/30)}}
  s.sugar=40
  worker(s)
  ecologyOrder(s,'policy')
  play(184)
  delete site(w).sim
  console.log(JSON.stringify({s,realm:w,muted:true}))
"""],text=True,cwd=root)

with sync_playwright() as pw:
    from browser_server import fixture_origin as origin
    storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':800},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(body=(opt.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    p.goto(origin)
    def snap(name):
        if opt.screenshots:p.screenshot(path=opt.screenshots/(name+'.png'))
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().ecology.rose.beetle.pair')
    x,y=p.evaluate('''()=>{const f=debugGame().foods[3];return [f.x,f.y]}''')
    mini=p.locator('#map')
    size=mini.bounding_box()
    mini.click(position={'x':size['width']*x/3200,'y':size['height']*y/2200})
    p.wait_for_function('worldToScreen(debugGame().foods[3]).x>200')
    snap('pair')
    aim=p.evaluate('''()=>{const f=debugGame().foods[3]
        return worldToScreen({x:f.x-73,y:f.y+6})}''')
    p.mouse.click(aim['x'],aim['y'])
    assert p.evaluate('debugGame().ants[0].task')=='move'
    p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().ecology.rose.guards===2',timeout=75000)
    snap('guard')
    p.wait_for_function('debugGame().ecology.rose.repelled===3',timeout=75000)
    assert p.evaluate('debugGame().ecology.rose.lost')==0
    p.keyboard.press('b')
    p.locator('[data-act="habitat:thin"]').click()
    assert p.evaluate('debugGame().ecology.rose.thin')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().ecology.rose.thin&&debugGame().ecology.rose.repelled===3')
    snap('restored')
    assert not errors, errors
    browser.close()
