import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {pledgeOrder} from '../src/pledge.js'
import {localRaidStep,localRaidNote,arriveLocal,redReturn} from '../src/red-region.js'
import {withdrawParty} from '../src/incursion.js'
import {route,point} from '../src/terrain.js'

// The scout watches a long stretch of the slab. Three other sisters
// remain at her entrance, with one more available to feed brood.
function setup(){
  const nodes=['home','garden','house','creek'].map(id=>({id,name:id,owner:'us',sim:createGame()}))
  const s=nodes[0].sim
  s.sugar=20
  s.rival.sugar=18
  for(let i=0;i<3;i++)worker(s,true)
  for(const a of s.ants)if(a.rival)a.wait=200
  Object.assign(s.ants[1],{x:1650,y:1060})
  Object.assign(s.foods[0],{x:1900,y:1200,seen:true})
  command(s,{type:'food',id:0})
  return {nodes,time:0,trips:[],log:[]}
}
function send(w,a,b,kind,duration,data){
  w.trips.push({start:w.time,from:a.id,to:b.id,kind,duration,...data})
}
const log=(w,text)=>w.log.push([w.time,text])
function run(w,seconds){
  const s=w.nodes[0].sim
  for(let t=0;t<seconds;t++){
    for(let i=0;i<30;i++)step(s)
    w.time++
    localRaidStep(w,send,log)
  }
}
function recall(s){
  const a=s.ants[1]
  Object.assign(a,{task:'move',target:point(s.rival),path:route(s,a,s.rival)})
}

function fork(){
  const w=setup()
  run(w,32)
  assert.equal(w.nodes[0].sim.stats.delivered,1)
  return w
}

function repeat(w,detour=false){
  const s=w.nodes[0].sim
  if(detour)command(s,{type:'trail',id:0,points:[{x:1600,y:1480}]})
  command(s,{type:'food',id:0})
  run(w,37)
  recall(s)
  run(w,16)
}

test('two observed trips lead to a raid after the scout returns. A detour preserves both deliveries',()=>{
  const direct=fork(),detour=structuredClone(direct)
  assert.match(localRaidNote(direct.nodes[0].sim),/Detour/)
  repeat(direct)
  repeat(detour,true)
  const s=direct.nodes[0].sim,quiet=detour.nodes[0].sim
  assert.equal(s.stats.delivered,2)
  assert.equal(quiet.stats.delivered,2)
  assert.equal(direct.trips.length,1)
  assert.equal(detour.trips.length,0)
  const [t]=direct.trips
  assert.equal(t.to,t.from)
  assert.equal(t.local,true)
  assert.equal(t.redTeam.length,3)
  assert.ok(!t.redTeam.some(a=>s.ants.some(b=>b.id===a.id)))
  assert.equal(s.rival.outgoing,3)
  assert.equal(quiet.rival.sugar-s.rival.sugar,4)
  run(detour,20)
  assert.equal(localRaidNote(quiet),'')
})

test('an intercepted scout cannot send remote reports and a depleted nest cannot staff a raid',()=>{
  for(const failure of ['lost','poor','few']){
    const w=fork(),s=w.nodes[0].sim
    command(s,{type:'food',id:0})
    run(w,37)
    assert.match(localRaidNote(s),/Two fruit/)
    assert.equal(s.rival.intel.crossings.length,0)
    if(failure==='lost')s.ants.splice(1,1)
    else{
      recall(s)
      if(failure==='few')s.ants.splice(-2)
      else s.rival.sugar=2
    }
    run(w,25)
    assert.equal(w.trips.length,0)
    assert.equal(s.rival.outgoing??0,0)
  }
})

