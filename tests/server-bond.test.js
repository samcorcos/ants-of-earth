import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {apply,advance,createRegion,register,snapshot,migrate,VERSION,RuleError} from '../server/region.js'
import {capacity} from '../server/corridor.js'

const old=()=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/bond-v8.json.gz',import.meta.url))))
const fresh=w=>migrate(JSON.parse(JSON.stringify(w)))
const at=(w,t)=>advance(w,t-w.tick)
const compact=(action,id=1)=>({type:'compact',action,id})
const send=compact('send'),keep=compact('keep')
const back=(picker,bonded=true,from=7)=>({type:'compact',action:bonded?'bond':'offer',from,to:6,picker:picker.id})
const order=(w,p,type,from,to)=>apply(w,p,{type,from,to})
function journey(w,p,to) {
  for(const action of ['leave','return'])apply(w,p,{type:'carrier',action,road:'root',to})
}
function found(w,to) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  return p
}
function pick(w,b){
  apply(w,b,{type:'forage',action:'reserveFig',enabled:true,to:6})
  apply(w,b,{type:'forage',action:'move',to:6,x:450,y:205})
}
function opening(t=45){
  const w=createRegion()
  const [a,b,c,d]=[7,6,10,5].map(to=>found(w,to))
  for(const p of [a,c]){
    apply(w,b,{type:'offer',to:p.id})
    apply(w,p,{type:'accept',to:b.id})
  }
  pick(w,b)
  at(w,t)
  return {w,a,b,c,d}
}

test('earned v8 flight keeps its secret and never gains a retroactive bond',()=>{
  // The fixture was written by v8 immediately after these same orders.
  const {w,a,b}=opening()
  apply(w,a,back(b,false))
  apply(w,b,send)
  apply(w,a,keep)
  assert.equal(old().version,8)
  assert.deepEqual({...fresh(w),version:8},old())
  const upgraded=migrate(old())
  assert.deepEqual(upgraded,{...old(),version:VERSION})
  for(let i=0;i<60;i++)advance(upgraded,1)
  advance(w,60)
  assert.deepEqual(fresh(w),fresh(upgraded))
  assert.equal(a.evidence[0].kind,'hoard')
  assert.doesNotMatch(b.milestones.compact.text,/bond/)
})

test('only the sponsor can stake stock and refused, withdrawn or expired offers pay neither side',()=>{
  for(const end of ['cancel','decline','expiry']){
    const {w,a,b,c,d}=opening()
    const control=structuredClone(w)
    const stock=a.stock
    assert.throws(()=>apply(w,c,back(b)),RuleError)
    assert.throws(()=>apply(w,d,back(b,true,5)),RuleError)
    apply(w,a,back(b))
    const terms=snapshot(w,b,0).deals[0].compact
    assert.equal(terms.bonded,true)
    assert.equal(snapshot(w,a,0).me.pledge,5)
    assert.equal(capacity(a),75)
    assert.equal(a.stock,stock-5)
    assert.equal(snapshot(w,d,0).deals.length,0)
    assert.throws(()=>apply(w,a,back(b)),RuleError)
    assert.throws(()=>apply(w,c,send),RuleError)
    if(end==='expiry'){
      at(w,300)
      at(control,300)
    }else apply(w,end==='cancel'?a:b,compact('cancel'))
    assert.throws(()=>apply(w,b,send),RuleError)
    assert.equal(a.figBond,undefined)
    assert.equal(capacity(a),80)
    assert.equal(b.stock,control.players[b.id-1].stock)
    if(end!=='expiry')assert.equal(a.stock,stock-5)
  }
})

test('honouring a bond launches exactly one ordinary escort. The second delivery has no protection',()=>{
  const {w,a,b}=opening()
  apply(w,a,back(b))
  apply(w,b,send)
  const paid=a.stock
  at(w,56)
  assert.equal(a.stock,paid+4)
  assert.equal(a.figBond,undefined)
  assert.equal(w.routes.filter(r=>r.type==='supply'&&r.owner===a.id).length,1)
  assert.equal(snapshot(w,b,0).deals[0].compact.bonded,undefined)
  at(w,120)
  pick(w,b)
  at(w,155)
  apply(w,b,{...send,bonded:true})
  apply(w,a,keep)
  at(w,166)
  assert.doesNotMatch(b.milestones.compact.text,/bond/)
})

