import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {ecologyView} from '../src/ecology.js'
import {load} from '../src/save.js'
import {traceSugar} from '../src/rose-trace.js'
import {command} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {run,snapshot} from './scout-agreement.js'
import {flight,bringHome,backup} from './rose-trace.js'

const mark=(x,age)=>({x,y:0,strength:1-age/60})
function witness(red={},carrier={},escort=[],trails=[mark(5,4),mark(60,2),mark(105,0)]){
  const a={rival:true,x:0,y:0,task:'scout',health:1,auto:true,visible:true,...red}
  const b={number:1,x:110,y:0,moving:true,load:'sugar',...carrier}
  // Only public positions, cargo and anonymous marks may be used here.
  const s={ants:[a,b,...escort],trails,time:50,events:[]}
  traceSugar(s,(_s,actor,point,task)=>Object.assign(actor,{target:point,task}),
    (s,text)=>s.events.push({time:s.time,text}))
  return {s,a}
}

test('a visible laden carrier and a chain of local marks can divert an unoccupied Red scout',()=>{
  const {s,a}=witness()
  assert.equal(a.task,'trace')
  assert.equal(a.target.x,5)
  assert.equal(a.source,-1)
  assert.match(s.events[0].text,/tracing Worker 01/)
  for(const red of [{visible:false},{visiting:true},{task:'forage'},{task:'flee'},
    {health:.65},{inside:true},{load:'protein'},{cooldown:51}]){
    assert.equal(witness(red).s.events.length,0)
  }
  for(const carrier of [{x:180},{moving:false},{inside:true},{load:null},{load:'protein'}])
    assert.equal(witness({},carrier).a.task,'scout')
  // Neither a fresh isolated mark nor an old or out-of-range stretch is a clue.
  for(const trail of [[],[mark(105,0)],[mark(80,8),mark(60,2),mark(105,0)],
    [mark(105,4),mark(60,2),mark(5,0)],[mark(195,4),mark(150,2),mark(105,0)]])
    assert.equal(witness({}, {}, [], trail).a.task,'scout')
})

test('a local escort matters only while free, and a missing link ends the pursuit',()=>{
  const guard={x:90,y:0}
  assert.equal(witness({}, {}, [guard]).a.task,'scout')
  for(const patch of [{inside:true},{task:'flee'},{load:'sugar'},{cooldown:51},{x:200}]){
    assert.equal(witness({}, {}, [{...guard,...patch}]).a.task,'trace')
  }
  const trace={task:'trace',target:mark(5,4),visible:false}
  assert.equal(witness(trace,{},[],[mark(-45,6),mark(5,4)]).a.target.x,-45)
  assert.equal(witness(trace,{},[],[mark(-45,6)]).a.task,'scout')
  assert.equal(witness({...trace,target:null}).a.task,'scout')
  assert.equal(witness({...trace,target:mark(900,3)}).a.task,'scout')
})

test('the same flight can keep the stem hidden, or expose it and answer with a second defender',()=>{
  const w=flight()
  const direct=bringHome(structuredClone(w),0)
  run(direct,24)
  assert.ok(!site(direct).sim.foods[3].known)
  const escorted=structuredClone(w),es=site(escorted).sim
  const [carrier,,escort]=es.ants.filter(a=>!a.rival)
  command(es,{type:'role',id:escort.id,role:'guard'})
  bringHome(escorted)
  assert.ok(es.contact&&escort.escortId===carrier.id&&dist(escort,carrier)<110)
  run(escorted,26)
  assert.ok(!es.foods[3].known&&es.ecology.rose.banked)
  assert.ok(!es.events.some(e=>e.text.includes('tracing Worker')))
  const alarm=bringHome(w),origin=site(alarm).sim
  assert.match(ecologyView(origin).detail,/An escort can deter scouts/)
  assert.ok(!origin.foods[3].known)
  const {s:restored,realm:other}=load(snapshot(alarm))
  site(other).sim=restored
  backup(other)
  for(const branch of [alarm,other]){
    const s=site(branch).sim,r=s.ants.find(a=>a.rival&&a.task==='trace'),f=s.foods[3]
    const tender=s.ants.find(a=>!a.rival&&a.number===2)
    const reinforced=branch===other
    run(branch,12+13/30) // 138.4, the scout has slipped out of view.
    assert.ok(!r.visible)
    assert.doesNotMatch(ecologyView(s).detail,/An escort can deter scouts/)
    run(branch,3.8) // 142.2, just outside the ordinary food sensing radius
    assert.ok(dist(r,f)>180&&!f.known&&!r.reports[3])
    run(branch,.2)
    assert.ok(dist(r,f)<180&&f.known)
    assert.equal(r.reports[3].amount,4)
    assert.ok(!s.rival.intel.board[3])
    run(branch,1.6)
    assert.equal(s.ecology.rose.guards,reinforced?1:0)
    const text=reinforced?'1 of 2 free to tend':'send 1 more with empty jaws'
    assert.ok(s.events.some(e=>e.text.includes(text)))
    run(branch,1)
    assert.equal(r.task,'flee')
    assert.equal(tender.task,reinforced?'guard':'flee')
    assert.equal(s.ecology.rose.guards,reinforced?2:0)
    assert.ok(!s.rival.intel.board[3])
    run(branch,35)
    assert.ok(s.rival.intel.board[3][reinforced?'guarded':'lone']>s.time)
  }
})


test('a moving scout follows a chain toward older marks without reversing her patrol',()=>{
  assert.equal(witness({moving:true,angle:0}).a.task,'scout')
  assert.equal(witness({moving:true,angle:Math.PI}).a.task,'trace')
})
