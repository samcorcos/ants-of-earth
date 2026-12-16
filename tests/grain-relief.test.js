import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site,order} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {inherit,lineageOrder} from '../src/lineage.js'
import {heat} from '../src/terrain.js'
import {pantryOrder,pantryHTML} from '../src/pantry.js'
import {distressQueue} from '../src/distress.js'

function fork(){
  const w=campaign(createGame(42),'seed'),n=site(w,'desert'),s=createGame(51)
  Object.assign(w,{time:4860,tick:4860*30,climateStart:4500,unlocked:true})
  Object.assign(n,{sim:s,owner:'us'})
  const lineage=inherit(site(w).sim.lineage,n.id,'sun',s.seed)
  Object.assign(s,{lineage,habitat:n.id,rooms:2,capacity:10,time:1237,heat:heat(1237),
    tick:1237*30,sugar:0,hungry:96,climateShelter:4500})
  const e=lineage.economy
  Object.assign(e,{grain:16,reserve:16})
  const view=()=>pantryHTML(w,'',n.id)
  const action=()=>view().match(/data-act="(pantries:mill:desert:[^"]+)"/)?.[1]
  return {w,n,s,e,view,action}
}

test('local milling costs exactly the two ordinary policy clicks and leaves other nests alone',()=>{
  const {w,s,view,action}=fork()
  const before=structuredClone(w)
  assert.match(view(),/worker loss in 24s/)
  assert.match(view(),/16 dry seeds/)
  assert.match(view(),/opens in 26s · up to 6 sugar/)
  assert.match(view(),/Mill 12.*12 sugar/)
  const alert=distressQueue(w,true).find(a=>a.id==='desert'&&a.kind==='peak')
  assert.match(alert.detail,/26s/)
  assert.match(alert.actions,/pantries::desert/)
  const key=action()
  assert.ok(key)
  assert.deepEqual(w,before)
  const manual=site(before,'desert').sim
  lineageOrder(manual,'mill')
  lineageOrder(manual,'reserve')
  pantryOrder(w,key)
  assert.equal(s.sugar,12)
  assert.equal(s.lineage.economy.reserve,4)
  assert.deepEqual(w,before)
  pantryOrder(w,key)
  assert.deepEqual(w,before)
})

test('a changed bill, a replaced nest or an invalid recipient cancels the remote order',()=>{
  for(const change of [
    ({s})=>s.seed++,({s})=>s.sugar++,({e})=>e.reserve--,({e})=>e.policy='mill',
    ({e})=>e.tray={n:3,left:2,age:30,ripe:true},({s})=>s.over=true,
    ({s})=>s.incubation={},({n})=>n.owner='kin',({s})=>s.lineage.species='fungus',
    ({s})=>s.ants=s.ants.filter(a=>a.rival),({s})=>s.tick++,({s})=>s.heat=.4
  ]){
    const f=fork(),key=f.action()
    change(f)
    const before=structuredClone(f.w)
    pantryOrder(f.w,key)
    assert.deepEqual(f.w,before)
  }
})

test('weather release follows local heat through the night, independent of the family gathering hours',()=>{
  const {s,view,action}=fork()
  for(const climate of [-1,0,1]){
    s.lineage.genes.climate=climate
    assert.match(view(),/opens in 26s/)
  }
  s.time=711
  s.heat=heat(s.time)
  assert.match(view(),/opens in 552s/)
  s.time=470
  s.heat=heat(s.time)
  assert.equal(action(),undefined)
})

test('damp seeds are unavailable until recalled and one sugar can be spent immediately',()=>{
  const {s,e,w,action,view}=fork()
  s.energy=75
  e.reserve=1
  e.tray={n:3,left:6,age:0}
  const single=action()
  assert.match(view(),/1 dry seed\b/)
  assert.match(view(),/take the last seed immediately/)
  assert.match(view(),/Return seeds/)
  assert.ok(single)
  lineageOrder(s,'shelf-return')
  assert.equal(e.reserve,4)
  pantryOrder(w,single)
  assert.equal(s.sugar,0)
  pantryOrder(w,action())
  assert.equal(s.sugar,4)
  assert.equal(e.reserve,0)
  assert.equal(e.policy,'reserve')
})

test('the same paid 25s convoy is timely for one loss clock and late for the next',()=>{
  const {w,s,n,view,action}=fork()
  const creek=site(w,'creek')
  const from=createGame(53)
  from.sugar=12
  from.lineage=structuredClone(s.lineage)
  Object.assign(creek,{owner:'us',sim:from})
  w.active=creek.id
  assert.match(order(w,'supply',n.id),/traveling/)
  s.hungry=94.7
  assert.match(view(),/6 from Willow Creek in 25s/)
  assert.match(view(),/convoy is due before a loss/)
  assert.ok(action())
  s.hungry=96.2
  assert.match(view(),/worker could be lost first/)
  s.hungry=94.7
  w.trips[0].interrupted='creek'
  assert.match(view(),/worker could be lost first/)
})
