import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import { createFrontier } from '../server/index.js'
import { attempt, apply, createRegion, register, RuleError } from '../server/region.js'

// Feed complete requests to the same listener in one turn. The loopback tests
// in server.test.js exercise actual sockets, whose delivery grouping can vary.
async function group(t,now=()=>100) {
  const dir=mkdtempSync(join(tmpdir(),'ants-batch-'))
  const path=join(dir,'region.db')
  const app=createFrontier({path,seed:42,now})
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
  const db=new DatabaseSync(path)
  t.after(async()=>{
    app.server.close()
    await once(app.server,'close')
    db.close()
    rmSync(dir,{recursive:true})
  })
  const clients={a:{},b:{},c:{}}
  function post(action,client) {
    const session=clients[client]
    const key=session.key
    return new Promise(resolve=>{
      const cmd=typeof action==='string'?{type:'yard',action}:action
      const req=Readable.from([JSON.stringify(cmd?{...cmd,key}:{})])
      req.url=action?'/api/order':session.cookie?'/api/state':'/api/join'
      req.method=req.url==='/api/state'?'GET':'POST'
      req.headers={host:'localhost',cookie:session.cookie,'content-type':'application/json'}
      app.server.emit('request',req,{
        setHeader(name,value) {
          if(name==='Set-Cookie') session.cookie=value.split(';')[0]
        },
        writeHead(status) { this.status=status },
        end(text) {
          const data=JSON.parse(text)
          if(!action) session.key=data.me.orderKey
          resolve({status:this.status,data})
        }
      })
    })
  }
  async function refresh() {
    for(const client in clients) assert.equal((await post(null,client)).status,200)
  }
  await refresh()
  db.exec(`
    CREATE TABLE writes (seen INTEGER);
    CREATE TRIGGER count_writes AFTER INSERT ON region BEGIN INSERT INTO writes VALUES(1); END;
  `)
  await refresh()
  return {db,post,backup:app.backup,path,refresh}
}

test('one world write covers ordered responses and duplicate receipts in the same turn', async t=>{
  const {post,db,backup,path}=await group(t)
  const replies=await Promise.all([post('defend','a'),post('defend','a'),post('defend','b'),post('forage','c')])
  assert.deepEqual(replies.map(r=>r.data.me.home.turn),[1,1,1,1])
  assert.deepEqual(replies.map(r=>r.data.me.home.guards),[1,1,1,0])
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  backup()
  const copy=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.equal(copy.prepare('SELECT count(*) AS n FROM receipts').get().n,3)
  const world=JSON.parse(copy.prepare('SELECT data FROM region').get().data)
  assert.deepEqual(world.players.slice(-3).map(p=>p.home.turn),[1,1,1])
  copy.close()
})

test('a rejected command between valid commands cannot spend twice or cancel its neighbors',async t=>{
  const {post,db}=await group(t)
  const replies=await Promise.all([
    post('defend','a'),post('nurse','a'),post('invalid','b'),post('forage','c'),post('defend','a')
  ])
  assert.deepEqual(replies.map(r=>r.status),[200,409,409,200,200])
  const {turn,guards,sugar}=replies.at(-1).data.me.home
  assert.deepEqual({turn,guards,sugar},{turn:1,guards:1,sugar:4})
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
})

test('storage failure rolls back the whole batch before sending any success',async t=>{
  const {post,db,refresh}=await group(t)
  db.exec(`CREATE TRIGGER failed_write BEFORE INSERT ON region
    BEGIN SELECT RAISE(ABORT,'test write failure'); END;`)
  await refresh()
  const log=t.mock.method(console,'error',()=>{})
  const failed=await Promise.all([post('defend','a'),post('nurse','b')])
  log.mock.restore()
  assert.deepEqual(failed.map(r=>r.status),[500,500])
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,0)
  db.exec('DROP TRIGGER failed_write')
  await refresh()
  const retried=await Promise.all([post('defend','a'),post('nurse','b')])
  assert.deepEqual(retried.map(r=>r.data.me.home.turn),[1,1])
  assert.equal(retried.at(-1).data.me.home.sugar,3)
})

test('competing tabs cannot force a world rewrite for every stale key in one batch',async t=>{
  const {post,db}=await group(t)
  const calls=[post('defend','a')]
  for(let i=0;i<20;i++)calls.push(post('forage','a'),post('defend','b'))
  calls.push(post('forage','c'))
  const records=await Promise.all(calls)
  assert.equal(records.filter(r=>r.data.code==='stale_order').length,20)
  assert.equal(records.filter(r=>r.status===200).length,22)
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,3)
  assert.deepEqual(JSON.parse(db.prepare('SELECT data FROM region').get().data).players.slice(-3).map(p=>p.home.turn),[1,1,1])
})

