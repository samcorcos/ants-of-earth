import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {createFrontier} from '../server/index.js'
import {register} from '../server/region.js'

async function fixture(t) {
  const dir=mkdtempSync(join(tmpdir(),'ants-retention-'))
  const path=join(dir,'test.db')
  let app
  async function start() {
    app=createFrontier({path,seed:42,now:()=>100})
    app.server.listen(0,'127.0.0.1')
    await once(app.server,'listening')
  }
  async function stop() {
    if(!app.server.listening) return
    app.server.close()
    await once(app.server,'close')
  }
  t.after(async()=>{await stop();rmSync(dir,{recursive:true})})
  await start()
  function player() {
    let cookie=''
    return async function request(body,expected=200) {
      const route=body?(body.type?'order':'join'):'state'
      const response=await fetch('http://127.0.0.1:'+app.server.address().port+'/api/'+route,{
        method:body?'POST':'GET',body:JSON.stringify(body),
        headers:{Cookie:cookie,'Content-Type':'application/json'}})
      const data=await response.json()
      assert.equal(response.status,expected,data.error)
      if(response.headers.has('set-cookie')) cookie=response.headers.get('set-cookie').split(';')[0]
      if(expected===409) {
        assert.equal(data.code,'stale_order')
        assert.deepEqual(Object.keys(data).sort(),['code','error'])
      } else assert.ok(data.me.orderKey)
      return data
    }
  }
  return {start,stop,path,player,backup:()=>app.backup()}
}

const defend=key=>({type:'yard',action:'defend',key})
const count=db=>db.prepare('SELECT count(*) n FROM receipts').get().n

test('only the last 32 orders per player can replay, with no keys exposed to other players',async t=>{
  const {player,path}=await fixture(t)
  const a=player(),b=player()
  let state=await a({})
  const other=await b({})
  const first=state.me.orderKey
  assert.ok(!JSON.stringify(other).includes(first))
  await b(defend(first),409)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    state=await a({type:'yard',action,key:state.me.orderKey})
  const orders=[]
  for(let i=0;i<33;i++){
    const order={key:state.me.orderKey,type:'policy',policy:i%2?'harvest':'guard'}
    orders.push(order)
    state=await a(order)
  }
  await a(orders[0],409)
  await a(defend(first),409)
  assert.equal((await a(orders[1])).me.policy,'guard')
  assert.equal((await a(orders.at(-1))).me.orderKey,state.me.orderKey)
  await a({...orders.at(-1),policy:'harvest'},409)
  assert.equal((await b(defend(other.me.orderKey))).me.home.guards,1)
  assert.ok(!JSON.stringify(await b()).includes(state.me.orderKey))
  const db=new DatabaseSync(path,{readOnly:true})
  assert.equal(count(db),33)
  assert.ok(!db.prepare('SELECT data FROM region').get().data.includes('orderKey'))
  db.close()
})

test('restoring a backup cannot revive a post-backup order or a pending tab',async t=>{
  const {player,path,start,stop,backup}=await fixture(t)
  const a=player()
  const first=defend((await a({})).me.orderKey)
  const second=defend((await a(first)).me.orderKey)
  backup()
  const pending=defend((await a(second)).me.orderKey)
  await stop()
  copyFileSync(path+'.bak',path)
  await start()
  await a(second,409)
  await a(pending,409)
  const restored=await a(first)
  assert.equal(restored.me.home.guards,1)
  assert.equal((await a(defend(restored.me.orderKey))).me.home.guards,2)
})

test('a full legacy world upgrades in place and retains an untouched pre-trim backup',async t=>{
  const {player,path,start,stop}=await fixture(t)
  const a=player()
  const {me}=await a({})
  await stop()
  const old=new DatabaseSync(path)
  const world=JSON.parse(old.prepare('SELECT data FROM region').get().data)
  for(let i=1;i<256;i++) register(world)
  old.exec('BEGIN; DROP INDEX receipt_order; PRAGMA user_version=1')
  old.prepare('UPDATE region SET data=?').run(JSON.stringify(world))
  const add=old.prepare('INSERT INTO receipts VALUES(?,?,?)')
  for(let i=0;i<128;i++) {
    const command=defend('legacy-'+i)
    const digest=createHash('sha256').update(JSON.stringify(command,Object.keys(command).sort())).digest('hex')
    for(let id=me.id;id<me.id+256;id++) add.run(id,command.key,digest)
  }
  old.exec('COMMIT')
  old.close()
  await start()
  const db=new DatabaseSync(path,{readOnly:true})
  const before=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.equal(before.prepare('PRAGMA user_version').get().user_version,1)
  assert.equal(count(before),32768)
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,2)
  assert.equal(count(db),8192)
  assert.equal(db.prepare('SELECT count(DISTINCT player) n FROM receipts').get().n,256)
  db.close()
  before.close()
  await a(defend('legacy-95'),409)
  const state=await a(defend('legacy-96'))
  assert.equal(state.me.home.turn,0)
  assert.equal((await a(defend(state.me.orderKey))).me.home.turn,1)
  await a(defend('legacy-96'),409)
})
