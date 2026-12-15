import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {flightWarning,seasonForecast,seasonHTML,seasonOrder,seasonStep} from '../src/seasons-long.js'

function world(time=3900,species='trail'){
  const nodes=['home','house','creek','desert','garden','forest','coast'].map((id,i)=>{
    const s=createGame(42+i)
    s.habitat=id
    s.lineage=createLineage(species)
    s.time=2000
    s.sugar=32;s.protein=6
    s.ants[0].auto=true
    return {id,name:id,owner:'us',sim:s}
  })
  return {time,nodes,log:[]}
}
const node=(w,id='desert')=>w.nodes.find(n=>n.id===id)
const season=(w,time=w.time)=>{
  w.time=time
  seasonStep(w,(w,text,id)=>w.log.push({text,id}))
}

test('no opening changes and a full warning even for a legacy save or voluntary start',()=>{
  const w=world(1799)
  const copy=structuredClone(w)
  season(w)
  assert.equal(seasonHTML(w),'')
  seasonOrder(w,'start')
  assert.deepEqual(w,copy)
  season(w,1800)
  assert.match(seasonHTML(w),/climate:start/)
  seasonOrder(w,'start')
  assert.equal(w.climateStart,2400)
  const old=world(90000)
  assert.equal(seasonForecast(old,node(old)).startsIn,600)
  season(old)
  assert.equal(old.climateStart,90600)
  assert.equal(old.log.length,1)
  assert.equal(node(old).sim.climate,undefined)
  season(old,90599)
  assert.equal(seasonForecast(old,node(old)).startsIn,1)
})

test('forecasts rotate through drought and rain, leaving refuges and a recovery interval',()=>{
  const w=world()
  season(w)
  for(const [index,id] of ['desert','coast','garden','forest'].entries()){
    const at=4500+2040*index
    season(w,at)
    const f=seasonForecast(w,node(w,id))
    assert.equal(f.level,2)
    assert.equal(f.phase,index%2?'rain':'drought')
    assert.equal(f.peakIn,360)
    assert.equal(f.peakLeft,540)
    assert.equal(f.endsIn,1080)
    assert.equal(node(w,'home').sim.climate,undefined)
    assert.equal(node(w,'house').sim.climate,undefined)
    assert.equal(node(w,'creek').sim.climate.level,1)
    season(w,at+1080)
    assert.equal(node(w,id).sim.climate,undefined)
    assert.equal(seasonForecast(w,node(w,id)).phase,'calm')
    assert.equal(seasonForecast(w,node(w,id)).startsIn,960)
  }
})

test('field exposure depends on species and inherited adaptation, not just a map label',()=>{
  const seed=world(3900,'seed'),fungus=world(3900,'fungus')
  assert.ok(seasonForecast(seed,node(seed)).extra<seasonForecast(fungus,node(fungus)).extra)
  node(fungus).sim.lineage.genes.climate=1
  season(fungus)
  season(fungus,4500)
  assert.equal(node(fungus).sim.energy,.16)
  assert.equal(node(fungus,'home').sim.energy,0)
  assert.ok(node(fungus).sim.rival.energy>0)
})

test('preparation spends local resources once, survives saves and preserves a contested crop',()=>{
  const w=world()
  season(w)
  const s=node(w).sim
  const copy=structuredClone(w)
  seasonOrder(w,'prepare','house')
  assert.deepEqual(w,copy)
  assert.match(seasonHTML(w),/climate:prepare:desert/)
  seasonOrder(w,'prepare','desert')
  seasonOrder(w,'prepare','desert')
  assert.equal(s.sugar,24)
  assert.equal(s.protein,4)
  season(w,4500)
  const restored=JSON.parse(JSON.stringify(w))
  for(const x of [w,restored]){
    const patch=node(x).sim
    patch.foods[3].amount=0
    season(x,4860)
    assert.equal(patch.climate.closed,true)
    assert.equal(patch.foods[3].amount,3)
    assert.ok(patch.foods[3].seen)
    assert.equal(patch.sugar,24)
    assert.ok(!patch.foods.some(p=>p.kind==='sugar'&&p.id!==3&&p.amount))
    season(x,4905)
    assert.equal(patch.foods[3].amount,6)
    season(x,5400)
    assert.equal(patch.climate.closed,false)
  }
  assert.deepEqual(restored,w)
})

test('closure leaves carriers, stored food and guarded honeydew intact; a late order cannot undo it',()=>{
  const w=world()
  season(w)
  const s=node(w,'garden').sim
  s.ants[0].load='sugar'
  s.focus=0
  Object.assign(s.foods[3],{name:'Honeydew',amount:4})
  season(w,4500+2*2040+360)
  assert.equal(s.ants[0].load,'sugar')
  assert.equal(s.sugar,32)
  assert.equal(s.focus,-1)
  assert.equal(s.foods[3].amount,4)
  assert.equal(s.foods[0].amount,0)
  assert.match(seasonOrder(w,'prepare','garden'),/before the peak/)
  assert.equal(s.sugar,32)
})

test('flight warning is advisory and expires once the peak passes',()=>{
  const w=world()
  season(w)
  const n=node(w)
  n.owner='wild'
  delete n.sim
  assert.match(flightWarning(w,n),/Delay the flight for 25:00/)
  season(w,4950)
  assert.match(flightWarning(w,n),/has lost exposed fruit/)
  assert.match(seasonHTML(w),/Founding risk/)
  season(w,5400)
  assert.equal(flightWarning(w,n),'')
})

test('the same six workers can survive a failed harvest by gathering sheltered fruit',()=>{
  const w=world()
  season(w)
  season(w,4859)
  const s=node(w).sim
  s.sugar=9
  s.capacity=6
  s.brood=[]
  s.larvae=0
  s.pupae=0
  for(let i=0;i<5;i++)worker(s)
  const protectedNest=structuredClone(w)
  seasonOrder(protectedNest,'prepare','desert')
  for(const state of [w,protectedNest]){
    const patch=node(state).sim
    for(let t=4860;t<5400;t++){
      season(state,t)
      for(let i=0;i<30;i++)step(patch)
    }
  }
  const saved=node(protectedNest).sim
  assert.equal(s.over,true)
  assert.equal(saved.over,false)
  assert.ok(saved.stats.delivered>20)
  assert.ok(saved.sugar>0)
  assert.equal(saved.stats.lost,0)
})
