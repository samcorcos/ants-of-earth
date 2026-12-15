import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load,dump,version,backupKey,readActive,activeKey,loadArchive} from '../src/save.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {leaveJourney} from '../src/founding.js'
import {settleRed} from '../src/red-region.js'
import {advance,site} from '../src/campaign.js'

const fixture=name=>readFileSync(new URL('./fixtures/saves/'+name+'.json',import.meta.url),'utf8')

for(const name of ['fresh','established','two-nests','beetle','reserved','rose-v3','trace-v4','pulling-v4','scent-v5']){
  const isV2=['beetle','reserved'].includes(name)
  const schema=name.endsWith('-v5')?5:name.endsWith('-v4')?4:name==='rose-v3'?3:isV2?2:1
  test('v'+schema+' '+name+' migrates, simulates a minute and round-trips',()=>{
    const raw=['rose-v3','trace-v4','scent-v5'].includes(name)?gunzipSync(readFileSync(new URL('./fixtures/saves/'+name+'.json.gz',import.meta.url))).toString():fixture(name)
    assert.equal(JSON.parse(raw).version,schema===1?undefined:schema)
    const d=load(raw),w=d.realm
    assert.equal(d.version,version)
    assert.equal(w.nodes.filter(n=>n.owner==='us').length,schema===3?7:['two-nests','scent-v5'].includes(name)?2:1)
    if(name==='scent-v5')assert.equal(d.s.ants[0].scentId,1)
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
    if(name==='trace-v4')assert.equal(site(w).sim.ants.find(a=>a.id===3).auto,true)
    d.s=site(w).sim
    delete site(w).sim
    const text=dump(d)
    assert.equal(JSON.parse(text).version,version)
    assert.deepEqual(load(text),JSON.parse(text))
  })
}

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
