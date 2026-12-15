"""Earn Pantry Lane, lose it in a controlled collapse and launch a second queen.
Worker 1 of the two settlements must remain distinct in the same paused atlas.
"""
from pathlib import Path
from shutil import which
from subprocess import check_output
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright
import json,argparse

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
fixture="""
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {visit,advance,site,launch,blocked} from './src/campaign.js'
import {step} from './src/sim.js'
import {replayList} from './src/tracememory.js'
const {s,realm:w}=JSON.parse(readFileSync(process.argv[1]))
site(w).sim=s
assert.ok(visit(w,'home'))
const n=site(w,'house')
function save(){
  return JSON.stringify({s:site(w).sim,realm:{...w,nodes:w.nodes.map(b=>b===site(w)?{...b,sim:undefined}:b)},muted:true})
}
const earned=save(),seed=n.sim.seed
n.sim.over=true
const tick=()=>{step(site(w).sim);advance(w,1/30)}
tick()
assert.equal(n.owner,'wild')
const lost=save()
for(let i=0;i<6000&&blocked(w,n);i++)tick()
assert.match(launch(w,n.id,0),/Queen in flight/)
for(let i=0;i<3000;i++)tick()
assert.equal(n.owner,'us')
assert.notEqual(n.sim.seed,seed)
const list=replayList(n)
assert.ok(list.some(r=>r.worker===1&&r.seed===n.sim.seed))
assert.ok(list[0].seed===seed&&list[0].worker===1)
console.log(JSON.stringify({earned,lost,returned:save()}))
"""
with TemporaryDirectory() as folder:
    file=Path(folder)/'earned.json'
    check_output(['node','tests/campaign-run.js','trail','--at','420','--save',file],cwd=root)
    states=json.loads(check_output(['node','--input-type=module','-e',fixture,file],cwd=root))
# Controlled food bin. Records the final load through the normal pledge.
states['dry']=check_output(['node','--input-type=module','-e',"""
import {step,createGame,worker} from './src/sim.js'
import {campaign,site,advance} from './src/campaign.js'
import {pledgeOrder} from './src/pledge.js'
const s=createGame(42),w=campaign(s)
Object.assign(s,{sugar:40,protein:10,rooms:1,capacity:7})
for(let i=0;i<3;i++)worker(s)
const n=site(w,'garden')
n.sim=createGame(51)
campaign(n.sim)
Object.assign(n.sim,{rooms:1,capacity:7})
n.owner='us'
Object.assign(s.foods[0],{amount:1,seen:true})
pledgeOrder(w,'garden',0)
for(let i=0;i<1800&&!site(w).lineBreak;i++){step(s);advance(w,1/30)}
delete site(w).sim
console.log(JSON.stringify({s,realm:w,muted:true}))
"""],cwd=root,text=True)
origin='http://localhost'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for name,phone in [('dry',False),('earned',False),('lost',True),('returned',False),('returned',True)]:
        viewport={'width':390,'height':844} if phone else {'width':1280,'height':720}
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':states[name]}]}]}
        page=browser.new_page(viewport=viewport,has_touch=phone,is_mobile=phone,storage_state=state,
                              reduced_motion='reduce' if phone else 'no-preference')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
        page.goto(origin+'/')
        def snap(scene):
            if args.screenshots:
                if not phone:page.wait_for_timeout(700)
                page.screenshot(path=args.screenshots/(name+str(viewport['width'])+'-'+scene+'.png'))
        def hit(x,y):
            rect=atlas.bounding_box()
            pos={'x':x*rect['width']/650,'y':y*rect['height']/460}
            if phone:atlas.tap(position=pos)
            else:atlas.click(position=pos)
        if phone:page.locator('#territory').tap()
        else:page.keyboard.press('b')
        atlas=page.locator('#earth')
        expect(atlas).to_be_visible()
        page.evaluate('()=>{window.before=JSON.stringify(debugWorld())}')
        select=page.get_by_label('Locate a saved journey')
        expect(select).to_be_visible()
        hit(440,427)
        snap('earth')
        assert 'Earth atlas' in atlas.get_attribute('aria-label')
        options=select.locator('option').all_text_contents()

        if name=='dry':
            assert 'supply halted' in options[0]
            assert 'Last supply run' in options[1]
            select.select_option(index=1)
            assert 'ran dry' in atlas.get_attribute('aria-label')
            atlas.press('Enter')
            atlas.press('Enter')
            assert 'Saved route' in atlas.get_attribute('aria-label')
            atlas.press('g')
            assert 'Earth atlas' in atlas.get_attribute('aria-label')
            expect(select).to_have_value(options[0])
            assert page.evaluate('window.before===JSON.stringify(debugWorld())')
            assert not errors,errors
            print('Depleted source located and live globe restored')
            page.close()
            continue
        ix=next(i for i,t in enumerate(options) if 'Pantry Lane · Worker 1' in t and 'Plum' in t)
        assert ('Earlier settlement' in options[ix])==(name!='earned'),options
        expect(select).to_be_in_viewport()
        select.select_option(index=ix)
        assert 'California · Pantry Lane' in atlas.get_attribute('aria-label')
        snap('regional')
        def advance():
            if phone:hit(520,421)
            else:atlas.press('Enter')
        advance()
        assert 'Fair Oaks · Pantry Lane' in atlas.get_attribute('aria-label')
        snap('neighborhood')
        advance()
        assert 'Saved route · Pantry Lane' in atlas.get_attribute('aria-label')
        snap('ground')
        hit(295,417)
        assert 'Fair Oaks · Pantry Lane' in atlas.get_attribute('aria-label')
        advance()
        assert page.evaluate('window.before===JSON.stringify(debugWorld())')
        advance()
        replay=page.get_by_label('Saved journey',exact=True)
        expect(replay).to_have_value('0')
        expect(page.locator('.trace-fate')).to_contain_text('Plum')
        snap('worker')
        assert page.evaluate('window.before===JSON.stringify(debugWorld())')
        page.locator('.trace-book [data-act="site:house"]').click()
        expect(atlas).to_be_visible()
        if name=='returned':
            newest=next(i for i,t in enumerate(select.locator('option').all_text_contents()) if 'Pantry Lane · Worker 1' in t and 'Jam' in t)
            select.select_option(index=newest)
            advance()
            advance()
            expect(page.locator('.trace-fate')).to_contain_text('Jam')
            assert page.evaluate('window.before===JSON.stringify(debugWorld())')
        assert not errors,errors
        print(name,viewport,'distinct worker identities and paused state verified',flush=True)
        page.close()
    browser.close()
