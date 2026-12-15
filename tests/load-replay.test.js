import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {createFrontier} from '../server/index.js'
import {advance} from '../server/region.js'

async function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'ants-replay-')),path=join(root,'region.db')
  let stamp=100,cookie,key
  const {server}=createFrontier({path,seed:42,now:()=>stamp})
  const db=new DatabaseSync(path)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{
    server.close()
    await once(server,'close')
    db.close()
    rmSync(root,{recursive:true})
  })
  async function post(cmd,expected=200) {
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+(cmd?'order':'join'),{
      method:'POST',body:JSON.stringify(cmd?{...cmd,key}:{}),
      headers:{'Content-Type':'application/json',Cookie:cookie??''}})
    const state=await res.json()
    assert.equal(res.status,expected,state.error)
    cookie??=res.headers.get('set-cookie').split(';')[0]
    if(!cmd) key=state.me.orderKey
    return state
  }
  await post(null)
  return {db,post,time:t=>{stamp=100+t},
    read:()=>JSON.parse(db.prepare('SELECT data FROM region').get().data)}
}

const stale={type:'yard',action:'invalid'}
const valid={...stale,action:'defend'}

test('rejected reconnects share only elapsed time, never spend or create receipts',async t=>{
  const {post,time,read,db}=await fixture(t)
  const original=read()
  time(7200)
  await Promise.all(Array.from({length:8},()=>post(stale,409)))
  assert.deepEqual(read(),original)
  assert.equal(db.prepare('SELECT count(*) n FROM receipts').get().n,0)
  time(7215)
  const result=await post(valid)
  assert.equal(result.tick,7215)
  assert.equal(result.me.home.guards,1)
  assert.equal((await post(valid)).me.home.guards,1)
  advance(original,7215)
  assert.deepEqual(read().nodes,original.nodes)
  assert.deepEqual(read().routes,original.routes)
})

test('an external SQLite commit invalidates a pending absence replay',async t=>{
  const {post,time,db,read}=await fixture(t)
  time(900)
  await post(stale,409)
  const replacement=read()
  replacement.players.at(-1).name='Restored session'
  db.prepare('UPDATE region SET data=?,stamp=?').run(JSON.stringify(replacement),800)
  assert.equal((await post(valid,409)).code,'stale_order')
  await post(null)
  const result=await post(valid)
  assert.equal(result.tick,200)
  assert.equal(result.me.name,'Restored session')
})

test('a backward wall-clock correction cannot replay future events',async t=>{
  const {post,time}=await fixture(t)
  time(600)
  await post(stale,409)
  time(30)
  const result=await post(valid)
  assert.equal(result.tick,30)
})

test('the one-day ceiling applies once across repeated reconnect attempts',async t=>{
  const {post,time}=await fixture(t)
  time(100000)
  await post(stale,409)
  time(200000)
  assert.equal((await post(valid)).tick,86400)
  time(200015)
  assert.equal((await post(valid)).tick,86415)
})