test('a field interception costs named raiders and releases reserved space, even after a field save',()=>{
  const start=fork()
  repeat(start)
  run(start,23)
  for(const rally of [true,false]){
    const w=structuredClone(start)
    let s=w.nodes[0].sim,t=w.trips[0]
    assert.ok(arriveLocal(s,t))
    assert.deepEqual(t.raiders,t.redTeam.map(a=>a.id))
    assert.equal(new Set(s.ants.map(a=>a.id)).size,s.ants.length)
    if(rally){
      for(let i=0;i<4;i++){
        const guard=worker(s)
        Object.assign(guard,{auto:false,x:s.home.x+40})
      }
    }else Object.assign(s.ants[0],{x:640,y:1160,inside:false})
    run(w,6)
    ;({s,t}=JSON.parse(JSON.stringify({s,t})))
    for(let i=0;i<14*30;i++)step(s)
    const blocked=withdrawParty(s,t)
    assert.equal(blocked,rally)
    const n={owner:'us',name:'Oak',sim:s}
    redReturn(n,t,blocked?'scattered':'loot',8)
    assert.equal(s.rival.outgoing,0)
    assert.equal(s.rival.stats.lost,rally?3:0)
    assert.equal(s.ants.filter(a=>t.raiders.includes(a.id)).length,rally?0:3)
    assert.equal(s.ants.some(a=>a.visiting),false)
  }
})

test('local raid shadows require an established network and legacy trips have no invented crew',()=>{
  const w=setup()
  w.nodes.pop()
  run(w,32)
  const s=w.nodes[0].sim
  assert.equal(localRaidNote(s),'')
  const legacy={local:true,to:'house',start:0,duration:45,sourceSeed:s.seed}
  assert.equal(arriveLocal(s,legacy),false)
  const before=s.ants.length
  redReturn(w.nodes[0],legacy,'scattered')
  assert.equal(s.ants.length,before)
  assert.equal(s.rival.stats.lost,0)
})

test('a local raid drains an export pantry, pausing a neighboring shipment until relief',()=>{
  const state=fork()
  repeat(state)
  const s=state.nodes[0].sim
  s.sugar=11
  Object.assign(s.ants[0],{x:650,y:1160,inside:false})
  const w=campaign(s)
  w.trips=state.trips
  const donor=site(w)
  const recipient=site(w,'house')
  recipient.owner='us'
  const other=recipient.sim=createGame(105)
  other.lineage=createLineage()
  prepareHabitat(other,'house')
  pledgeOrder(w,'house',0)
  const guarded=structuredClone(w)
  site(guarded).defense=1
  for(const world of [w,guarded]){
    for(let i=0;i<46*30;i++){
      step(site(world).sim)
      advance(world,1/30)
    }
    assert.equal(site(world).sim.rival.outgoing,0)
    assert.ok(!site(world).sim.ants.some(a=>a.visiting))
  }
  assert.equal(donor.sim.pledge.state,'reserve')
  assert.equal(site(guarded).sim.pledge.state,'packing')
  assert.equal(site(guarded).sim.sugar-donor.sim.sugar,8)
  assert.equal(site(guarded).sim.rival.stats.lost,1)
  assert.equal(site(guarded).defense,0)
})

test('visible encounters name the patch and keep the second sighting after the first fades',()=>{
  let w=setup(),s=w.nodes[0].sim
  s.rival.intel={}
  const observe=(time,delivery)=>{
    s.time=w.time=time
    const a=s.ants[0],f=s.foods[0]
    const position={x:f.x,y:f.y,inside:false}
    Object.assign(a,position,{source:f.id,load:'sugar'})
    a.career.delivered=delivery
    for(const scout of s.ants.filter(a=>a.rival).slice(0,2))
      Object.assign(scout,position,{visible:true})
    localRaidStep(w,send,log)
  }
  observe(0,0)
  // Two scouts seeing the same trip is still just one exposed run.
  assert.ok(localRaidNote(s).includes(s.foods[0].name+' #1. Focus another source'))
  assert.match(w.log.at(-1)[1],/Sightings last 90s/)
  assert.match(localRaidNote(s),/free haulers\. Sighting fades in 90s/)
  // A change of Focus cannot erase an exposed trip. The visible ring
  // ages even if no scout returns and the pantry empties.
  const low=structuredClone(s)
  low.sugar=0
  command(low,{type:'assign',id:0})
  assert.equal(low.focus,0)
  low.time+=89.2
  assert.match(localRaidNote(low),/Sighting fades in 1s/)
  low.time=90
  assert.equal(localRaidNote(low),'')
  observe(85,1)
  assert.match(localRaidNote(s),/Two fruit runs/)
  w=JSON.parse(JSON.stringify(w))
  s=w.nodes[0].sim
  observe(125,2)
  assert.match(localRaidNote(s),/Post a guard/)
  assert.equal(w.trips.length,0,'the scouts have not returned')
  observe(220,3)
  assert.match(localRaidNote(s),/Focus another source/)
})
