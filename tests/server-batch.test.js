import { spot } from '../server/habitat.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import { createFrontier } from '../server/index.js'
import { attempt, apply, advance, createRegion, register, RuleError } from '../server/region.js'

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
  function post(action,client,rejoin=false) {
    const session=clients[client]??={}
    const key=session.key
    return new Promise(resolve=>{
      const cmd=typeof action==='string'?{type:'yard',action}:action
      const req=Readable.from([JSON.stringify(cmd?{...cmd,key}:{})])
      req.url=action?'/api/order':session.cookie&&!rejoin?'/api/state':'/api/join'
      req.method=req.url==='/api/state'?'GET':'POST'
      req.headers={host:'localhost',cookie:session.cookie,'content-type':'application/json'}
      app.server.emit('request',req,{
        setHeader(name,value) {
          if(name==='Set-Cookie') session.cookie=value.split(';')[0]
        },
        writeHead(status) { this.status=status },
        end(text) {
          const data=JSON.parse(text)
          if(!action&&data.me) session.key=data.me.orderKey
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

async function readyGroup(t,now){
  const groupState=await group(t,now)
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

test('a steer sent across pickup cannot split unrelated orders or consume the next key',async t=>{
  let now=100
  const {post,db,refresh}=await readyGroup(t,()=>now)
  await post(found(5),'b')
  await refresh()
  const seed={type:'forage',action:'move',to:5,x:140,y:85}
  assert.equal((await post(seed,'b')).status,200)
  db.exec('DELETE FROM writes')
  await refresh()
  const rows=()=>db.prepare('SELECT count(*) AS n FROM receipts').get().n
  const before=rows()
  now+=3
  const replies=await Promise.all([
    post(found(6),'a'),post({...seed,x:450,y:205},'b'),post(found(7),'c')
  ])
  assert.deepEqual(replies.map(r=>r.status),[200,409,200])
  assert.match(replies[1].data.error,/finish returning/)
  assert.equal(rows(),before+2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM writes').get().n,1)
  now+=4
  assert.equal((await post(seed,'b')).status,200)
  assert.equal(rows(),before+3)
})

test('a late turn on regional ground rejects without touching a frozen worker',()=>{
  const w=createRegion(42),p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  const site=w.nodes.find(n=>!n.owner&&n.id>6)
  apply(w,p,found(site.id))
  const cmd={type:'forage',action:'move',to:site.id,x:188,y:205}
  const {local,i}=spot(w,site)
  cmd.ground=local.id
  cmd.x=i%2?712:188
  apply(w,p,cmd)
  advance(w,4)
  const worker=w.grounds[local.id].workers[i]
  assert.ok(worker.returning)
  Object.freeze(worker)
  assert.match(attempt(w,p,cmd).message,/finish returning/)
})

test('a claim landing before steering retires the old worker before either player can turn',async t=>{
  let now=100
  const {post,db,refresh}=await readyGroup(t,()=>now)
  for(const [id,to] of [['a',15],['b',14],['c',19]])assert.equal((await post(found(to),id)).status,200)
  await refresh()
  now=105
  assert.equal((await post({type:'raid',from:14,to:15},'b')).status,200)
  now=109
  const turn={type:'forage',action:'move',ground:15,to:15,x:190,y:125}
  assert.equal((await post(turn,'a')).status,200)
  now=115
  assert.equal((await post({type:'claim',from:19,to:15},'c')).status,200)
  await refresh()
  const row=()=>db.prepare('SELECT data,stamp FROM region').get()
  const before=row()
  assert.equal(JSON.parse(before.data).grounds[15].workers[0].away,true)
  now=127
  // A wholly rejected turn can see the capture but cannot commit it.
  const loss=await post(turn,'a')
  assert.equal(loss.status,409)
  assert.match(loss.data.error,/nest you own/)
  assert.deepEqual(row(),before)
  const [old,early,other]=await Promise.all([post(turn,'a'),post(turn,'c'),post({type:'policy',policy:'guard'},'b')])
  assert.equal(old.status,409)
  assert.equal(early.status,409)
  assert.match(early.data.error,/Leave one guard/)
  assert.equal(other.status,200)
  const after=JSON.parse(row().data)
  assert.equal(after.tick,27)
  assert.equal(after.grounds[15].workers[0],null)
  now=130
  const newcomer=await post(turn,'c')
  assert.equal(newcomer.status,200)
  const worker=JSON.parse(row().data).grounds[15].workers[0]
  assert.equal(worker.owner,newcomer.data.me.id)
  assert.equal(worker.leg.start,30)
  assert.equal(worker.trips,0)
})

test('two yard orders and the final admission commit together despite later refused arrivals',async t=>{
  let time=100
  const {db,post,refresh}=await group(t,()=>time)
  const state=()=>db.prepare('SELECT data,stamp FROM region').get()
  const w=JSON.parse(state().data)
  for(let i=3;i<255;i++)register(w)
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(w))
  await refresh()
  const wave=()=>Promise.all([
    post('defend','a'),post(null,'d'),post(null,'e'),post('forage','b'),post(null,'f')
  ])
  const sessions=()=>db.prepare('SELECT count(*) n FROM sessions').get().n
  const writes=()=>db.prepare('SELECT count(*) n FROM writes').get().n
  const before=state()
  db.exec("CREATE TRIGGER failed BEFORE INSERT ON region BEGIN SELECT RAISE(ABORT,'test write failure'); END;")
  await refresh()
  const log=t.mock.method(console,'error',()=>{})
  const failed=await wave()
  log.mock.restore()
  assert.deepEqual(failed.map(r=>r.status),[500,500,500,500,500])
  assert.deepEqual(state(),before)
  assert.equal(sessions(),3)
  db.exec('DROP TRIGGER failed')
  await Promise.all([post(null,'a'),post(null,'b')])
  const records=await wave()
  assert.deepEqual(records.map(r=>r.status),[200,200,409,200,409])
  assert.equal(records[1].data.me.id,w.players.length+1)
  for(const i of [2,4])assert.match(records[i].data.error,/Region full/)
  for(const i of [0,3])assert.equal(records[i].data.me.home.turn,1)
  assert.equal(sessions(),4)
  assert.equal(writes(),1)
  const committed=state()
  time+=60
  const rejected=await Promise.all([post(null,'e'),post(null,'f')])
  assert.deepEqual(rejected.map(r=>r.status),[409,409])
  assert.deepEqual(state(),committed)
  assert.equal(sessions(),4)
  assert.equal((await post(null,'d')).data.tick,60)
})

test('two lessons and a colliding manual choice pay once each in one committed group',async t=>{
  const {post,db}=await group(t)
  const actions=['forage','defend','defend','nurse','nurse','nurse']
  const lesson={type:'lesson',actions,species:'trail'}
  const replies=await Promise.all([
    post(lesson,'a'),post('defend','a'),
    post({...lesson,actions:[...actions.slice(0,5),'forage']},'b'),
    post(lesson,'c'),post(lesson,'a')
  ])
  assert.deepEqual(replies.map(r=>r.status),[200,409,409,200,200])
  assert.equal(replies[1].data.code,'stale_order')
  assert.equal(db.prepare('SELECT count(*) n FROM writes').get().n,1)
  assert.equal(db.prepare('SELECT count(*) n FROM receipts').get().n,2)
  const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
  assert.deepEqual(w.players.slice(-3).map(p=>[p.home.turn,p.stock,p.charter]),[[6,20,'trail'],[0,0,undefined],[6,20,'trail']])
})

test('a returning profile and an old receipt read the current state without rewriting settled time',async t=>{
  let time=100
  const {post,db}=await group(t,()=>time)
  const writes=()=>db.prepare('SELECT count(*) n FROM writes').get().n
  const receipts=()=>db.prepare('SELECT count(*) n FROM receipts').get().n
  const send=()=>post('forage','a')
  const first=await send()
  assert.equal(first.status,200)
  assert.equal(writes(),1)
  assert.deepEqual(await send(),first)
  const known=await post(null,'b',true)
  assert.equal(known.status,200)
  assert.equal(known.data.me.home.turn,0)
  assert.equal(writes(),1)
  time+=15
  const late=await send()
  assert.equal(late.data.tick,15)
  assert.equal(late.data.me.home.turn,1)
  assert.equal(writes(),2)
  assert.equal(receipts(),1)
  time+=1
  assert.equal((await post(null,'b',true)).data.tick,16)
  assert.equal(writes(),3)
  const turns=await Promise.all([post(null,'b',true),post('defend','b'),post(null,'b',true),send()])
  assert.deepEqual(turns.map(r=>r.data.me.home.turn),[0,1,1,1])
  assert.equal(writes(),4)
  assert.equal(receipts(),2)
  assert.equal((await post(null,'new')).status,200)
  assert.equal(writes(),5)
  assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,4)
})

test('expired carrier decisions do not roll back a neighboring journey with five seconds left',async t=>{
  let now=100
  const {post,db}=await group(t,()=>now)
  const players=[...'abcdefgh']
  const send=(i,action,road)=>post({type:'carrier',to:i+2,action,road},players[i])
  async function turn(fn,indices=players.map((_,i)=>i)) {
    const replies=await Promise.all(indices.map(fn))
    for(const r of replies)assert.equal(r.status,200,r.data.error)
    return replies
  }
  await turn(i=>post(null,players[i]))
  for(const action of ['defend','defend','forage','nurse','nurse','nurse']){
    await turn(i=>post(action,players[i]))
    await turn(i=>post(null,players[i]))
  }
  await turn(i=>post({type:'found',to:i+2},players[i]))
  await turn(i=>post(null,players[i]))
  await turn(i=>send(i,'leave','root'),[1,3,5])
  now=105
  await turn(i=>send(i,'leave','root'),[2,4,6,7])
  now=111
  await turn(i=>post(null,players[i]))
  const count=table=>db.prepare('SELECT count(*) n FROM '+table).get().n
  const before=count('receipts'),writes=count('writes')
  now=126
  const replies=await Promise.all(players.map((p,i)=>i===0?post(null,p,true):send(i,'return','moss')))
  assert.deepEqual(replies.map(r=>r.status),[200,409,200,409,200,409,200,200])
  for(const i of [1,3,5])assert.match(replies[i].data.error,/before departing Stores/)
  assert.equal(count('receipts')-before,4)
  assert.equal(count('writes')-writes,1)
  const retry=await send(7,'return','moss')
  assert.deepEqual(retry,replies[7])
  const conflict=await send(7,'return','root')
  assert.equal(conflict.status,409)
  assert.equal(conflict.data.code,'stale_order')
  assert.equal(count('receipts')-before,4)
  assert.equal(count('writes')-writes,1)
  now=138
  await post(null,'a')
  const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
  for(const i of [1,3,5])assert.equal(w.nodes[i+1].detour.uses,0)
  for(const i of [2,4,6,7])assert.equal(w.nodes[i+1].detour.uses,1)
})

test('a scout expiring between a read and a sweep cannot split neighboring orders',async t=>{
  let now=100
  const {post,db,refresh}=await group(t,()=>now)
  const send=async (player,order)=>{
    const reply=await post(order,player)
    assert.equal(reply.status,200,reply.data.error)
    return (await post(null,player)).data
  }
  for(const [player,to] of [['a',4],['b',3],['c',7]]){
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])await send(player,action)
    await send(player,{type:'found',to})
  }
  for(const step of [4,5,6])await send('b',{type:'scout',to:3,step})
  await send('b',{type:'teach',to:3})
  now=104
  await send('a',{type:'watch',from:4,to:3})
  now=178
  await send('c',{type:'claim',from:7,to:3})
  now=179
  await send('a',{type:'claim',from:4,to:3})
  now=189
  await refresh()
  const view=await post(null,'b')
  assert.equal(view.data.nodes.find(n=>n.id===3).watched,true)
  const count=table=>db.prepare('SELECT count(*) n FROM '+table).get().n
  const before=count('receipts'),writes=count('writes')
  now=190
  const move=to=>({type:'forage',action:'move',to,ground:3,x:188,y:205})
  const sweep=()=>post({type:'sweep',to:3},'b')
  const replies=await Promise.all([post(move(4),'a'),sweep(),post(move(7),'c')])
  assert.deepEqual(replies.map(r=>r.status),[200,409,200])
  assert.match(replies[1].data.error,/No rival scouts/)
  assert.equal(count('receipts')-before,2)
  assert.equal(count('writes')-writes,1)
  const gate=JSON.parse(db.prepare('SELECT data FROM region').get().data).nodes[2]
  assert.equal(gate.guard,7)
  assert.equal(gate.detour.uses,1)
  assert.deepEqual(await sweep(),replies[1])
  assert.equal(count('writes')-writes,1)
})
