import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,writeFileSync,statSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,spawnSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {createFrontier} from '../server/index.js'
import {advance} from '../server/region.js'

const ticket='0123456789abcdef'.repeat(2)
const stamp=100000
async function request(base,route,{cookie='',cmd={},id,signal}={}){
  const post=route==='join'||route==='order'
  const res=await fetch(base+route,{method:post?'POST':'GET',signal,
    headers:{'X-Ants-Region':'home','Content-Type':'application/json',Cookie:cookie,...(id?{'X-Ants-Request':id}:{})},
    body:post?JSON.stringify(cmd):undefined})
  return {status:res.status,state:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]}
}
function stored(path){
  const db=new DatabaseSync(path,{readOnly:true})
  try{
    const row=db.prepare('SELECT data,stamp FROM region').get()
    return {world:JSON.parse(row.data),stamp:row.stamp,
      receipts:db.prepare('SELECT count(*) n FROM receipts').get().n,
      sessions:db.prepare('SELECT count(*) n FROM sessions').get().n}
  }finally{db.close()}
}
async function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'cooperative-')),path=join(dir,'region.db')
  let time=stamp,api,hook
  const server={path,dir,file:path+'.recovering',
    get base(){return 'http://127.0.0.1:'+api.server.address().port+'/api/'},
    set(t){time=stamp+t},
    onClock(fn){hook=fn},
    async start(){
      api=createFrontier({path,seed:42,now:()=>{hook?.();return time}})
      api.server.listen(0,'127.0.0.1')
      await once(api.server,'listening')
    },
    async stop(){
      if(!api)return
      api.server.close()
      await once(api.server,'close')
      api=null
    },
    backup:()=>api.backup(),
    read:()=>stored(path)}
  t.after(async()=>{await server.stop();rmSync(dir,{recursive:true,force:true})})
  await server.start()
  const {cookie,state}=await request(server.base,'join')
  return Object.assign(server,{cookie,key:state.me.orderKey})
}

test('queued polls, new arrivals and duplicate commands keep their order while the clock advances',async t=>{
  const f=await fixture(t),{base,cookie,key}=f
  const original=f.read()
  f.set(7200)
  const first=request(base,'state',{cookie,id:ticket})
  await new Promise(resolve=>f.onClock(resolve))
  const info=await request(base,'progress',{id:ticket})
  assert.equal(info.status,200)
  assert.deepEqual(Object.keys(info.state),['percent'])
  assert.ok(info.state.percent>=0&&info.state.percent<100)
  assert.equal((await request(base,'progress',{id:'f'.repeat(32)})).status,404)
  assert.deepEqual(f.read(),original)
  f.backup()
  assert.deepEqual(stored(f.path+'.bak'),original)
  f.set(7215)
  const cmd={key,type:'yard',action:'defend'}
  const abort=new AbortController()
  const gone=request(base,'join',{signal:abort.signal}).catch(e=>e.name)
  const orders=[request(base,'order',{cookie,cmd}),request(base,'order',{cookie,cmd}),request(base,'join'),request(base,'join')]
  await wait(8)
  abort.abort()
  assert.equal(await gone,'AbortError')
  const prior=await first
  assert.equal(prior.state.me.home.turn,0)
  assert.equal(prior.state.tick,7200)
  const [one,two,newA,newB]=await Promise.all(orders)
  for(const {status,state} of [one,two]){
    assert.equal(status,200)
    assert.equal(state.tick,7215)
    assert.equal(state.me.home.guards,1)
    assert.equal(state.me.home.turn,1)
  }
  assert.notEqual(newA.state.me.id,newB.state.me.id)
  assert.equal(f.read().sessions,3)
  assert.equal(f.read().receipts,1)
  assert.equal((await request(base,'progress',{id:ticket})).status,404)
})

const childScript=`
import {createFrontier} from '${new URL('../server/index.js',import.meta.url)}'
import {once} from 'node:events'
import {existsSync,writeFileSync} from 'node:fs'
const {path,mode,cookie}=JSON.parse(process.argv[1])
const now=()=>{
  if(mode==='stop'&&existsSync(path+'.recovering')){
    writeFileSync(path+'.paused','1')
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,30000)
  }
  return ${stamp}+(mode==='stop'?14400:30)
}
const {server}=createFrontier({path,now})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/api/'
async function post(route,cmd){
  const res=await fetch(base+route,{method:'POST',body:JSON.stringify(cmd),headers:{'Content-Type':'application/json',Cookie:cookie??''}})
  if(res.status!==200)throw Error('Operator request failed')
  return res.json()
}
const state=await post('join',{})
if(mode==='write')await post('order',{key:state.me.orderKey,type:'yard',action:'forage'})
server.close()
`
const args=opts=>['--input-type=module','-e',childScript,JSON.stringify(opts)]

