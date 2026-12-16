import {assignment,band} from '../src/frontier-assignment.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,apply,createRegion,register,snapshot,migrate,RuleError,VERSION} from '../server/region.js'

const old=()=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/assignment-v6.json.gz',import.meta.url))))
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const at=(w,t)=>advance(w,t-w.tick)
const post=w=>w.shore.workers[1]
const retain=(enabled=true)=>({type:'forage',to:53,action:'retain',occupation:0,generation:2,enabled})
const berry=to=>({type:'forage',action:'move',to,x:400,y:205})
const verge=w=>w.players[32],ridge=w=>w.players[33]
function opening(){
  const w=migrate(old())
  at(w,200)
  apply(w,ridge(w),berry(50))
  at(w,210)
  apply(w,verge(w),{type:'practice',job:'roads',from:53})
  return w
}

test('the v6 return preserves the current shift without assigning historical gate totals to one individual',()=>{
  const saved=old(),w=migrate(old())
  assert.equal(saved.version,6)
  assert.deepEqual(w,{...saved,version:VERSION})
  assert.equal(post(w).trips,3)
  assert.throws(()=>apply(w,verge(w),{...retain(),runs:3}),RuleError)
  assert.equal(post(w).leg.end,198)
  const stepped=reload(w)
  at(w,255)
  for(let i=0;i<60;i++)advance(stepped,1)
  assert.deepEqual(reload(stepped),reload(w))
})

test('a trained individual can stay through one handoff. Orders cannot change her work, traits or deadline',()=>{
  const w=opening()
  const p=post(w)
  assert.deepEqual([p.runs,p.trips,p.cohort.generation],[1,4,1])
  assert.equal(band(p),'Field worker 2 · 1 taught delivery')
  const choice=()=>assignment(w.nodes[52],p,w.tick,bias=>bias<0?'8s wet':'11s wet')
  assert.match(choice().text,/30s to choose.*Worker 2 takes 8s wet.*Worker 3 takes 11s wet/)
  assert.deepEqual({type:'forage',to:53,...choice().order},retain(true))
  const snapshotPost=structuredClone(p)
  const a=verge(w)
  for(const c of [{generation:3},{occupation:2},{enabled:1}])assert.throws(()=>apply(w,a,{...retain(),...c}),RuleError)
  assert.throws(()=>apply(w,ridge(w),retain()),RuleError)
  apply(w,a,{...retain(),runs:100,bias:999})
  assert.deepEqual(p,{...snapshotPost,keptFor:2})
  assert.equal(choice().button,'Switch to Worker 3')
  const seen=snapshot(w,ridge(w),4).shore.workers[1]
  for(const key of ['cohort','keptFor','runs','paths'])assert.equal(seen[key],undefined)
  apply(w,a,retain(false))
  assert.deepEqual(p,snapshotPost)
  apply(w,a,retain())
  at(w,240)
  assert.equal(choice().order,undefined)
  assert.match(a.milestones.brood.text,/worker 2 keeps her post/)
  assert.throws(()=>apply(w,a,retain(false)),RuleError)
  apply(w,a,{type:'rear',to:53,source:'mixed'})
  assert.throws(()=>apply(w,a,{...retain(),generation:3}),RuleError)
  at(w,300)
  apply(w,a,berry(53))
  assert.equal(p.cohort.generation,3)
  assert.equal(p.keptFor,undefined)
  assert.equal(p.runs,undefined)
})

test('the same trained worker wins in Wet, her successor wins in Dry, a direct competitor beats both in Dry',()=>{
  for(const keep of [true,false]){
    const w=opening()
    if(keep)apply(w,verge(w),retain())
    for(const [start,direct] of [[270,false],[300,false],[300,true]]){
      const v=reload(w)
      at(v,start)
      const p=post(v),earned=p.earned
      apply(v,verge(v),berry(53))
      apply(v,ridge(v),direct?berry(50):{type:'forage',action:'teach',to:50})
      const fit=keep===(start===270)
      assert.equal(p.cohort.generation,keep?1:2)
      assert.equal(p.cohort.firstTrip,keep?195:start)
      assert.equal(p.runs,keep?1:undefined)
      assert.equal(p.leg.end-start,fit?8:11)
      assert.equal(p.paths.length,1)
      at(v,start+6)
      assert.equal(v.shore.workers[0].leg.end-start,direct?7:10)
      const again=reload(v)
      at(again,start+26)
      assert.equal(post(again).earned-earned,!direct&&fit?(start===270?6:2):0)
      assert.equal(post(again).away,false)
    }
  }
})

test('a field worker cannot also cross a border with a claim. Capture removes her and her load',()=>{
  const w=opening()
  apply(w,verge(w),retain())
  at(w,240)
  const enemy=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,enemy,{type:'yard',action})
  apply(w,enemy,{type:'found',to:57})
  at(w,270)
  apply(w,verge(w),berry(53))
  const n=w.nodes[52]
  assert.equal(n.guard,11)
  apply(w,verge(w),{type:'claim',from:53,to:20})
  assert.equal(n.guard,6)
  assert.equal(w.routes.find(r=>r.from===53&&r.to===20).arrival,473)
  const defended=reload(w)
  apply(w,verge(w),{type:'claim',from:53,to:54})
  assert.equal(n.guard,1)
  assert.throws(()=>apply(w,verge(w),{type:'watch',from:53,to:57}),RuleError)
  apply(w,enemy,{type:'claim',from:57,to:53})
  at(w,281)
  assert.equal(post(w).load,1)
  const fallen=reload(w)
  at(fallen,282)
  assert.equal(fallen.nodes[52].owner,enemy.id)
  assert.equal(post(fallen),null)
  assert.equal(fallen.nodes[52].family,undefined)
  assert.throws(()=>apply(fallen,verge(fallen),berry(53)),RuleError)
  at(fallen,310)
  assert.equal(post(fallen),null)
  at(defended,310)
  assert.equal(post(defended).keptFor,2)
  assert.equal(post(defended).earned,post(w).earned+6)
})

