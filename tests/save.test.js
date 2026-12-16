import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {load,dump,version,backupKey,readActive,activeKey,loadArchive} from '../src/save.js'
import {step,command} from '../src/sim.js'
import {contactOrder} from '../src/contact.js'
import {recordHistory} from '../src/history.js'
import {leaveJourney} from '../src/founding.js'
import {settleRed} from '../src/red-region.js'
import {advance,site} from '../src/campaign.js'
import {departureBlock} from '../src/budding.js'
import {lineageOrder,traits} from '../src/lineage.js'

const fixture=name=>readFileSync(new URL('./fixtures/saves/'+name+'.json',import.meta.url),'utf8')

// Exercise each real save exactly once, including compressed additions.
// Queen incubation has a separate controlled branch below.
const saves=new URL('./fixtures/saves/',import.meta.url)
for(const file of readdirSync(saves).sort()){
  const match=/^(.+)\.json(\.gz)?$/.exec(file)
  if(!match||file==='incubating.json')continue
  const [,name,gz]=match
  const schema=Number(name.match(/-v(\d+)$/)?.[1])||(['beetle','reserved'].includes(name)?2:1)
  test('v'+schema+' '+name+' migrates, simulates a minute and round-trips',()=>{
    const data=readFileSync(new URL(file,saves))
    const raw=(gz?gunzipSync(data):data).toString()
    assert.equal(JSON.parse(raw).version,schema===1?undefined:schema)
    const d=load(raw),w=d.realm
    assert.equal(d.version,version)
    assert.equal(w.nodes.filter(n=>n.owner==='us').length,schema===3||name==='living-road-v11'?7:['two-nests','scent-v5','pledge-v6','kitchen-v6','rose-traffic-v10','relay-watch-v11'].includes(name)?2:1)
    if(name==='rose-traffic-v10'){
      assert.equal(w.tick,59701)
      assert.equal(w.active,'garden')
      assert.equal(d.s.foods[17].seen,true)
      assert.equal(d.s.foods[17].name,'Plum')
      assert.equal(d.s.foods[17].amount,14)
    }
    if(name==='revisit-v11'){
      assert.equal(w.tick,5310)
      assert.equal(d.s.ants[0].career.delivered,1)
      assert.equal(d.s.ants[0].load,'sugar')
      assert.equal(d.s.ants[0].revisit,undefined)
      assert.deepEqual(d.s.firstTrip,{source:0,name:'Peach',repeat:true})
      assert.deepEqual(d.s.foods[0].line,JSON.parse(raw).s.foods[0].line)
    }
    if(name==='living-road-v11'){
      assert.equal(w.tick,110851)
      assert.equal(w.finale.elapsed,60)
      assert.equal(w.finale.roadBook,undefined)
      assert.equal(d.s.ants.find(a=>a.id===d.s.player).number,4)
    }
    if(name==='relay-watch-v11'){
      assert.equal(w.tick,73241)
      assert.deepEqual(d.s.satellite,JSON.parse(raw).s.satellite)
      assert.equal(d.s.satellite.guard,undefined)
      assert.equal(d.s.satellite.loads.length,1)
      assert.equal(d.s.ants.find(a=>a.id===8).task,'escort')
    }
    if(name==='relay-v9'){
      assert.equal(w.tick,25794)
      assert.equal(d.s.satellite.unseen,undefined)
      assert.deepEqual(d.s.satellite,JSON.parse(raw).s.satellite)
      assert.equal(d.s.satellite.loads.length,1)
    }
    if(name==='beetle-call-v8'){
      assert.equal(d.s.liftCall,undefined)
      assert.equal(d.s.ants.find(a=>a.id===d.s.player).task,'waiting')
      assert.equal(d.s.ants[0].load,'sugar')
    }
    if(name==='cultivar-v6'){
      const e=d.s.lineage.economy
      assert.equal(e.culture,'wet')
      assert.equal(e.planting,1)
      assert.equal(e.harvest,1)
      assert.ok(e.progress>0&&e.progress<.2)
      assert.equal(e.harvestAtPlanting,undefined)
      assert.equal(departureBlock(d.s),'')
    }
    if(name==='meal-school-v7'){
      assert.deepEqual(d.s.firstTrip,{source:1,name:'Moth',repeat:true})
      assert.equal(d.s.ants[0].haul.meals,undefined)
      assert.equal(d.s.brood[1].nurses[0].trip.site,'home')
    }
    if(name==='first-trip-v6'){
      assert.deepEqual(d.s.firstTrip,{source:0,name:'Peach'})
      assert.deepEqual(d.s.ants[0].haul,{source:0,loads:5})
    }
    if(name==='redirect-v6'){
      assert.equal(d.s.ants[0].load,'sugar')
      assert.deepEqual(d.s.ants[0].haul,{source:0,loads:1})
      assert.ok(!d.s.ants[0].afterDrop)
    }
    if(name==='lookout-v6'){
      const a=d.s.ants[0]
      assert.equal(a.task,'shadow')
      assert.equal(a.shadowId,d.s.track.offer.worker)
      assert.equal(d.s.track.lookout,undefined)
      assert.equal(d.s.rival.seen,true)
    }
    if(name==='scent-v5')assert.equal(d.s.ants[0].scentId,1)
    if(name==='fed-v6'){
      const sister=d.s.ants.find(a=>a.number===3&&!a.rival)
      assert.deepEqual(sister.career.nurses,[{number:1,hand:true}])
    }
    if(name==='moth-v6'){
      const a=d.s.ants[0]
      assert.equal(a.task,'deposit')
      assert.deepEqual(a.haul,{source:1,loads:0})
      assert.equal(a.load,'protein')
    }
    if(name==='kitchen-v6'){
      const k=d.s.ecology.kitchen
      assert.equal(k.next,'north')
      assert.equal(k.at,65)
      assert.equal(k.singleFile,false)
      assert.equal(k.coveredJam,0)
    }
    if(name==='scout-v6'){
      assert.equal(d.s.recruit.mode,'gate')
      const plum=d.s.recruit.reports[8]
      assert.deepEqual([plum.worker,plum.amount],[1,3])
      assert.equal(plum.peer,undefined)
      assert.equal(plum.redAt,undefined)
    }
    if(name==='gate-v6'){
      assert.equal(d.s.group.mode,'gate')
      assert.equal(d.s.group.members.length,2)
      assert.equal(d.s.gateWatch,undefined)
    }
    if(name==='pledge-v6'){
      assert.equal(d.s.pledge.last.number,7)
      assert.equal(d.s.pledge.packed,1)
      assert.equal(d.s.pledge.emigrant,undefined)
    }
    if(name==='reserved')assert.equal(d.s.lineage.investment,'strong')
    assert.ok([d.s,...w.nodes.map(n=>n.sim)].every(s=>!s?.nurseryAid))
    if(name==='trace-v4')assert.equal(d.s.track.mission.direct,false)
    if(name==='pulling-v4')assert.equal(d.s.drag.step,'pull')
    const initial=w.tick
    site(w).sim=d.s
    for(let i=0;i<1800;i++){
      const {sim}=site(w)
      step(sim,1/30)
      recordHistory(sim)
      advance(w,1/30)
    }
    assert.equal(w.tick,initial+1800)
    if(name==='revisit-v11'){
      assert.equal(d.s.ants[0].career.delivered,2)
      const b=d.s.ants.find(a=>!a.rival&&a.number===2)
      assert.equal(b.career.firstTrip.source,0)
      assert.equal(b.haul.loads,3)
    }
    if(name==='living-road-v11'){
      assert.equal(w.won,true)
      assert.deepEqual([d.s.sugar,d.s.protein],[28,9])
      assert.equal(w.finale.roadBook,undefined)
      assert.equal(w.finale.roadMiss,undefined)
      assert.ok(!w.nodes.some(n=>n.memories?.some(m=>m.roadReturn)))
    }
    if(name==='lookout-v6'){
      assert.equal(site(w).sim.track.lookout,undefined)
      assert.ok(site(w).sim.ants[0].career.escapes>0)
    }
    if(name==='cultivar-v6')assert.equal(site(w).sim.lineage.economy.harvest,2)
    if(name==='gate-v6'){
      assert.equal(site(w).sim.gateWatch,undefined)
      assert.equal(site(w).sim.group,null)
      assert.match(w.log.find(e=>e.time>=1535&&e.text.includes('Red')).text,/scattered Red/)
    }
    if(name==='kitchen-v6'){
      const h=site(w).sim
      assert.equal(h.foods[0].amount,0)
      assert.equal(h.ecology.kitchen.coveredJam,20)
    }
    if(name==='fed-v6'){
      const sister=d.s.ants.find(a=>a.number===3&&!a.rival)
      assert.deepEqual(sister.career.nurses,[{number:1,hand:true}])
    }
    if(name==='moth-v6'){
      assert.equal(site(w).sim.lastHaul.loads,3)
      assert.equal(site(w).sim.lastHaul.reason,'Patch empty')
    }
    if(name==='meal-school-v7'){
      assert.deepEqual(d.s.firstTrip,{source:1,name:'Moth',repeat:true})
      assert.equal(d.s.ants[0].haul.meals,undefined)
      assert.equal(d.s.brood[1].nurses[0].trip.site,'home')
    }
    if(name==='first-trip-v6'){
      const sister=site(w).sim.ants.find(a=>!a.rival&&a.number===2)
      assert.equal(sister.career.firstTrip.patch,'peach')
      assert.equal(sister.haul,undefined)
    }
    if(name==='trace-v4')assert.equal(site(w).sim.ants.find(a=>a.id===3).auto,true)
    d.s=site(w).sim
    delete site(w).sim
    const text=dump(d)
    assert.equal(JSON.parse(text).version,version)
    assert.deepEqual(load(text),JSON.parse(text))
  })
}

