import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step} from '../src/sim.js'
import {finishShaft} from '../src/entrances.js'
import {pantryPath} from '../src/tunnels.js'
import {prepareTraffic,trafficHTML} from '../src/traffic.js'

function line(n,x=1150,y=1200){
  const s=createGame()
  s.ants=s.ants.filter(a=>!a.rival)
  while(s.ants.length<n)worker(s)
  for(const a of s.ants){
    Object.assign(a,{auto:true,x,y,source:0,task:'forage',path:[{x:x+100,y}]})
  }
  return s
}

test('light traffic, a heavy-food pair and dispersed foragers travel normally',()=>{
  for(const n of [1,2,3]){
    const s=line(n)
    step(s)
    assert.ok(s.ants.every(a=>Math.abs(a.x-1150-70/30)<.0001&&!a.traffic))
  }
  const s=line(10)
  s.ants.forEach((a,i)=>a.y+=i*85)
  prepareTraffic(s)
  assert.ok(s.ants.every(a=>!a.traffic))
})

test('an incoming load has priority and bypassing a jam immediately clears it',()=>{
  const s=line(4,1210)
  const incoming=s.ants.at(-1)
  Object.assign(incoming,{load:'sugar',task:'home',path:[s.home]})
  prepareTraffic(s)
  assert.equal(incoming.traffic,undefined)
  assert.equal(s.ants[0].traffic.ahead,1)
  assert.equal(s.ants[0].traffic.cause,'Nest entrance')
  incoming.task='flee'
  prepareTraffic(s)
  assert.ok(s.ants.every(a=>!a.traffic))
})

test('route and patch queues yield in order, independent of array order and save state',()=>{
  const s=line(8,1460,1060)
  const restored=JSON.parse(JSON.stringify(s))
  restored.ants.reverse()
  for(const run of [s,restored])prepareTraffic(run)
  assert.deepEqual(s.ants,restored.ants.reverse())
  assert.equal(s.ants[0].traffic,undefined)
  assert.equal(s.ants.at(-1).traffic.cause,'Peach harvest')
  for(const a of s.ants){
    a.x+=200
    a.path[0].x+=200
  }
  prepareTraffic(s)
  assert.equal(s.ants.at(-1).traffic.cause,'Narrow trail')
  assert.equal(s.ants.at(-1).traffic.pace,.35)
  for(const a of s.ants)a.auto=false
  prepareTraffic(s)
  assert.ok(s.ants.every(a=>!a.traffic))
})

// Isolate gate demand. Both fruit supplies are effectively unlimited.
// Start in the pantry with no hunger, enemies, births or heat and set a
// high storage goal so every carrier keeps working for all 120 seconds.
function bench(count,east=false){
  const s=line(count)
  Object.assign(s,{capacity:count,rooms:3,brood:[],sugar:25,protein:10,reserve:1000})
  s.foods=s.foods.slice(0,2)
  for(const [id,x] of [[0,1730],[1,810]]){
    Object.assign(s.foods[id],{x,y:1210,amount:500,max:500,kind:'sugar',seen:true})
  }
  if(east)assert.ok(finishShaft(s))
  for(const a of s.ants){
    Object.assign(a,{auto:true,role:'carrier',task:'idle',path:[],source:-1,
      inside:true,walked:pantryPath.slice(),ux:546,uy:116})
  }
  let delayed=0,gates=0,peak=0
  for(let tick=0;tick<120*30;tick++){
    step(s)
    let yielding=0
    for(const a of s.ants){
      if(!a.traffic)continue
      const {pace,cause}=a.traffic
      assert.ok(pace>=.35&&pace<1)
      delayed+=(1-pace)/30
      if(cause==='Nest entrance'||cause==='East shaft')gates+=(1-pace)/30
      yielding++
    }
    peak=Math.max(peak,yielding)
  }
  assert.ok(s.ants.every(a=>a.career.delivered>0))
  return {count,east,loads:s.stats.delivered,peak,
    delay:+delayed.toFixed(2),gateDelay:+gates.toFixed(2)}
}

test('two shafts spread a burst of carriers over the two entrances',t=>{
  const sparse=bench(2),busy=bench(10),split=bench(10,true)
  for(const result of [sparse,busy,split])t.diagnostic(JSON.stringify(result))
  assert.equal(sparse.delay,0)
  assert.ok(busy.delay>0&&busy.gateDelay>0)
  assert.ok(split.gateDelay<busy.gateDelay)
  assert.ok(split.loads>=busy.loads)
})

test('orders retain a recent jam through a save, then clear the stale prompt',()=>{
  const s=line(6)
  s.foods[0].seen=true
  prepareTraffic(s)
  assert.match(trafficHTML(s),/yielding now/)
  assert.match(trafficHTML(s),/Patch 1/)
  assert.match(trafficHTML(s),/east shaft/)
  const restored=JSON.parse(JSON.stringify(s))
  restored.ants.splice(2)
  restored.time+=15
  prepareTraffic(restored)
  const notice=trafficHTML(restored)
  assert.match(notice,/Cleared 15s ago/)
  assert.match(notice,/5 workers slowed/)
  assert.ok(!notice.includes('data-act="watch:'))
  restored.time+=106
  assert.equal(trafficHTML(restored),'')
})

test('hidden rival traffic cannot create help text or delay a forager',()=>{
  const s=line(7)
  for(const a of s.ants.slice(1))Object.assign(a,{rival:true,visible:false})
  prepareTraffic(s)
  assert.ok(s.ants.at(-1).traffic)
  assert.equal(s.ants[0].traffic,undefined)
  assert.equal(trafficHTML(s),'')
})
