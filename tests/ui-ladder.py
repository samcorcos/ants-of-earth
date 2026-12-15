"""Count fresh controls, cross the six-worker threshold during play and reload."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright,expect
import json

root=Path(__file__).resolve().parents[1]
build=(root/'dist/Ants-of-Earth.html').read_bytes()
# A live five-worker nest. All resource stores, worker births, and timings
# derive from ordinary orders. Stop eight seconds before the next emergence.
fixture=check_output(['node','--input-type=module','-e','''
import {step,createGame,command} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {recordHistory} from './src/history.js'
const s=createGame(42,'oak'),realm=campaign(s)
const orders=new Map([[0,{type:'move',x:1460,y:1060}],[8,{type:'food',id:0}],
 [30,{type:'move',x:740,y:920}],[45,{type:'food',id:1}],[75,{type:'dig'}],
 [125,{type:'auto'}],[300,{type:'dig'}],[360,{type:'auto'}]])
for(let t=0;t<1200;t++){
 if(orders.has(t))command(s,orders.get(t))
 if(s.ants.filter(a=>!a.rival).length===5&&s.brood.some(b=>b.stage==='pupa'&&b.progress>.97)){
   delete realm.nodes[0].sim
   console.log(JSON.stringify({s,realm}))
   break
 }
 for(let i=0;i<30;i++){step(s,1/30);recordHistory(s);advance(realm,1/30)}
}
'''],cwd=root,text=True).strip()
assert fixture

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('http://localhost/',lambda r:r.fulfill(body=build,content_type='text/html'))
    p.goto('http://localhost/')
    press=p.keyboard.press
    atlas=p.locator('#territory')
    panel=p.locator('#panel')
    goal=p.locator('#goal')
    expect(goal).to_be_visible()
    expect(atlas).to_be_hidden()
    assert p.locator('#dock [data-act=auto],#dock [data-act=orders]').count()==0
    print('Fresh HUD',p.locator('button:visible').count(),flush=True)
    before=goal.locator('span').inner_text()
    press('Tab')
    expect(goal).to_have_class('glass underground')
    expect(goal.locator('span')).to_have_text(before)
    press('Escape')
    assert panel.locator('button:visible').count()<=6
    assert not panel.locator('[data-act=campaign],[data-act=frontier]').count()
    panel.locator('[data-act=showAll]').click()
    expect(atlas).to_be_visible()
    assert not panel.locator('[data-act=frontier]').count()
    panel.locator('[data-act=showAll]').click()
    expect(atlas).to_be_hidden()
    p.close()
    origin={'origin':'http://localhost','localStorage':[{'name':'ants-of-earth.1','value':fixture}]}
    p=browser.new_page(storage_state={'cookies':[],'origins':[origin]})
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('http://localhost/',lambda r:r.fulfill(body=build,content_type='text/html'))
    p.goto('http://localhost/')
    press=p.keyboard.press
    atlas=p.locator('#territory')
    panel=p.locator('#panel')
    expect(p.locator('#pauseLabel')).to_be_visible()
    expect(atlas).to_be_hidden()
    press('x')
    press('Space')
    expect(atlas).to_be_visible(timeout=30000)
    expect(p.locator('#birth')).to_contain_text('ATLAS OPEN',timeout=30000)
    p.locator('#birth button').click()
    expect(panel.locator('.places button')).to_have_count(3)
    assert not panel.locator('[data-act=frontier],[data-act=missions]').count()
    p.reload()
    expect(atlas).to_be_visible()
    press('Space')
    p.wait_for_function("debugGame().time > "+str(json.loads(fixture)['s']['time']+9))
    expect(p.locator('#birth')).not_to_contain_text('ATLAS OPEN')
    assert not errors,errors
    print('PASS six workers, one Atlas notice, two neighboring sites, reload')
    browser.close()
