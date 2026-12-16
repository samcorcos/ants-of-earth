import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {caretakerStep,endCaretaking,caretakerHTML} from '../src/caretaker.js'

function family(id='house',size=2){
  const w=campaign(createGame())
  const n=site(w,id),s=createGame(12)
  Object.assign(n,{owner:'kin',sim:s})
  s.lineage=createLineage('trail')
  prepareHabitat(s,id)
  s.ants[0].auto=true
  for(let i=1;i<size;i++)worker(s)
  return {w,n,s}
}
const log=(w,text,id)=>w.log.push({text,id,time:w.time})
function run(w,n,seconds){
  for(let i=1;i<=seconds*30;i++){
    step(n.sim)
    tickHabitat(n.sim)
    w.time+=1/30
    if(++w.tick%30===0)caretakerStep(w,n,log)
  }
}

test('kin sends a real digger while keeping the active nest and its orders intact',()=>{
  const {w,n,s}=family()
  const parent=structuredClone(site(w).sim)
  s.sugar=9
  caretakerStep(w,n,log)
  assert.equal(s.rooms,0)
  assert.equal(s.sugar,9)
  assert.ok(s.ants.some(a=>a.job==='dig'&&a.auto))
  assert.ok(w.log.at(-1).text.includes('chamber'))
  run(w,n,46)
  assert.equal(s.rooms,1)
  assert.equal(s.ants.reduce((d,a)=>d+a.career.dug,0),1)
  assert.deepEqual(site(w).sim,parent)
  assert.equal(w.trips.length,0)
  assert.equal(w.active,'home')
  assert.match(caretakerHTML(w,n),/1 chamber added/)
})

test('the keeper does not move specialists or clear standing focus, reserve or construction',()=>{
  const {w,n,s}=family('garden',8)
  Object.assign(s,{sugar:20,focus:1,reserve:12,buildTo:3})
  for(const a of s.ants.filter(a=>!a.rival))a.role='guard'
  const before=structuredClone(s.ants)
  caretakerStep(w,n,log)
  assert.equal(s.reserve,12)
  assert.equal(s.focus,1)
  assert.equal(s.buildTo,3)
  s.focus=-1
  w.time+=10
  caretakerStep(w,n,log)
  assert.deepEqual(s.ants,before)
  assert.equal(s.ecology.policy,false)
  assert.match(caretakerHTML(w,n),/existing jobs/)
})

test('only implicit reserve targets change and they are restored on exit',()=>{
  const {w,n,s}=family('house',7)
  caretakerStep(w,n,log)
  assert.equal(s.reserve,32)
  endCaretaking(n)
  assert.equal(s.reserve,undefined)
  const report=caretakerHTML(w,n)
  s.stats.delivered++
  assert.equal(caretakerHTML(w,n),report)
  s.reserve=32
  caretakerStep(w,n,log)
  n.owner='us'
  caretakerStep(w,n,log)
  assert.equal(s.reserve,32)
})

test('kin pays for shelter only inside a real warning and cannot spend from its neighbors',()=>{
  const {w,n,s}=family('desert')
  w.climateStart=4500
  Object.assign(s,{sugar:18,protein:3})
  w.time=3800
  caretakerStep(w,n,log)
  assert.equal(s.climateShelter,undefined)
  w.time=3900
  caretakerStep(w,n,log)
  assert.equal(s.climateShelter,4500)
  assert.equal(s.sugar,10)
  assert.equal(s.protein,1)
  assert.equal(n.owner,'kin')
  assert.equal(site(w).sim.sugar,4)
  w.time=3910
  caretakerStep(w,n,log)
  assert.equal(s.sugar,10)
})

test('a dam drains two real sugar, and a loaded worker keeps her delivery',()=>{
  const {w,n,s}=family('creek')
  s.sugar=8
  Object.assign(s.ecology,{age:86,phase:'Water rising'})
  const a=s.ants[0]
  Object.assign(a,{task:'home',load:'protein',source:1})
  const before=structuredClone(a)
  caretakerStep(w,n,log)
  assert.equal(s.sugar,6)
  assert.ok(s.ecology.secured)
  w.time+=9
  caretakerStep(w,n,log)
  assert.deepEqual(a,before)
  assert.equal(s.sugar,6)
  assert.equal(s.ecology.policy,true)
})

test('early recovery is based on known food or real scent range',()=>{
  const {w,n,s}=family()
  s.sugar=1
  s.foods[0].seen=true
  caretakerStep(w,n,log)
  assert.equal(s.ants[0].source,0)
  assert.equal(s.sugar,1)
  run(w,n,23)
  assert.ok(s.stats.delivered)
  const unknown=(x,amount)=>{
    const {w,n,s}=family()
    s.sugar=1
    for(const f of s.foods){f.seen=false;f.x=x;f.y=2000;f.amount=amount}
    caretakerStep(w,n,log)
    assert.equal(s.ants[0].task,'move')
    return s.ants[0].target
  }
  assert.deepEqual(unknown(2600,1),unknown(2400,30))
})

test('a saved independent branch resumes without duplicate reports or repeated spending',()=>{
  const {w,n,s}=family('house',3)
  s.sugar=14
  Object.assign(s.ecology,{age:75,phase:'Breakfast',exposure:85})
  caretakerStep(w,n,log)
  assert.equal(s.sugar,12)
  assert.equal(s.ecology.exposure,0)
  const copy=JSON.parse(JSON.stringify(w))
  const peer=site(copy,'house')
  run(w,n,180)
  run(copy,peer,180)
  assert.deepEqual(JSON.parse(JSON.stringify(n.sim.care)),JSON.parse(JSON.stringify(peer.sim.care)))
  assert.deepEqual(w.log,copy.log)
  assert.equal(s.sugar,peer.sim.sugar)
  assert.ok(s.care.history.length<=6)
})