test('watching Red needs a real order after migration and retains only well-formed sightings',()=>{
  const raw=gunzipSync(readFileSync(new URL('./fixtures/saves/lookout-v6.json.gz',import.meta.url))).toString()
  const old=JSON.parse(raw)
  old.s.track.lookout={id:0,exits:[{}]}
  const d=load(JSON.stringify(old)),{s,realm:w}=d
  assert.equal(s.track.lookout,undefined)
  function run(seconds){
    site(w).sim=s
    for(let i=0;i<seconds*30;i++){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    delete site(w).sim
    assert.deepEqual(load(dump(d)).s.track,s.track)
  }
  run(2)
  assert.ok(s.track.lookout)
  assert.equal(s.track.lookout.exits,undefined)
  contactOrder(s,'watch-'+s.player,command)
  run(1)
  assert.deepEqual(s.track.lookout.exits,[])
  run(6)
  assert.equal(s.track.lookout.exits.length,1)
  run(6)
  assert.equal(s.track.lookout.exits.length,2)
  for(const bad of [
    h=>{h.post=h.gate},h=>{h.exits[0].time=s.time+1},
    h=>{h.exits[1].id=h.exits[0].id},h=>{h.exits[0].mark=null},
    h=>{h.near={bogus:true}},h=>{h.near={[h.id]:true}}
  ]){
    const copy=structuredClone(d)
    bad(copy.s.track.lookout)
    assert.throws(()=>load(dump(copy)),/Incomplete/)
  }
})

test('quarantine preserves exact bytes, even after reload or a separate failure',()=>{
  const store=new Map()
  const storage={get length(){return store.size},getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  const future=JSON.stringify({version:version+1})
  for(const [i,raw] of ['{',future,'{"s":{}}'].entries()){
    store.set(activeKey,raw)
    const {problem}=readActive(storage)
    assert.equal(problem.newer,raw===future)
    assert.equal(store.get(problem.backup),raw)
    assert.equal(store.get(activeKey),raw)
    assert.equal(store.get(backupKey),'{')
    assert.deepEqual(readActive(storage).problem,problem)
    assert.equal(store.size,i+2)
  }
  store.set(activeKey,'bad')
  storage.setItem=()=>{throw Error('full')}
  assert.equal(readActive(storage).problem.backup,undefined)
  assert.equal(store.get(activeKey),'bad')
})

test('a damaged remote site or future archive cannot be silently discarded',()=>{
  const save=JSON.parse(fixture('two-nests'))
  const archive=[{id:'prior',memories:[],save}]
  assert.equal(loadArchive(JSON.stringify(archive))[0].save.version,version)
  archive[0].version=version+1
  assert.throws(()=>loadArchive(JSON.stringify(archive)),RangeError)
  delete save.realm.nodes.find(n=>n.sim).sim.ants
  assert.throws(()=>load(JSON.stringify(save)))
})

test('sealed chamber round-trips through ordinary hatching and forced inheritance',()=>{
  const raw=fixture('incubating')
  for(const forced of [false,true]){
    const d=load(dump(load(raw))),w=d.realm
    site(w).sim=d.s
    const child=site(w,'garden').sim
    assert.equal(child.ants.filter(a=>!a.rival).length,0)
    const first=child.incubation.first.id
    if(forced)d.s.over=true
    for(let i=0;i<(forced?1:360)&&child.incubation;i++){
      step(site(w).sim,1/30)
      advance(w,1/30)
    }
    assert.equal(w.active,'garden')
    assert.equal(child.incubation,undefined)
    assert.equal(child.firstClutch.scout,3)
    assert.equal(child.foods[3].seen,true)
    assert.equal(child.ants.find(a=>!a.rival).id,first)
    assert.equal(child.founding.emerged,1)
    d.s=child
    delete site(w).sim
    assert.equal(load(dump(d)).s.player,first)
  }
})

test('a missing worker is only valid inside a complete remote chamber',()=>{
  for(const damage of [
    d=>{d.s.ants=d.s.ants.filter(a=>a.rival)},
    (d,c)=>{d.s.incubation=c},
    (d,c)=>{c.at=d.realm.tick+1},
    (d,c)=>{c.at=0},
    (d,c)=>{c.scout=99},
    (d,c)=>{c.first.rival=true},
    (d,c)=>{delete c.first.career},
    (d,c)=>{c.first.id++},
    (d,c,s)=>{s.brood.shift()},
    (d,c,s)=>{delete s.firstClutch},
    (d,c,s)=>{delete s.incubation}
  ]){
    const d=JSON.parse(fixture('incubating')),child=site(d.realm,'garden').sim
    damage(d,child.incubation,child)
    assert.throws(()=>load(JSON.stringify(d)),/Incomplete colony/)
  }
})

test('a background hatch and an occupied Red site survive the same reload',()=>{
  const d=load(fixture('incubating'))
  leaveJourney(d.realm)
  const house=site(d.realm,'house')
  house.owner='red'
  house.stores=10
  settleRed(d.realm,house)
  const restored=load(dump(d)),w=restored.realm
  site(w).sim=restored.s
  for(let i=0;i<360;i++){
    step(restored.s,1/30)
    advance(w,1/30)
  }
  assert.equal(w.active,'home')
  const child=site(w,'garden').sim
  assert.equal(child.incubation,undefined)
  assert.equal(child.ants[0].auto,true)
  assert.equal(child.firstClutch.scout,3)
  assert.equal(site(w,'house').redNest.tick,360)
})

test('unversioned partial histories recover their chart and keep summer milestones',()=>{
  const legacy=JSON.parse(fixture('established'))
  const {won,firsts}=legacy.s.history
  delete legacy.s.history.series
  delete legacy.realm.achieved
  delete legacy.realm.ledger
  const d=load(JSON.stringify(legacy))
  assert.equal(d.s.history.won,won)
  assert.deepEqual(d.s.history.firsts,firsts)
  assert.equal(d.s.history.series[0].time,d.s.time)
  assert.deepEqual(d.realm.ledger,[])
  assert.deepEqual(d.realm.achieved,{})
})

test('invalid lessons, a broken flight or an incomplete remote site never reach the next tick',()=>{
  for(const change of [
    d=>{d.realm.lessons='bad'},
    d=>{d.realm.journey.to='nowhere'},
    d=>{d.realm.nodes.length--},
    d=>{d.s.foods=[]},
    d=>{delete d.s.ants[0].path},
    d=>{Object.assign(site(d.realm,'house'),{owner:'red',redNest:{}})}
  ]){
    const d=JSON.parse(fixture('incubating'))
    change(d)
    assert.throws(()=>load(JSON.stringify(d)),/Incomplete colony/)
  }
})

test('a failure to read storage cannot be mistaken for a new profile',()=>{
  assert.equal(readActive({getItem:()=>{throw Error('blocked')}}).unreadable,true)
  assert.deepEqual(readActive({getItem:()=>null}),{})
})

test('a new cutting waits through restore, then stays ready after harvest and recovery',()=>{
  const old=gunzipSync(readFileSync(new URL('./fixtures/saves/cultivar-v6.json.gz',import.meta.url))).toString()
  const [record]=loadArchive(JSON.stringify([{id:'garden',memories:[],save:JSON.parse(old)}]))
  const d=record.save
  assert.equal(departureBlock(d.s),'')
  assert.equal(lineageOrder(d.s,'bed-line-dry'),'Bed replanted')
  const pending=load(dump(d))
  const e=pending.s.lineage.economy
  assert.equal(e.harvestAtPlanting,1)
  assert.equal(e.garden,1)
  const [entry]=loadArchive(JSON.stringify([{id:'again',memories:[],save:pending}]))
  assert.match(departureBlock(entry.save.s),/Harvest once/)
  for(let frame=0;frame<1799;frame++)traits(pending.s,1/30)
  assert.equal(e.harvest,1)
  assert.match(departureBlock(pending.s),/Harvest once/)
  traits(pending.s,1/30)
  assert.equal(e.harvest,2)
  assert.match(departureBlock(load(dump(pending)).s),/three leaves/)
  for(const bad of [-1,.5,3,null]){
    const damaged=structuredClone(pending)
    damaged.s.lineage.economy.harvestAtPlanting=bad
    const raw=dump(damaged),store=new Map([[activeKey,raw]])
    const {problem}=readActive({length:1,getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)})
    assert.equal(store.get(problem.backup),raw)
    assert.equal(store.get(activeKey),raw)
    assert.throws(()=>loadArchive(JSON.stringify([{id:'broken',memories:[],save:damaged}])))
  }
})

test('a pre-stop moth cannot acquire a dig, a chosen stop survives the tunnel and a minute of play',()=>{
  const old=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/saves/moth-v6.json.gz',import.meta.url))))
  old.s.ants[0].haul.digOnce=true
  const d=load(JSON.stringify(old))
  assert.equal(d.s.ants[0].haul.digOnce,undefined)
  command(d.s,{type:'feed',queue:true,resume:true})
  command(d.s,{type:'dig',queue:true})
  const next=load(dump(d))
  assert.equal(next.s.ants[0].haul.digOnce,true)
  for(let i=0;i<60*30;i++)step(next.s)
  assert.equal(next.s.ants[0].career.dug,1)
  assert.equal(next.s.ants[0].career.fed,1)
  assert.equal(next.s.rooms,1)
  assert.deepEqual(load(dump(next)),JSON.parse(dump(next)))
})


test('a missing cache load survives only with a v10 ledger and two real slots',()=>{
  const raw=gunzipSync(readFileSync(new URL('relay-v9.json.gz',saves))).toString()
  const old=JSON.parse(raw)
  old.s.satellite.unseen=1
  const d=load(JSON.stringify(old))
  const r=d.s.satellite
  assert.equal(r.unseen,undefined)
  r.unseen=r.stolen=1
  assert.deepEqual(load(dump(d)).s.satellite,r)
  for(const unseen of [null,0,-1,.1,'1',2,3]){
    r.unseen=unseen
    assert.throws(()=>load(dump(d)),/Incomplete colony save/)
  }
  r.unseen=1
  for(const stolen of [0,-1,1.1,'1']){
    r.stolen=stolen
    assert.throws(()=>load(dump(d)),/Incomplete colony save/)
  }
  r.stolen=r.unseen=2
  r.loads=[]
  assert.deepEqual(load(dump(d)).s.satellite,r)
  delete r.loads
  assert.throws(()=>load(dump(d)),/Incomplete colony save/)
})

test('a remote colony migrates without inventing pending news',()=>{
  const old=JSON.parse(fixture('two-nests'))
  const raw=gunzipSync(readFileSync(new URL('relay-v9.json.gz',saves))).toString()
  const d=load(JSON.stringify(old))
  d.version=9
  const remote=d.realm.nodes.find(n=>n.id!==d.realm.active&&n.sim)
  remote.sim.satellite={...JSON.parse(raw).s.satellite,unseen:1}
  const restored=load(JSON.stringify(d))
  const r=site(restored.realm,remote.id).sim.satellite
  assert.equal(r.unseen,undefined)
  r.unseen=1
  assert.throws(()=>load(dump(restored)),/Incomplete colony save/)
})

test('only new commands can add a dig to an outbound v10 scent run',()=>{
  const old=JSON.parse(gunzipSync(readFileSync(new URL('dig-v10.json.gz',saves))))
  assert.equal(old.version,10)
  old.s.ants[0].haul.digOnce=true
  const d=load(JSON.stringify(old)),a=d.s.ants[0]
  assert.equal(a.haul.digOnce,undefined)
  command(d.s,{type:'dig',queue:true})
  assert.equal(a.haul.digOnce,true)
  const text=dump(d)
  assert.equal(load(text).s.ants[0].haul.digOnce,true)
  for(const change of [a=>{a.auto=false},a=>{a.haul.source=1},a=>{a.haul.digOnce=1},a=>{a.task='flee'}]){
    const record=JSON.parse(text)
    change(record.s.ants[0])
    assert.throws(()=>load(JSON.stringify(record)))
  }
})

test('shared v7 keeps a real taught turn through a contest a second later and another minute of play',async()=>{
  const {advance,migrate,snapshot,VERSION}=await import('../server/region.js')
  const file=new URL('./fixtures/frontier/ford-v7.json.gz',import.meta.url)
  const prior=JSON.parse(gunzipSync(readFileSync(file)))
  assert.equal(prior.version,7)
  assert.equal(prior.tick,222)
  const w=migrate(structuredClone(prior))
  assert.deepEqual(w,{...prior,version:VERSION})
  const owner=w.nodes[27].owner
  assert.ok(owner)
  const reload=v=>migrate(JSON.parse(JSON.stringify(v)))
  const uninterrupted=reload(w)
  advance(w,1)
  assert.notEqual(w.nodes[27].owner,owner)
  const trace=w.players[owner-1].milestones.loss.trail
  assert.ok(trace.points.some(p=>p.x===712&&p.y===76))
  assert.equal(trace.site,28)
  assert.equal(trace.owner,owner)
  assert.equal(snapshot(w,w.players[owner-1],2).me.milestones.loss.trail.points,undefined)
  const resumed=reload(w)
  advance(resumed,59)
  advance(uninterrupted,60)
  assert.deepEqual(reload(resumed),reload(uninterrupted))
  assert.deepEqual(reload(resumed).players[owner-1].milestones.loss.trail,trace)
})

test('a watch needs a living local Guard, separate from picker and porter',()=>{
  const raw=gunzipSync(readFileSync(new URL('relay-watch-v11.json.gz',saves))).toString()
  const old=JSON.parse(raw)
  old.s.satellite.guard=8
  const d=load(JSON.stringify(old)),s=d.s
  assert.equal(s.satellite.guard,undefined)
  const guard=s.ants.find(a=>a.id===8)
  s.satellite.guard=guard.id
  assert.deepEqual(load(dump(d)).s.satellite,s.satellite)
  for(const id of [null,-1,0,'8',8.25,s.next,s.satellite.inner,s.satellite.outer]){
    s.satellite.guard=id
    assert.throws(()=>load(dump(d)),/Incomplete/)
  }
  s.satellite.guard=8
  for(const edit of [{auto:false},{role:'general'},{health:0},{rival:true},{load:'sugar'},{visiting:true}]){
    const bad=structuredClone(d)
    Object.assign(bad.s.ants.find(a=>a.id===8),edit)
    assert.throws(()=>load(dump(bad)),/Incomplete/)
  }
  s.lineage.species='trail'
  assert.throws(()=>load(dump(d)),/Incomplete/)
})


test('an older road keeps its proof without inventing a replay or a missed handoff',()=>{
  const old=JSON.parse(gunzipSync(readFileSync(new URL('living-road-v11.json.gz',saves))))
  const f=old.realm.finale,n=old.realm.nodes.find(n=>n.memories?.length)
  f.roadBook=true
  f.roadMiss={site:n.id,worker:4,phase:'gate'}
  n.memories[0].roadReturn={run:f.road,role:'first',source:0,placed:1}
  const d=load(JSON.stringify(old))
  assert.equal(d.realm.finale.roadBook,undefined)
  assert.equal(d.realm.finale.roadMiss,undefined)
  assert.equal(site(d.realm,n.id).memories[0].roadReturn,undefined)
  const current=structuredClone(old)
  current.version=version
  const bad=change=>{
    const copy=structuredClone(current)
    change(copy.realm.finale,site(copy.realm,n.id).memories[0])
    assert.throws(()=>load(JSON.stringify(copy)),/Incomplete colony save/)
  }
  bad(f=>delete f.roadBook)
  bad(f=>f.roadMiss.phase='found')
  bad(f=>f.roadMiss.worker=-1)
  bad((_,m)=>m.roadReturn.run='wrong')
  bad((_,m)=>m.roadReturn.role='escort')
  bad((_,m)=>m.roadReturn.source=-1)
  bad((_,m)=>m.path=[])
})

test('v11 cannot invent a pending second walk at the next deposit',()=>{
  const old=JSON.parse(gunzipSync(readFileSync(new URL('revisit-v11.json.gz',saves))))
  old.s.ants[0].revisit={source:0,fell:0,line:[{x:0,y:0}]}
  const d=load(JSON.stringify(old))
  assert.equal(d.s.ants[0].revisit,undefined)
  assert.deepEqual(d.s.foods[0].line,old.s.foods[0].line)
})
