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
  let session=''
  function post(action,key) {
    return new Promise(resolve=>{
      const req=Readable.from([JSON.stringify(action?{type:'yard',action,key}:{})])
      req.url=action?'/api/order':'/api/join'
      req.method='POST'
      req.headers={host:'localhost',cookie:session,'content-type':'application/json'}
      app.server.emit('request',req,{
        setHeader(name,value) {
          if(name==='Set-Cookie') session=value.split(';')[0]
        },
        writeHead(status) { this.status=status },
        end(data) { resolve({status:this.status,data:JSON.parse(data)}) }
      })
    })
  }
  assert.equal((await post()).status,200)
  db.exec(`
    CREATE TABLE writes (seen INTEGER);
    CREATE TRIGGER count_writes AFTER INSERT ON region BEGIN INSERT INTO writes VALUES(1); END;
  `)
  return {db,post,backup:app.backup,path}
}

test('one world write covers ordered responses and duplicate receipts in the same turn', async t=>{
  const {post,db,backup,path}=await group(t)
  const replies=await Promise.all([post('defend','a'),post('defend','a'),post('defend','b'),post('forage','c')])
  assert.deepEqual(replies.map(r=>r.data.me.home.turn),[1,1,2,3])
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  backup()
  const copy=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.equal(copy.prepare('SELECT count(*) AS n FROM receipts').get().n,3)
  const world=JSON.parse(copy.prepare('SELECT data FROM region').get().data)
  assert.equal(world.players.at(-1).home.turn,3)
  copy.close()
})

test('a rejected command between valid commands cannot spend twice or cancel its neighbors',async t=>{
  const {post,db}=await group(t)
  const replies=await Promise.all([
    post('defend','a'),post('nurse','a'),post('invalid','b'),post('forage','c'),post('defend','a')
  ])
  assert.deepEqual(replies.map(r=>r.status),[200,409,409,200,200])
  const {turn,guards,sugar}=replies.at(-1).data.me.home
  assert.deepEqual({turn,guards,sugar},{turn:2,guards:1,sugar:7})
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,2)
})

test('storage failure rolls back the whole batch before sending any success',async t=>{
  const {post,db}=await group(t)
  db.exec(`CREATE TRIGGER failed_write BEFORE INSERT ON region
    BEGIN SELECT RAISE(ABORT,'test write failure'); END;`)
  const log=t.mock.method(console,'error',()=>{})
  const failed=await Promise.all([post('defend','a'),post('nurse','b')])
  log.mock.restore()
  assert.deepEqual(failed.map(r=>r.status),[500,500])
  assert.equal(db.prepare('SELECT count(*) AS n FROM receipts').get().n,0)
  db.exec('DROP TRIGGER failed_write')
  const retried=await Promise.all([post('defend','a'),post('nurse','b')])
  assert.deepEqual(retried.map(r=>r.data.me.home.turn),[1,2])
  assert.equal(retried.at(-1).data.me.home.sugar,2)
})
