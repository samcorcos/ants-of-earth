"""After building, verify household clues and both reroutes with only UI orders."""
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
  prepareHabitat(s,'house')
  Object.assign(site(w,'house'),{owner:'us',sim:s})
  w.active='house'
  const play=n=>{for(let i=0;i<n*30;i++){step(s);advance(w,1/30)}}
  command(s,{type:'move',x:1460,y:1060})
  play(6)
  worker(s)
  ecologyOrder(s,'north')
  command(s,{type:'assign',id:0})
  for(const a of s.ants)if(!a.rival)command(s,{type:'role',id:a.id,role:'carrier'})
  play(41)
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
    def shift(side):
        p.keyboard.press('b')
        btn=p.locator(f'#panel [data-act="habitat:{side}"]')
        expect(btn).to_be_enabled(timeout=15000)
        btn.scroll_into_view_if_needed()
        snap('shift-'+side)
        btn.click()
        expect(btn).to_be_disabled()
        p.keyboard.press('Escape')
    def until(condition):
        p.wait_for_function('debugGame().ecology.'+condition,timeout=150000)
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().ecology.kitchen.next')=='north'
    shift('south')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.keyboard.press('Space')
    until('age>=66')
    snap('toast')
    until('kitchen.next==="south"')
    shift('north')
    until('age>=115')
    result=p.evaluate('''()=>{const e=debugGame().ecology
        return [e.success,e.swept,e.harvest,e.exposure,e.kitchen.banked]}''')
    print('success, wipe, jam, exposure, toast',result)
    assert result[0] and not result[1] and result[4]>0
    assert not errors,errors
    browser.close()
