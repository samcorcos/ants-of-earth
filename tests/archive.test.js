import {load,version} from '../src/save.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {archiveRun,archiveHTML,restoreRun} from '../src/archive.js'
import {createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'

const active='ants-of-earth.1'
const key='ants-of-earth.archive.1'
function device(limit=Infinity){
  const items=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>items.get(k)??null,
    setItem(k,v){
      if(v.length>limit)throw new DOMException('Full','QuotaExceededError')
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
