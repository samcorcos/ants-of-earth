import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import { createFrontier } from '../server/index.js'

// Feed complete requests to the same listener in one turn. The loopback tests
// in server.test.js exercise actual sockets, whose delivery grouping can vary.
async function group(t) {
  const dir=mkdtempSync(join(tmpdir(),'ants-batch-'))
  const path=join(dir,'region.db')
  const app=createFrontier({path,seed:42,now:()=>100})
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
      const req=Readable.from([JSON.stringify(action?{type:'yard',action,key}:{})])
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