test('a stale-only batch cannot move time, write receipts or leak an advanced world',async t=>{
  let clock=100
  const {post,db}=await group(t,()=>clock)
  await post('defend','a')
  clock=250
  const stale=await Promise.all([post('forage','a'),post('nurse','a')])
  assert.ok(stale.every(r=>r.status===409&&r.data.code==='stale_order'))
  assert.equal(db.prepare('SELECT stamp FROM region').get().stamp,100)
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  clock=120
  const [first,second]=await Promise.all([post('forage','a'),post(null,'a')])
  assert.equal(first.status,409)
  assert.equal(second.data.tick,20)
  assert.equal(second.data.me.home.guards,1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,1)
})

test('a conflict dependent on an uncommitted order is never returned after a write failure',async t=>{
  const {post,db,refresh}=await group(t)
  db.exec(`CREATE TRIGGER veto BEFORE INSERT ON region
    BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;`)
  await refresh()
  const log=t.mock.method(console,'error',()=>{})
  const results=await Promise.all([post('forage','a'),post('defend','a'),post('nurse','b')])
  log.mock.restore()
  assert.deepEqual(results.map(r=>r.status),[500,500,500])
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,0)
  db.exec('DROP TRIGGER veto')
  await refresh()
  assert.equal((await post('defend','a')).data.me.home.guards,1)
})

async function readyGroup(t){
  const groupState=await group(t)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse']){
    await Promise.all(['a','b','c'].map(c=>groupState.post(action,c)))
    await groupState.refresh()
  }
  groupState.db.exec('DELETE FROM writes')
  await groupState.refresh()
  return groupState
}

const found=to=>({type:'found',to})

test('competing founders see earlier arrivals only, and rejected orders leave the key free',async t=>{
  const {post,db}=await readyGroup(t)
  const replies=await Promise.all([
    post(found(5),'a'),post(found(5),'b'),post(found(6),'b'),post(found(7),'c')
  ])
  assert.deepEqual(replies.map(r=>r.status),[200,409,200,200])
  assert.match(replies[1].data.error,/occupied/)
  assert.equal(replies[0].data.nodes[5].owner,0)
  assert.equal(replies[2].data.me.stock,12)
  assert.equal(replies[2].data.nodes[4].owner,replies[0].data.me.id)
  assert.equal(replies[2].data.nodes[6].owner,0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,21)
})

test('a landing rejected because of an earlier founder is withheld if storage rejects the winner',async t=>{
  const {post,db,refresh}=await readyGroup(t)
  db.exec("CREATE TRIGGER veto BEFORE INSERT ON region BEGIN SELECT RAISE(ABORT,'write blocked'); END;")
  await refresh()
  const log=t.mock.method(console,'error',()=>{})
  const replies=await Promise.all([post(found(5),'a'),post(found(5),'b')])
  log.mock.restore()
  assert.deepEqual(replies.map(r=>r.status),[500,500])
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,18)
  db.exec('DROP TRIGGER veto')
  await refresh()
  assert.equal((await post(found(5),'b')).status,200)
})

test('an error inside a worker action still rolls back before replaying independent neighbors',async t=>{
  const {post,db,refresh}=await readyGroup(t)
  await post(found(5),'b')
  await refresh()
  db.exec('DELETE FROM writes')
  await refresh()
  const replies=await Promise.all([post(found(6),'a'),post({type:'forage',action:'teach',to:5},'b'),post(found(7),'c')])
  assert.deepEqual(replies.map(r=>r.status),[200,409,200])
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,21)
  const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
  assert.equal(w.field,undefined)
})

test('eligibility checks for obsolete orders can run against a fully frozen world',()=>{
  const w=createRegion(42)
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:5})
  const freeze=o=>{
    if(!o||typeof o!=='object'||Object.isFrozen(o))return
    Object.freeze(o)
    for(const value of Object.values(o))freeze(value)
  }
  freeze(w)
  for(const cmd of [
    {type:'yard',action:'nurse'},
    {type:'found',to:6},
    {type:'claim',from:5,to:6},
    {type:'raid',from:6,to:5},
    {type:'supply',from:5,to:6},
    {type:'forage',to:6,action:'teach'},
    {type:'offer',to:p.id},
    {type:'policy',policy:'unknown'}
  ]){
    assert.ok(attempt(w,p,cmd) instanceof RuleError,cmd.type)
  }
})
