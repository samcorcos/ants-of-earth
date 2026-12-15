"""Seed 42, Red three seconds ahead. Run after building the desktop bundle."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
save=check_output(['node','--input-type=module','-e',"""
import {start,act,play} from './tests/border-run.js'
import {site,blocked} from './src/campaign.js'
const realm=start(42),s=site(realm).sim
for(let t=0;t<1600;t++){
  act(realm,t)
  const flight=realm.trips.find(f=>f.kind==='red'&&f.to==='garden')
  if(flight&&flight.progress>.35&&!blocked(realm,site(realm,'garden'))){
    delete site(realm).sim
    console.log(JSON.stringify({s,realm,muted:true,scents:true}))
    break
  }
  play(realm,1)
}
"""],cwd=root,text=True)
assert save
origin='http://localhost'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(storage_state={'cookies':[],'origins':[{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':save}]}]},viewport={'width':1280,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(90000)
    p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html'))
    p.goto(origin)
    key=p.keyboard.press
    def click(action,scope='#panel'):
        p.locator(f'{scope} [data-act="{action}"]:visible').first.click()
    key('b')
    click('site:garden','.places')
    expect(p.locator('#panel')).to_contain_text('would be too late')
    click('guideFound:0')
    key('ArrowRight')
    key('x')
    key('x')
    p.wait_for_function('debugWorld().journey.scout===3 && debugWorld().trips.some(t=>t.kind==="found"&&t.progress>.35)')
    key('Space')
    p.reload()
    expect(p.locator('#queenRide')).to_contain_text('Paused',timeout=30000)
    assert p.evaluate('debugWorld().journey.scout===3')
    key('Space')
    expect(p.locator('#queenRide')).to_contain_text('Red landed first',timeout=90000)
    expect(p.locator('#birth')).to_contain_text('Red holds Rose Garden',timeout=30000)
    key('Space')
    assert p.evaluate('!debugWorld().journey && debugWorld().active==="home"')
    p.locator('#birth button').click()
    expect(p.locator('[data-act="raid:garden"]')).to_be_visible()
    # A returning player who missed the announcement can recover from Home.
    p.reload()
    key('b')
    p.get_by_role('button',name='Rose Garden · Review contest').click()
    expect(p.locator('[data-act="raid:garden"]')).to_be_enabled()
    before=p.evaluate('debugGame().sugar')
    click('raid:garden')
    assert p.evaluate('debugGame().sugar')==before-5
    assert p.evaluate('debugWorld().trips.some(t=>t.kind==="raid"&&t.to==="garden")')
    assert not errors,errors
    b.close()
    print('PASS lost guided queen, reload, review and paid contest')