test('a second operator can commit during a replay. Its new state invalidates the draft and the old order key',async t=>{
  const f=await fixture(t),{cookie,key,path}=f
  f.onClock(()=>{
    if(!existsSync(f.file))return
    f.onClock(null)
    const result=spawnSync(process.execPath,args({path,cookie,mode:'write'}),{timeout:30000,encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
  })
  f.set(14400)
  const stale=await request(f.base,'order',{cookie,cmd:{key,type:'yard',action:'defend'}})
  assert.equal(stale.status,409)
  assert.equal(stale.state.code,'stale_order')
  const prior=f.read()
  assert.equal(prior.world.tick,30)
  assert.equal(prior.receipts,1)
  const answer=await request(f.base,'state',{cookie})
  assert.equal(answer.state.me.home.turn,1)
  assert.equal(answer.state.me.home.sugar,8)
  assert.equal(answer.state.me.home.guards,0)
  advance(prior.world,14400-30)
  assert.deepEqual(f.read().world,JSON.parse(JSON.stringify(prior.world)))
})

test('operator interruption preserves only exact pre-order progress. Reopening a pending join creates no extra identities',async t=>{
  const f=await fixture(t),{cookie,path}=f
  const original=f.read()
  await f.stop()
  const child=spawn(process.execPath,args({path,mode:'stop'}),{stdio:'inherit'})
  t.after(()=>{if(child.exitCode===null&&!child.killed)child.kill('SIGKILL')})
  for(let i=0;i<3000&&!existsSync(path+'.paused')&&child.exitCode===null;i++)await wait(20)
  assert.ok(existsSync(path+'.paused'))
  const exit=once(child,'exit')
  child.kill('SIGKILL')
  await exit
  assert.deepEqual(f.read(),original)
  if(process.platform!=='win32')assert.equal(statSync(f.file).mode&0o777,0o600)
  const partial=JSON.parse(readFileSync(f.file))
  assert.equal(partial.done,10800)
  const expected=structuredClone(original.world)
  advance(expected,10800)
  assert.deepEqual(JSON.parse(partial.data),JSON.parse(JSON.stringify(expected)))
  f.set(14400)
  await f.start()
  let seen=0
  f.onClock(()=>{seen++})
  const response=await request(f.base,'state',{cookie})
  assert.equal(response.status,200)
  assert.ok(seen<50,'only the last hour should still need computation')
  assert.equal(f.read().sessions,1)
  assert.equal(f.read().receipts,0)
  assert.equal(existsSync(f.file),false)
  advance(expected,3600)
  assert.deepEqual(f.read().world,JSON.parse(JSON.stringify(expected)))
})

test('a backward correction during replay discards future events and rejects corrupt checkpoint data',async t=>{
  const f=await fixture(t),original=f.read()
  f.onClock(()=>{
    if(existsSync(f.file)){
      f.set(30)
      f.onClock(null)
      writeFileSync(f.file,'interrupted')
    }
  })
  f.set(14400)
  assert.equal((await request(f.base,'state',{cookie:f.cookie})).state.tick,30)
  f.set(630)
  const state=await request(f.base,'state',{cookie:f.cookie})
  assert.equal(state.state.tick,630)
  advance(original.world,630)
  assert.deepEqual(f.read().world,JSON.parse(JSON.stringify(original.world)))
})

test('a discarded join does not mint a session during an active replay or spend the pre-order snapshot',async t=>{
  const f=await fixture(t),original=f.read()
  f.set(3600)
  const controller=new AbortController()
  const start=new Promise(resolve=>f.onClock(resolve))
  const gone=request(f.base,'join',{signal:controller.signal,id:ticket}).catch(error=>error.name)
  await start
  assert.equal((await request(f.base,'progress',{id:ticket})).status,200)
  controller.abort()
  assert.equal(await gone,'AbortError')
  const invalid=await request(f.base,'order',{cookie:f.cookie,cmd:{key:f.key,type:'yard',action:'invalid'}})
  assert.equal(invalid.status,409)
  assert.deepEqual(f.read(),original)
  const joined=await request(f.base,'join')
  assert.equal(joined.status,200)
  assert.equal(joined.state.tick,3600)
  assert.equal(f.read().sessions,2)
  assert.equal(f.read().receipts,0)
})

test('a busy writer at the final commit leaves a retryable order and no authoritative changes',async t=>{
  const f=await fixture(t),original=f.read()
  const db=new DatabaseSync(f.path)
  t.after(()=>db.close())
  // Reserve the write lock from another connection once the reader has
  // released the initial transaction and before its draft can finish.
  let turns=0
  f.onClock(()=>{if(++turns===2)db.exec('BEGIN IMMEDIATE')})
  f.set(1200)
  const cmd={key:f.key,type:'yard',action:'defend'}
  const errors=t.mock.method(console,'error',()=>{})
  const res=await request(f.base,'order',{cookie:f.cookie,cmd})
  assert.equal(res.status,500)
  assert.equal(res.state.error,'Frontier unavailable.')
  assert.match(errors.mock.calls[0].arguments[0].message,/locked/)
  errors.mock.restore()
  db.exec('ROLLBACK')
  assert.deepEqual(f.read(),original)
  const retry=await request(f.base,'order',{cookie:f.cookie,cmd})
  assert.equal(retry.status,200)
  assert.equal(retry.state.tick,1200)
  assert.equal(retry.state.me.home.guards,1)
  assert.equal(f.read().receipts,1)
})