test('loss of either stop voids the stake and any hidden diversion, without a payment or public accusation',()=>{
  for(const stop of [6,10]){
    const {w,b,c}=opening()
    apply(w,c,back(b,true,10))
    const rival=found(w,9)
    order(w,c,'claim',10,11)
    at(w,90)
    if(stop===10){
      order(w,c,'claim',10,11)
      for(let i=0;i<2;i++)order(w,rival,'claim',9,10)
    } else {
      order(w,b,'claim',6,2)
      for(let i=0;i<2;i++)order(w,w.players[35],'claim',5,6)
    }
    apply(w,b,send)
    apply(w,c,keep)
    const stock=b.stock
    at(w,104)
    assert.notEqual(w.nodes[stop-1].owner,stop===10?c.id:b.id)
    assert.equal(c.figBond,undefined)
    assert.equal(c.keepFig,undefined)
    assert.equal(!!c.evidence?.some(e=>e.kind==='hoard'),false)
    assert.equal(b.stock,stock)
  }
})

test('a paid bond can save West hedge after a broken promise, but only through a second decision',()=>{
  for(const bonded of [false,true])for(const breach of ['keep','claim']){
    const {w,a,b}=opening(0)
    journey(w,b,6)
    at(w,15)
    order(w,b,'claim',6,2)
    at(w,30)
    order(w,b,'claim',6,5)
    at(w,45)
    apply(w,a,back(b,bonded))
    apply(w,b,send)
    const publicView=JSON.stringify(snapshot(w,b,0))
    if(breach==='keep'){
      apply(w,a,keep)
      assert.equal(JSON.stringify(snapshot(w,b,0)),publicView)
    } else order(w,a,'claim',7,8)
    order(w,b,'supply',2,6)
    at(w,46)
    order(w,b,'raid',6,5)
    const restart=fresh(w)
    at(w,57)
    for(let i=0;i<11;i++)advance(restart,1)
    assert.deepEqual(fresh(w),fresh(restart))
    assert.equal(b.stock,bonded?9:4)
    assert.equal(a.figBond,undefined)
    assert.equal(!!a.evidence?.some(e=>e.kind==='hoard'),breach==='keep')
    const idle=fresh(w)
    if(!bonded){
      assert.throws(()=>order(w,b,'supply',6,2),/5 stores/)
      at(w,60)
    }
    order(w,b,'supply',6,2)
    at(w,71)
    at(idle,71)
    assert.equal(idle.nodes[1].owner,1)
    assert.equal(w.nodes[1].owner,bonded?b.id:1)
    if(bonded)assert.equal(w.nodes[1].guard,1)
  }
})

test('pay on delivery lets both parties hold contested ground when five stock must be spent first',()=>{
  for(const mode of ['bond','pay','eat','gift']){
    const {w,a,b,d}=opening(0)
    const rival=found(w,3)
    journey(w,a,7)
    at(w,15)
    order(w,a,'claim',7,8)
    at(w,30)
    journey(w,a,8)
    at(w,50)
    assert.equal(a.stock,8)
    if(mode!=='gift')apply(w,a,back(b,mode==='bond'))
    if(mode==='bond'||mode==='pay')apply(w,b,send)
    else apply(w,b,{type:'forage',to:6,action:'eatFig'})
    if(mode==='bond')assert.throws(()=>order(w,a,'claim',8,4),RuleError)
    else order(w,a,'claim',8,4)
    at(w,52)
    order(w,rival,'claim',3,4)
    at(w,55)
    order(w,b,'watch',6,5)
    order(w,b,'claim',6,2)
    at(w,60)
    if(mode==='gift')order(w,a,'supply',7,6)
    if(mode==='bond')order(w,a,'claim',8,4)
    at(w,65)
    if(mode==='gift'||mode==='pay')assert.equal(a.stock,mode==='gift'?4:8)
    for(let i=0;i<2;i++)order(w,d,'claim',5,6)
    at(w,78)
    assert.equal(w.nodes[3].owner,mode==='bond'?rival.id:a.id)
    assert.equal(w.nodes[5].owner,mode==='eat'?d.id:b.id)
  }
})

test('collusive keeping costs stock and a guard versus eating at home. Compensation cannot overfill stores',()=>{
  let sponsorView
  for(const full of [false,true]){
    const {w,a,b}=opening()
    apply(w,a,back(b))
    if(full)b.stock=80 // adversarial boundary
    const start=b.stock
    apply(w,b,send)
    const stock=a.stock
    const hidden=fresh(w)
    apply(w,a,keep)
    assert.throws(()=>apply(w,a,keep),RuleError)
    at(w,56)
    assert.equal(a.stock,stock+4)
    assert.equal(b.stock,full?80:start+4)
    assert.equal(w.nodes[5].guard,10)
    assert.match(b.milestones.compact.text,full?/stored 1 of 5/:/stored 5 of 5/)
    assert.equal(hidden.players[a.id-1].figBond,1)
    const seen=JSON.stringify(snapshot(w,a,0))
    if(full)assert.equal(seen,sponsorView)
    else sponsorView=seen
  }
})

