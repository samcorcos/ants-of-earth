import {load,version} from '../src/save.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {archiveRun,archiveHTML,restoreRun,rememberShortage} from '../src/archive.js'
import {createGame,command,step} from '../src/sim.js'
import {campaign} from '../src/campaign.js'

const active='ants-of-earth.1'
const key='ants-of-earth.archive.1'
function device(limit=Infinity,total=Infinity){
  const items=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>items.get(k)??null,
    setItem(k,v){
      const others=[...items.entries()].reduce((n,[key,text])=>n+(key===k?0:text.length),0)
      if(v.length>limit||others+v.length>total)throw new DOMException('Full','QuotaExceededError')
      items.set(k,v)
    }
  }})
  return items
}
function game(seed,kind='trail'){
  const s=createGame(seed)
  const realm=campaign(s,kind)
  delete realm.nodes[0].sim
  return {s,realm,muted:true,scents:false}
}

test('switching campaigns preserves both saves and settings',()=>{
  const d=device()
  const first=game(12,'fungus'), second=game(18,'seed')
  first.realm.nodes[1].sim=createGame(111)
  first.realm.ledger.push({name:'Rose Garden',parent:'Oak Hollow',born:24})
  first.realm.nodes[1].sim.lineage={generation:420,speciated:true}
  first.realm.log.push({text:'<img src=x>'})
  const raw=JSON.stringify(first)
  assert.ok(archiveRun(first))
  assert.ok(archiveRun(first))
  assert.equal(JSON.stringify(first),raw)
  assert.equal(JSON.parse(d.get(key)).length,1)
  const html=archiveHTML()
  assert.match(html,/Generation 420/)
  assert.match(html,/Oak Hollow → Rose Garden/)
  assert.match(html,/&lt;img/)
  assert.ok(restoreRun(JSON.parse(d.get(key))[0].id,second))
  assert.equal(JSON.parse(d.get(active)).version,version)
  assert.ok(JSON.parse(d.get(key)).every(r=>r.version===version&&(!r.save||r.save.version===version)))
  assert.deepEqual(load(d.get(active)),load(raw))
  assert.equal(JSON.parse(d.get(key))[0].save.realm.species,'seed')
})

test('extinction story resumes at previous living checkpoint even after a restart',()=>{
  const d=device(), data=game(7)
  const before=JSON.stringify(data)
  d.set(active,before)
  data.s.over=true
  data.s.events.push({text:'Colony lost · sugar exhausted'})
  assert.ok(archiveRun(data))
  d.set(active,JSON.stringify(data))
  assert.ok(archiveRun(data))
  const records=JSON.parse(d.get(key))
  assert.equal(records.length,1)
  assert.match(archiveHTML(),/sugar exhausted/)
  assert.ok(restoreRun(records[0].id,game(13)))
  assert.deepEqual(load(d.get(active)),load(before))
  data.realm.seed=222
  assert.ok(archiveRun(data))
  assert.equal(JSON.parse(d.get(key))[0].save,undefined)
})

test('a last-second autosave still leaves a playable minute to rescue the final worker',()=>{
  const d=device(), run=game(801), {s}=run
  s.sugar=0
  s.hungry=59
  let snapshots=0
  for(let i=0;i<62*30&&!s.over;i++){
    rememberShortage(s,()=>{snapshots++;return run})
    if(s.hungry>=119.9)d.set(active,JSON.stringify(run))
    step(s,1/30)
    run.realm.time=s.time
  }
  assert.equal(snapshots,1)
  assert.equal(s.over,true)
  assert.ok(load(d.get(active)).s.hungry>=119.9)
  assert.ok(archiveRun(run))
  assert.ok(restoreRun(JSON.parse(d.get(key))[0].id,game(18)))
  const retry=load(d.get(active)).s
  assert.ok(retry.hungry>=60&&retry.hungry<60.04)
  const f=retry.foods[0]
  command(retry,{type:'move',x:f.x,y:f.y})
  let ordered=false
  for(let i=0;i<60*30&&!retry.over&&!retry.sugar;i++){
    if(f.seen&&!ordered){
      command(retry,{type:'food',id:0})
      ordered=true
    }
    step(retry,1/30)
  }
  assert.ok(!retry.over&&retry.sugar&&retry.stats.delivered===1)
})

test('recovering or changing colonies discards the previous shortage',()=>{
  const d=device(), run=game(32)
  run.s.sugar=0
  run.s.hungry=84
  rememberShortage(run.s,()=>run)
  run.s.sugar=1
  rememberShortage(run.s,()=>run)
  d.set(active,JSON.stringify(run))
  run.s.over=true
  assert.ok(archiveRun(run))
  assert.equal(JSON.parse(d.get(key))[0].save.s.sugar,1)
})

test('retention limits, blocked storage, corruption and failed restore leave active save intact',()=>{
  const d=device()
  for(let i=0;i<30;i++)assert.ok(archiveRun(game(i)))
  const records=JSON.parse(d.get(key))
  assert.equal(records.length,24)
  assert.equal(records.filter(r=>r.save).length,6)
  assert.ok(d.get(key).length<=1500000)
  const current=game(44)
  current.extra='X'.repeat(1600000)
  d.set(active,JSON.stringify(current))
  assert.equal(restoreRun(records[0].id,current),false)
  assert.equal(d.get(active),JSON.stringify(current))
  assert.ok(archiveRun(current))
  assert.equal(JSON.parse(d.get(key))[0].save,undefined)
  assert.match(archiveHTML(),/Story only/)
  d.set(key,'corrupt')
  assert.equal(archiveRun(current),false)
  assert.equal(d.get(key),'corrupt')
  assert.match(archiveHTML(),/unavailable/)
  const tiny=device(1024)
  assert.ok(archiveRun(game(12)))
  assert.equal(JSON.parse(tiny.get(key))[0].save,undefined)
  device(0)
  assert.equal(archiveRun(game(3)),false)
})

test('running out of space during a swap preserves the selected save and allows retry',()=>{
  const current=game(41), target=game(42)
  target.realm.nodes[1].sim=createGame(43)
  const d=device()
  d.set(active,JSON.stringify(current))
  assert.ok(archiveRun(target))
  const id=JSON.parse(d.get(key))[0].id
  // Archiving the current run only fits after evicting the larger target.
  // Making that target active then exceeds the combined storage quota.
  const full=device(Infinity,d.get(key).length+d.get(active).length+100)
  for(const [k,v] of d)full.set(k,v)
  assert.equal(restoreRun(id,current),false)
  assert.deepEqual(full,d)
  const retry=device()
  for(const [k,v] of full)retry.set(k,v)
  assert.ok(restoreRun(id,current))
  assert.deepEqual(load(retry.get(active)),load(JSON.stringify(target)))
})

test('an active write failure also rolls back routine retention and legacy migration',()=>{
  const d=device()
  for(let seed=1;seed<=6;seed++)assert.ok(archiveRun(game(seed)))
  const records=JSON.parse(d.get(key))
  for(const r of records){delete r.version;delete r.save.version}
  d.set(key,JSON.stringify(records))
  const current=game(7)
  d.set(active,JSON.stringify(current))
  const before=new Map(d)
  const write=localStorage.setItem
  localStorage.setItem=(k,v)=>{
    if(k===active)throw new DOMException('Blocked','SecurityError')
    write(k,v)
  }
  assert.equal(restoreRun(records[0].id,current),false)
  assert.deepEqual(d,before)
})
