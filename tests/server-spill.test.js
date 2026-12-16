import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createRegion,register,advance,apply,snapshot,migrate,VERSION} from '../server/region.js'
import {cropSight} from '../src/frontier-sight.js'
import {spill,fieldView} from '../server/field.js'

const prior=name=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/'+name+'-v7.json.gz',import.meta.url))))
const old=()=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/cargo-v5.json.gz',import.meta.url))))
const at=(w,t)=>advance(w,t-w.tick)
const restore=w=>migrate(JSON.parse(JSON.stringify(w)))
const scout=w=>w.players[32],owner=w=>w.players[33]
const watch=w=>apply(w,scout(w),{type:'watch',from:4,to:3})
const carrier=(w,action,road)=>apply(w,owner(w),{type:'carrier',to:3,action,road})
const field=(w,p=scout(w))=>snapshot(w,p,0).grounds[0]
const spot=w=>field(w).crops[1]
const walk=(w,to,x=188,y=205)=>apply(w,to===4?scout(w):owner(w),{type:'forage',to,ground:3,action:'move',x,y})

function opening(back='root'){
  const w=createRegion(42)
  for(const to of [4,3]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  return launch(w,back)
}
function launch(w,back){
  at(w,65)
  watch(w)
  at(w,71)
  carrier(w,'leave','root')
  at(w,76)
  carrier(w,'return',back)
  at(w,80)
  return restore(w)
}

test('version 5 fixture is a live return, preserving all orders through the cut and another minute',()=>{
  const before=old()
  assert.equal(before.version,5)
  const w=migrate(old())
  assert.deepEqual(w,{...before,version:VERSION})
  const historical=prior('cargo')
  assert.equal(historical.version,7)
  assert.deepEqual(w,{...historical,version:VERSION})
  anotherMinute(w)
})

function anotherMinute(w){
  let resumed=restore(w)
  for(let i=0;i<60;i++){
    advance(resumed,1)
    resumed=restore(resumed)
  }
  advance(w,60)
  assert.deepEqual(resumed,restore(w))
  assert.equal(spot(w).name,'Seed')
}

test('the same orders from pre-contact v7 earn only Sable’s crop and Cinder’s trip by t80',()=>{
  const start=prior('contact')
  assert.equal(start.version,7)
  assert.equal(start.tick,13)
  const fresh=opening()
  // A world already at v7 uses the new rule on the next harvest. No
  // speculative workers or food get injected into a restored save.
  assert.deepEqual(restore(start),{...start,version:VERSION})
  assert.deepEqual(launch(restore(start),'root'),fresh)
  const earlier=prior('cargo')
  assert.deepEqual(restore(earlier),{...earlier,version:VERSION})
  const expected=structuredClone({...earlier,version:VERSION})
  assert.equal(earlier.nodes[1].guard,7)
  assert.equal(earlier.players[1].stock,28)
  expected.nodes[1].guard--
  expected.players[1].stock+=3
  expected.regions[0].log.splice(3,0,'Sable at Old stump · Fallen fruit delivered · +3 stock.')
  const worker={x:825,y:56,i:1,owner:1,away:true,auto:false,load:null,route:[],steps:[],queue:[],
    trips:0,earned:0,report:'Following your direction.',land:'roots-0-3',site:2,retreat:false,
    returning:false,leg:{start:75,end:84,to:{x:465,y:210}},duty:false,last:75}
  expected.grounds={
    1:{workers:[null,worker],ready:[0,0,0]},
    3:{workers:Array(6).fill(null),ready:[80,0,0]}
  }
  // Includes the world seed, ownership and generation counters, orders,
  // histories, all other players and every private worker field.
  assert.deepEqual(fresh,expected)
  for(const p of earlier.players)for(const scope of [undefined,'home',...earlier.regions.map(r=>r.id)]){
    const before=structuredClone(snapshot(earlier,p,scope))
    const after=snapshot(fresh,fresh.players[p.id-1],scope)
    const local=scope===undefined||scope==='home'||scope===0
    if([1,33,34].includes(p.id))before.nodes.find(n=>n.id===2).guard--
    if(p.id===1){
      if(local)before.grounds.find(f=>f.id===1).workers[1]={...worker,x:625,y:56+154*(5/9)}
      else before.nodes.find(n=>n.id===2).post={away:true,returning:false}
    }
    if(p.id===2){
      before.me.stock+=3
      before.me.food.nextStock+=3
    }
    if(local&&[2,33,34].includes(p.id))before.grounds.find(f=>f.id===3).crops[0].ready=80
    assert.deepEqual(after,before,'viewer '+p.id+' in '+scope)
  }
  assert.deepEqual(fresh,expected)
  assert.deepEqual(earlier,prior('cargo'))
  anotherMinute(fresh)
})


test('only the exposed loaded return seeds one local recovery race, for strictly less than 36 seconds after the cut',()=>{
  const w=migrate(old()),safe=opening('moss')
  at(w,83)
  at(safe,83)
  assert.equal(spot(safe).name,'Seed')
  assert.equal(spot(w).name,'Spilled ration')
  assert.equal(spot(w).until,119)
  assert.equal(spot(w).value,3)
  assert.deepEqual(field(w,owner(w)).crops[1],spot(w))
  assert.equal(snapshot(w,scout(w),0).nodes.find(n=>n.id===3).detour,undefined)
  at(w,118)
  assert.equal(spill(w,w.nodes[3]),false)
  assert.equal(spot(w).name,'Spilled ration')
  at(w,119)
  assert.equal(spot(w).name,'Seed')
  assert.equal(spot(w).value,1)
  at(w,151)
  watch(w)
  at(w,163)
  carrier(w,'leave','root')
  at(w,167)
  assert.match(w.nodes[2].detour.freight.report,/Scout cut/)
  assert.equal(spot(w).name,'Seed')
})

function recovery(){
  let w=migrate(old())
  at(w,83)
  walk(w,4,188,56)
  at(w,97)
  walk(w,4)
  at(w,101)
  assert.equal(spot(w).ready,131)
  assert.equal(spot(w).name,'Seed')
  assert.equal(field(w).workers[1].ration,true)
  const seen=snapshot(w,owner(w),0)
  assert.equal(seen.grounds[0].workers[1].route,undefined)
  assert.match(cropSight(seen,w.nodes[3],w.nodes[2]).detail,/spilled ration/)
  w=restore(w)
  at(w,125)
  assert.equal(field(w).workers[1].earned,3)
  at(w,151)
  watch(w)
  at(w,157)
  carrier(w,'leave','root')
  at(w,159)
  apply(w,scout(w),{type:'forage',to:4,ground:3,action:'teach'})
  at(w,161)
  carrier(w,'return','root')
  at(w,169)
  assert.equal(spot(w).until,205)
  return restore(w)
}

test('rival learns a detour and wins the second ration unless the owner leads a faster counter',()=>{
  const direct=migrate(old())
  at(direct,83)
  walk(direct,4)
  at(direct,93)
  assert.match(field(direct).workers[1].report,/Roots block/)
  assert.equal(field(direct).workers[1].earned,0)
  const wins=recovery(),loses=restore(wins)
  at(loses,170)
  walk(loses,3)
  at(loses,174)
  assert.equal(field(loses,owner(loses)).workers[0].ration,true)
  assert.equal(spot(loses).ready,204)
  at(loses,177)
  assert.match(field(loses).workers[1].report,/Another worker/)
  at(wins,201)
  at(loses,201)
  assert.equal(field(wins).workers[1].earned,6)
  assert.equal(field(loses).workers[1].earned,3)
  assert.equal(field(loses,owner(loses)).workers[0].earned,3)
  assert.equal(scout(wins).stock-scout(loses).stock,3)
  assert.equal(owner(loses).stock-owner(wins).stock,3)
})

test('coast and fig shared patches keep separate seed slots and a spill cannot plant or pay twice',()=>{
  let w=opening()
  const port=w.nodes.find(n=>n.name==='Vancouver Verge')
  assert.ok(spill(w,port))
  assert.ok(spill(w,w.nodes[4]))
  assert.equal(fieldView(w,owner(w),true).crops[2].value,3)
  assert.equal(fieldView(w,owner(w)).crops[1].value,3)
  assert.equal(spot(w).value,1)
  at(w,83)
  w.nodes[2].ground={until:300,base:3,pending:true}
  apply(w,owner(w),{type:'forage',to:3,ground:3,action:'scatter',enabled:true})
  walk(w,3)
  at(w,87)
  w=restore(w)
  at(w,94)
  assert.equal(w.nodes[2].ground.sown,undefined)
  assert.equal(field(w,owner(w)).workers[0].earned,3)
  walk(w,3)
  at(w,105)
  assert.equal(field(w,owner(w)).workers[0].earned,3)
})

test('SQLite upgrade keeps the v5 backup and restores a worker returning with a ration',async t=>{
  const {createFrontier}=await import('../server/index.js')
  const {DatabaseSync}=await import('node:sqlite')
  const {once}=await import('node:events')
  const {mkdtempSync,rmSync,copyFileSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'spill-')),path=join(dir,'region.db')
  let tick=80,api,cookie
  async function start(){
    api=createFrontier({path,seed:42,now:()=>1000000+tick})
    api.server.listen(0,'127.0.0.1')
    await once(api.server,'listening')
  }
  async function stop(){
    if(!api)return
    api.server.close()
    await once(api.server,'close')
    api=null
  }
  async function request(route,cmd){
    const r=await fetch('http://127.0.0.1:'+api.server.address().port+'/api/'+route,{
      method:cmd?'POST':'GET',body:JSON.stringify(cmd),
      headers:{Cookie:cookie??'','Content-Type':'application/json','X-Ants-Region':'home'}})
    assert.equal(r.status,200)
    cookie=r.headers.get('set-cookie')?.split(';')[0]??cookie
    return r.json()
  }
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
  // Recreate the original session order without storing tokens in a fixture.
  await start()
  assert.equal((await request('join',{})).me.id,33)
  cookie=null
  assert.equal((await request('join',{})).me.id,34)
  await stop()
  const db=new DatabaseSync(path)
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(old()))
  db.close()
  await start()
  function saved(file){
    const savedDB=new DatabaseSync(file,{readOnly:true})
    try{return JSON.parse(savedDB.prepare('SELECT data FROM region').get().data)}
    finally{savedDB.close()}
  }
  assert.deepEqual(saved(path+'.bak'),old())
  assert.deepEqual(saved(path),{...prior('cargo'),version:VERSION})
  tick=83
  const s=await request('state')
  const cmd={key:s.me.orderKey,to:3,ground:3,type:'forage',action:'move',x:188,y:205}
  await request('order',cmd)
  tick=87
  assert.equal((await request('state')).grounds[0].workers[0].ration,true)
  api.backup()
  const recovered=saved(path+'.bak')
  assert.deepEqual(recovered,saved(path))
  assert.equal(recovered.tick,87)
  assert.equal(recovered.version,VERSION)
  await stop()
  copyFileSync(path+'.bak',path)
  tick=143
  await start()
  const again=await request('order',cmd)
  assert.equal(again.me.id,34)
  assert.equal(again.grounds[0].workers[0].earned,3)
  assert.equal(again.grounds[0].workers[0].trips,1)
})

test('simultaneous pickups award one ration regardless of command order and reload boundaries',()=>{
  for(const first of [3,4]){
    const w=migrate(old())
    at(w,83)
    walk(w,4,188,56)
    at(w,97)
    walk(w,first)
    walk(w,7-first)
    const pair=w.grounds[3].workers
    assert.equal(pair[0].leg.end,101)
    assert.equal(pair[1].leg.end,101)
    let split=restore(w)
    at(w,101)
    assert.equal(pair[0].ration,true)
    assert.equal(pair[1].load,null)
    assert.equal(w.grounds[3].ready[1],131)
    at(w,300)
    while(split.tick<300){
      advance(split,1)
      if(split.tick%15===0||split.tick===100||split.tick===101)split=restore(split)
    }
    assert.deepEqual(restore(w),restore(split))
    assert.equal(pair[0].earned,3)
  }
})
