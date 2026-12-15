"""Compare a one-time assignment with leaving the destination to Worker 02."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from sys import argv
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
save=check_output(['node','--input-type=module','-e',"""
import {createGame,step,command} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {recordHistory} from './src/history.js'
const s=createGame(42),realm=campaign(s)
const orders=new Map([[0,{type:'move',x:1460,y:1060}],[8,{type:'food',id:0}],
 [30,{type:'move',x:740,y:920}],[45,{type:'food',id:1}],[68,{type:'feed'}],[85,{type:'dig'}]])
for(let t=0;t<167;t++){
  if(orders.has(t))command(s,orders.get(t))
  for(let i=0;i<30;i++){step(s);recordHistory(s);advance(realm,1/30)}
}
delete realm.nodes[0].sim
console.log(JSON.stringify({s,realm,muted:true,scents:true}))
"""],cwd=root,text=True)
origin='http://localhost'
state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for select in [False,True]:
        p=browser.new_page(storage_state=state,viewport={'width':1280,'height':720})
        p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html'))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(origin)
        key=p.keyboard.press
        card=p.locator('#goal')
        expect(card).to_contain_text('leave it to her',timeout=30000)
        card.click()
        expect(p.locator('#panel .first-trip')).to_contain_text('one destination')
        p.locator('#panel [data-act="errand:0"]').click()
        expect(card).to_contain_text('Peach · one trip set')
        expect(card).to_contain_text('Press E')
        if not select:
            card.click()
            p.get_by_role('button',name='Let her choose').click()
            expect(card).to_contain_text('leave it to her')
        if len(argv)>1:p.screenshot(path=Path(argv[1])/f'trip-{select}.jpg')
        key('o')
        expect(p.locator('#panel .editTrail').first).to_be_visible()
        assert not p.locator('#panel .first-trip').count()
        key('Escape')
        key('e')
        key('x')
        key('Space')
        p.wait_for_function('debugGame().issued===2',timeout=90000)
        if select:assert p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===2).source===0')
        else:assert p.evaluate('!debugGame().firstTrip')
        expect(card).to_contain_text('T for Auto')
        key('t')
        expect(card).to_contain_text('T to take over')
        assert not errors,errors
        print('PASS: first pickup', 'Peach' if select else 'automatic',flush=True)
        p.close()
    browser.close()