test('an accepted assignment survives upgrading, logout, a cold maturity and a duplicate after backup restore',async t=>{
  const {createFrontier}=await import('../server/index.js')
  const {DatabaseSync}=await import('node:sqlite')
  const {once}=await import('node:events')
  const {mkdtempSync,rmSync,copyFileSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'band-')),path=join(dir,'region.db')
  let tick=195,api,cookie
  async function start(){
    api=createFrontier({path,seed:46,now:()=>1000000+tick})
    api.server.listen(0,'127.0.0.1')
    await once(api.server,'listening')
  }
  async function stop(){
    if(!api)return
    api.server.close()
    await once(api.server,'close')
    api=null
  }
  async function request(route,cmd,status=200){
    const r=await fetch('http://127.0.0.1:'+api.server.address().port+'/api/'+route,{
      method:cmd?'POST':'GET',body:JSON.stringify(cmd),
      headers:{Cookie:cookie??'','Content-Type':'application/json','X-Ants-Region':'home'}})
    assert.equal(r.status,status)
    cookie=r.headers.get('set-cookie')?.split(';')[0]??cookie
    return r.json()
  }
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
  await start()
  assert.equal((await request('join',{})).me.id,33)
  await stop()
  const db=new DatabaseSync(path)
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(old()))
  db.close()
  await start()
  const prior=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.deepEqual(JSON.parse(prior.prepare('SELECT data FROM region').get().data),old())
  prior.close()
  tick=210
  const first=await request('state')
  const command={...retain(),key:first.me.orderKey}
  const held=await request('order',command)
  assert.equal(held.shore.workers[1].runs,1)
  api.backup()
  await stop()
  copyFileSync(path+'.bak',path)
  tick=270
  await start()
  const awake=await request('order',command)
  const worker=awake.shore.workers[1]
  assert.equal(worker.keptFor,2)
  assert.equal(worker.cohort.firstTrip,195)
  assert.ok(worker.runs>1)
  assert.equal(awake.me.id,33)
  await request('order',{...retain(false),key:awake.me.orderKey},409)
  await stop()
  tick=271
  await start()
  assert.equal((await request('state')).shore.workers[1].keptFor,2)
})

// Reach the decision from an empty server. Delay only the second queen.
// A temporary third founder can test the cost of delaying under pressure.
function handoff(late,pressure=false){
  const w=createRegion(46)
  function found(to){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  }
  const a=found(53),b=found(50)
  const hold=()=>apply(w,a,{type:'practice',job:'roads',from:53})
  const rear=source=>apply(w,a,{type:'rear',source,to:53})
  apply(w,a,{...berry(53),x:800,y:330})
  at(w,10)
  apply(w,a,{type:'forage',action:'teach',to:53})
  at(w,120)
  hold()
  rear('shade')
  at(w,150)
  if(pressure)found(57)
  at(w,180)
  if(!late)rear('sun')
  apply(w,a,{type:'practice',job:'off'})
  at(w,195)
  apply(w,b,{...berry(50),x:240,y:60})
  at(w,200)
  apply(w,b,berry(50))
  at(w,210)
  hold()
  if(late&&!pressure){
    at(w,240)
    rear('sun')
    at(w,255)
  }
  return w
}

test('changing only the second daughter’s timing reverses the best assignment over both contested crops',()=>{
  for(const late of [false,true]){
    const w=handoff(late)
    const s=snapshot(w,verge(w),4),n=s.nodes.find(n=>n.id===53)
    assert.equal(s.tick+s.shore.changeIn,300)
    assert.equal(n.family.brood.born,late?300:240)
    assert.equal(s.shore.workers[1].runs,1)
    for(const keep of [false,true]){
      const branch=reload(w)
      if(keep)apply(branch,verge(branch),retain())
      const v=reload(branch)
      at(v,270)
      apply(v,verge(v),berry(53))
      apply(v,ridge(v),{type:'forage',to:50,action:'teach'})
      at(v,345)
      assert.equal(v.shore.workers[0].leg.start,345)
      apply(v,verge(v),berry(53))
      at(v,379)
      assert.deepEqual(v.shore.workers.map(a=>a.earned),keep?[8,10]:late?[6,12]:[12,6])
    }
  }
})

test('late investment risks a contested gate. Guard can spend emergency stock to hold it',()=>{
  for(const late of [false,true]){
    const base=handoff(late,true)
    at(base,230)
    for(const guard of [false,true]){
      const w=reload(base),invader=w.players.at(-1)
      if(!guard)apply(w,verge(w),{type:'policy',policy:'harvest'})
      apply(w,invader,{type:'raid',from:57,to:53})
      at(w,240)
      assert.ok(snapshot(w,verge(w),4).routes.some(r=>r.to===53&&r.arrival===242))
      if(late)apply(w,verge(w),{type:'rear',to:53,source:'sun'})
      for(let i=0;i<2;i++)apply(w,invader,{type:'claim',from:57,to:53})
      at(w,252)
      assert.equal(w.nodes[52].owner,late&&!guard?invader.id:verge(w).id)
      if(guard)assert.equal(w.nodes[52].guard,late?7:12)
    }
  }
})