test('SQLite v8 upgrade and restored v9 receipt retries cannot post or settle a second stake',async t=>{
  const {createFrontier}=await import('../server/index.js')
  const {DatabaseSync}=await import('node:sqlite')
  const {once}=await import('node:events')
  const {mkdtempSync,copyFileSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'fig-bond-')),path=join(dir,'region.db')
  const sessions={}
  let tick=45,api
  function saved(file){
    const db=new DatabaseSync(file,{readOnly:true})
    const state=JSON.parse(db.prepare('SELECT data FROM region').get().data)
    db.close()
    return state
  }
  async function start(){
    api=createFrontier({path,now:()=>1000000+tick})
    api.server.listen(0,'127.0.0.1')
    await once(api.server,'listening')
  }
  async function stop(){
    if(!api)return
    api.server.close()
    await once(api.server,'close')
    api=null
  }
  async function request(id,cmd,status=200){
    const route=!sessions[id]?'join':cmd?'order':'state'
    const r=await fetch('http://127.0.0.1:'+api.server.address().port+'/api/'+route,{
      method:cmd?'POST':'GET',body:JSON.stringify(cmd),
      headers:{Cookie:sessions[id]??'','Content-Type':'application/json','X-Ants-Region':'home'}})
    const view=await r.json()
    assert.equal(r.status,status,view.error)
    sessions[id]??=r.headers.get('set-cookie').split(';')[0]
    if(status===200)assert.equal(view.me.id,id)
    return view
  }
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
  await start()
  // Reconstruct the four anonymous seats without recording any session keys.
  for(const id of [33,34,35,36])await request(id,{})
  await stop()
  const db=new DatabaseSync(path)
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(old()))
  db.close()
  await start()
  assert.deepEqual(saved(path+'.bak'),old())
  assert.deepEqual(saved(path),migrate(old()))
  tick=120
  let view=await request(34)
  for(const action of ['reserveFig','move']){
    view=await request(34,{type:'forage',to:6,action,key:view.me.orderKey,
      ...(action==='move'?{x:450,y:205}:{enabled:true})})
  }
  tick=150
  const prior=await request(35)
  const bond={...back(view.me,true,10),key:prior.me.orderKey}
  const pledged=await request(35,bond)
  assert.equal(pledged.me.stock,prior.me.stock-5)
  assert.deepEqual(await request(35,bond),pledged)
  await request(35,{...bond,action:'offer'},409)
  const dispatch={...compact('send',2),key:view.me.orderKey}
  const sent=await request(34,dispatch)
  const hidden={...compact('keep',2),key:pledged.me.orderKey}
  await request(35,hidden)
  assert.deepEqual(await request(34),sent)
  api.backup()
  const oracle=saved(path+'.bak')
  assert.equal(oracle.players[34].figBond,2)
  await stop()
  copyFileSync(path+'.bak',path)
  await start()
  await request(35,bond)
  await request(35,hidden)
  const retry=await request(34,dispatch)
  assert.notEqual(retry.me.orderKey,sent.me.orderKey)
  sent.me.orderKey=retry.me.orderKey
  assert.deepEqual(retry,sent)
  tick=162
  const settled=await request(34,dispatch)
  assert.equal(settled.me.stock,sent.me.stock+5)
  assert.equal((await request(35,hidden)).me.stock,pledged.me.stock+4)
  tick=227
  await request(34,dispatch)
  await stop()
  while(oracle.tick<tick)advance(oracle,1)
  assert.deepEqual(saved(path),fresh(oracle))
})

test('an outstanding corridor pledge and a fig bond cannot use the same food or the same pantry space',()=>{
  const {w,a,b}=opening()
  const stock=a.stock
  apply(w,b,{type:'corridor',action:'offer',from:10,via:6,to:7})
  apply(w,a,{type:'corridor',action:'pledge',id:1})
  apply(w,a,back(b))
  assert.equal(a.stock,stock-10)
  assert.equal(capacity(a),70)
  assert.equal(capacity(snapshot(w,a,0).me),70)
  apply(w,a,{type:'corridor',action:'decline',id:1})
  assert.equal(a.stock,stock-5)
  assert.equal(capacity(a),75)
  apply(w,b,send)
  at(w,56)
  assert.equal(a.stock,stock-1)
  assert.equal(capacity(a),80)
})
