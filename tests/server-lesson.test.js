import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createFrontier} from '../server/index.js'
import {apply,attempt,register,createRegion,snapshot,RuleError} from '../server/region.js'
import {firstLesson,nextLesson} from '../src/founding-plan.js'

for(const species of ['trail','seed','guard','fungus'])test(species+' delegation equals six ordinary orders and one charter on the same tick',()=>{
  const w=createRegion(42),p=register(w),m={species}
  const before=structuredClone(w)
  const cmd=firstLesson(m,{...snapshot(w,p).me,orderKey:'test'})
  assert.deepEqual(Object.keys(cmd).sort(),['actions','key','species','type'])
  for(let i=0;i<=6;i++){
    const step=nextLesson(m,{...snapshot(w,p).me,orderKey:'test'},i)
    if(i<6)assert.equal(cmd.actions[i],step.action)
    apply(w,p,step)
  }
  apply(before,before.players.at(-1),cmd)
  assert.equal(JSON.stringify(before),JSON.stringify(w))
  assert.equal(p.stock,20)
  assert.equal(p.charter,species)
  assert.equal(firstLesson(m,{...snapshot(w,p).me,orderKey:'later'}),null)
})

test('no bad last turn, failed defense, partial nursery or charter can spend any part of a delegation',()=>{
  const w=createRegion(),p=register(w),mentor={species:'trail'}
  const cmd=firstLesson(mentor,{...p,orderKey:'k'})
  function reject(change){
    const before=JSON.stringify(w)
    assert.ok(attempt(w,p,{...cmd,...change}) instanceof RuleError)
    assert.equal(JSON.stringify(w),before)
  }
  reject({species:'unknown'})
  for(const actions of [null,cmd.actions.slice(1),cmd.actions.concat('forage'),Array(6).fill('forage'),
    [...cmd.actions.slice(0,5),'unknown'],['defend','defend','nurse','forage','nurse','defend'],
    ['defend','defend','defend','defend','defend','nurse']])reject({actions})
  apply(w,p,{type:'yard',action:'forage'})
  reject({})
  assert.equal(firstLesson(mentor,{...p,orderKey:'after'}),null)
  assert.equal(nextLesson(mentor,{...p,orderKey:'after'},1).action,'defend')
})

test('lost acknowledgement and pending old key across restart resolve once, with no partial payment',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ants-lesson-')),path=join(dir,'world.db')
  let app,base
  async function start(){
    app=createFrontier({path,seed:42,now:()=>1000})
    app.server.listen(0,'127.0.0.1')
    await once(app.server,'listening')
    base='http://127.0.0.1:'+app.server.address().port+'/api/'
  }
  async function stop(){
    const closed=once(app.server,'close')
    app.server.close()
    await closed
  }
  await start()
  const db=new DatabaseSync(path)
  t.after(async()=>{await stop();db.close();rmSync(dir,{recursive:true})})
  const count=()=>db.prepare('SELECT count(*) n FROM receipts').get().n
  const world=()=>db.prepare('SELECT data FROM region').get().data
  async function send(c,cmd,status=200){
    const route=!c.cookie?'join':cmd?'order':'state'
    const response=await fetch(base+route,{method:route==='state'?'GET':'POST',
      headers:{'Content-Type':'application/json',Cookie:c.cookie??'','X-Ants-Region':'home'},
      body:route==='state'?undefined:JSON.stringify(cmd??{})})
    assert.equal(response.status,status)
    if(route==='join')c.cookie=response.headers.get('set-cookie').split(';')[0]
    return response.json()
  }
  const plan=me=>firstLesson({species:'trail'},me)
  const a={},b={}
  const paid=plan((await send(a)).me),pending=plan((await send(b)).me)
  const bad={...paid,actions:[...paid.actions.slice(0,5),'miss']}
  const initial=world()
  await send(a,bad,409)
  assert.equal(world(),initial)
  assert.equal(count(),0)
  // The real HTTP handler acknowledges only after commit. Lose that
  // response on the socket, leaving the client with its original order.
  app.server.prependOnceListener('request',(_req,res)=>{res.end=()=>res.destroy()})
  await assert.rejects(send(a,paid),TypeError)
  assert.equal(count(),1)
  const committed=world()
  await stop()
  await start()
  const duplicate=await send(a,paid)
  assert.equal(duplicate.me.charter,'trail')
  assert.equal(duplicate.me.stock,20)
  assert.equal((await send(a,bad,409)).code,'stale_order')
  assert.equal((await send(b,pending,409)).code,'stale_order')
  assert.equal(world(),committed)
  assert.equal(count(),1)
  const current=(await send(b)).me
  assert.equal(current.home.turn,0)
  const order=plan(current)
  await send(b,{type:'yard',action:'defend',key:current.orderKey})
  assert.equal((await send(b,order,409)).code,'stale_order')
  const changed=await send(b)
  await send(b,{...order,key:changed.me.orderKey},409)
  assert.equal((await send(b)).me.home.turn,1)
  assert.equal(count(),2)
})
