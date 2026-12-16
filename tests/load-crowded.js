// node tests/load-crowded.js [1..16 regions] [15..90 seconds] [--split] [--timers] [--edge] [--refresh] [--pressure=250] [--quiet=720] [--near] [--window]
// Private synthetic profiles, local sockets and a temporary SQLite world.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {Worker} from 'node:worker_threads'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {Agent,request} from 'node:http'
import {tmpdir,loadavg} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as sleep} from 'node:timers/promises'
import {createFrontier} from '../server/index.js'
import {createRegion,advance,register,apply,attempt,snapshot} from '../server/region.js'
import {spot,habitat} from '../server/habitat.js'

const option=k=>Number(process.argv.find(x=>x.startsWith('--'+k+'='))?.split('=')[1]??0)
const pressure=option('pressure'),quiet=option('quiet')
assert.ok(pressure===0||Number.isInteger(pressure)&&pressure>=200&&pressure<=1500)
assert.ok(Number.isInteger(quiet)&&quiet>=0&&quiet<=86400)
const windowed=process.argv.includes('--window')
const nearOnly=process.argv.includes('--near')
const split=process.argv.includes('--split')
const timers=process.argv.includes('--timers')
const refresh=process.argv.includes('--refresh')
const edge=process.argv.includes('--edge')
assert.ok(!refresh||timers)
assert.ok(!pressure||split)

const [count=1,seconds=30]=process.argv.slice(2,4).map(Number)
assert.ok(Number.isInteger(count)&&count>=1&&count<=16&&Number.isInteger(seconds)&&seconds>=15&&seconds<=90)
const clock=()=>performance.now()
const ms=t=>Math.round(t*10)/10
const hash=s=>createHash('sha256').update(s).digest('hex')
const epoch=10000
const entries=[],events=[]
function gates(count){
  const w=createRegion(42),groups=[],clients=[]
  const jump=t=>advance(w,t-w.tick)
  // The second region has a different opening AI position.
  // Mirror the defense to keep both journeys at eleven and twelve seconds.
  for(let k=0;k<count;k++){
    const group=[]
    for(const slot of (k===1?[3,2,7,6]:[4,3,8,7])){
      const to=k*12+slot,p=register(w),n=w.nodes[to-1]
      for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
      apply(w,p,{type:'found',to})
      const {i,local}=spot(w,n)
      const cmd={type:'forage',action:'move',to,ground:local.id,x:i%2?712:188,y:205}
      group.push({id:p.id,n,p,cmd})
    }
    const [b,a,d,c]=group,to=a.n.id
    for(const step of [4,5,6])apply(w,a.p,{type:'scout',to,step})
    apply(w,a.p,{type:'teach',to})
    a.cmd={type:'sweep',to}
    groups.push({b,a,d,c,to})
    clients.push(d,a,b,c)
  }
  // Watches land eleven seconds later and stay 75 seconds.
  // Odd regions lose their scout on the tick the sweep is due.
  for(const t of [4,5]){
    jump(t)
    for(const {b,to,a} of groups)if(5-a.n.region%2===t)apply(w,b.p,{type:'watch',from:b.n.id,to})
  }
  jump(78)
  for(const {c,to} of groups)apply(w,c.p,{type:'claim',from:c.n.id,to})
  jump(79)
  for(const {b,to} of groups)apply(w,b.p,{type:'claim',from:b.n.id,to})
  // C sends again. The third claim lands at 91, after the controls
  // have had exactly one opportunity to clear a live watch.
  for(const {c,to} of groups)apply(w,c.p,{type:'claim',from:c.n.id,to})
  jump(80)
  return {w,clients,groups}
}

const {w:world,clients,groups}=gates(count)
// Keep the registered population fixed. Some profiles have no gate yet,
// some only check back occasionally, and a signed-out read gets no state.
const seats=[]
const registered=world.players.filter(p=>!p.ai).length
if(pressure)while(registered+seats.length<256){
  const p=register(world)
  seats.push({id:p.id,token:hash('synthetic observer '+p.id)})
}
const initial=JSON.stringify(world)
for(const [j,c] of clients.entries()){
  const {local,i}=spot(world,c.n)
  const role=j%4
  Object.assign(c,{j,i,role,ground:local.id,lag:!nearOnly&&role>=2?80:0,token:hash('synthetic gate '+c.id),
    center:habitat(local.code).crops[0],canMove:true})
}
const dir=mkdtempSync(join(tmpdir(),'ants-local-')),file=join(dir,'region.db')
let app,agent,port,start,sequence=0,phase='setup'
const elapsed=()=>start==null?0:clock()-start
let observed,batches=0
function now(){
  observed=world.tick+Math.floor(elapsed()/1000)
  if(phase==='play')batches++
  return epoch+observed
}
let worker,serverMs
async function signal(command){
  const reply=once(worker,'message')
  worker.postMessage(command)
  return (await reply)[0]
}
function stamps(report){
  for(const {id,...data} of report.times)Object.assign(entries[id],data)
  sequence=report.sequence
}
async function open(path=file){
  if(split){
    worker=new Worker(new URL('./crowded-listener.js',import.meta.url),{
      workerData:{path,tick:world.tick,start,sequence,epoch}
    })
    port=(await once(worker,'message'))[0]
    agent=new Agent({keepAlive:true,timeout:3500})
    return
  }
  app=createFrontier({path,seed:42,now})
  agent=new Agent({keepAlive:true,timeout:3500})
  // Observe reply order before socket backpressure and client decoding.
  app.server.prependListener('request',(req,res)=>{
    const entry=entries[Number(req.headers['x-local-trial'])]
    entry.arrived=elapsed()
    const end=res.end
    res.end=function(...args){
      entry.seq=sequence++
      entry.observed=observed
      entry.answered=elapsed()
      return end.apply(this,args)
    }
  })
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
  port=app.server.address().port
}
async function close(){
  if(worker){
    agent.destroy()
    const stopped=once(worker,'exit')
    stamps(await signal('close'))
    assert.equal((await stopped)[0],0)
    worker=null
    return
  }
  if(!app)return
  agent.destroy()
  const done=once(app.server,'close')
  app.server.close()
  await done
  app=null
}
function withDB(path,fn){
  const db=new DatabaseSync(path)
  try{return fn(db)}
  finally{db.close()}
}
const saved=path=>withDB(path,db=>({
  data:db.prepare('SELECT data FROM region').get().data,
  sessions:db.prepare('SELECT player,digest FROM sessions ORDER BY player').all().map(r=>[r.player,r.digest]),
  receipts:db.prepare('SELECT player,key,command FROM receipts ORDER BY player,rowid').all().map(r=>[r.player,r.key,r.command])
}))
function send(c,kind,cmd,scope='home',due=elapsed()){
  const e={c,kind,phase,scope,cmd,due,sent:elapsed()}
  const id=entries.push(e)-1
  const route=cmd?'order':'state'
  return new Promise((resolve,reject)=>{
    const headers={'X-Ants-Region':scope,'X-Local-Trial':id,'Content-Type':'application/json'}
    if(c.token)headers.Cookie='ants_session='+c.token
    const req=request({agent,port,host:'127.0.0.1',method:route==='state'?'GET':'POST',path:'/api/'+route,headers},res=>{
      let text=''
      res.setEncoding('utf8')
      res.on('data',chunk=>{text+=chunk})
      res.on('error',reject)
      res.on('end',()=>{
        try{
          const data=JSON.parse(text)
          e.received=elapsed()
          e.status=res.statusCode
          if(e.status===200){
            if(scope==='home'){
              const field=data.grounds?.find(f=>f.id===c.ground)
              const worker=field?.workers[c.i]
              e.ai=field?.workers.filter(o=>o?.away&&world.players[o.owner-1]?.ai).length??0
              c.canMove=!!field&&!worker?.returning
            }
            assert.equal(data.me.id,c.id)
            c.key=data.me.orderKey
            delete data.me.orderKey
            e.tick=data.tick
            e.digest=hash(JSON.stringify(data))
            if(cmd)c.last=cmd
          }else e.error=data.code??data.error
          resolve(e)
        }catch(err){reject(err)}
      })
    })
    req.on('error',reject)
    req.setTimeout(30000,()=>req.destroy(Error('timeout')))
    req.end(cmd?JSON.stringify(cmd):undefined)
  })
}

// One in flight per profile. Keep deadlines even when dispatch is late.
// The second attacker and the watcher have 80 ms delay in each direction.
function plan(c){
  const slots=[]
  if(pressure&&c.role>=2){
    // Repeated precise clicks from two active seats per gate. A neighbor
    // still gets six seconds between turns to test actual deliveries.
    // The optional pulse leaves half of each click interval as slack.
    const offset=Math.floor((c.j+.5)*pressure/clients.length/(windowed?2:1))
    for(let k=0;k*pressure+offset<seconds*1000;k++){
      const {x,y}=k%2?c.center:c.cmd
      slots.push([k*pressure+offset,'move',{...c.cmd,x,y}])
    }
    return slots
  }
  const offset=Math.floor((c.j+.5)*750/clients.length)
  for(let k=0;k*750+offset<seconds*1000;k++){
    const due=k*750+offset
    if(c.role===1){
      if(due>=10100&&due<10850)continue
      if(k%8===1)slots.push([due,'visit',null,(c.n.region+8)%world.regions.length])
      else slots.push([due,'read'])
    }else if(k%(c.role===0?8:4)===0){
      const {x,y}=k%(c.role===0?16:8)?c.center:c.cmd
      slots.push([due,'move',{...c.cmd,x,y}])
    }else slots.push([due,'read'])
  }
  // At 90.600 the gate has 400 ms before the third claim.
  if(c.role===1)slots.push([10600,'sweep',c.cmd])
  return slots.sort((a,b)=>a[0]-b[0])
}
// Fixed schedule by default. Optional timer model follows the frontier's
// post-reply interval. A click that occurs during a poll uses its earlier
// visible state and queues behind that poll. No speculative sends.
async function play(c){
  const slots=plan(c).filter(([,kind,body])=>!timers||body)
  let next=c.role===1?2000:750,polls=0,previous,denied
  while(slots.length||timers&&next<seconds*1000){
    let slot
    if(timers&&next<(slots[0]?.[0]??Infinity)){
      const away=c.role===1&&++polls%4===1
      slot=away?[next,'visit',null,(c.n.region+8)%world.regions.length]:[next,'read']
    }else slot=slots.shift()
    const [due,kind,body,scope]=slot
    const wait=due-elapsed()
    if(wait>0)await sleep(Math.ceil(wait))
    const wake=elapsed(),queued=timers&&body&&previous?.ready>due
    const priorTick=queued?previous.priorTick:c.priorTick??world.tick
    const movable=queued?previous.movable:c.canMove
    const hidden=kind==='move'&&!movable
    if(hidden&&timers){c.skipped=(c.skipped??0)+1;continue}
    // Controlled repeat of the measured ~400 ms path to the listener.
    // The normal 80 ms path is already included on this client.
    if(edge&&c.n.id===18&&due===3703&&body)await sleep(320)
    if(c.lag)await sleep(c.lag)
    const cmd=body&&!hidden?{...body,key:c.key}:undefined
    const e=await send(c,hidden?'disabled':kind,cmd,scope,due)
    if(c.lag)await sleep(c.lag)
    e.ready=elapsed()
    e.delay=e.ready-due
    e.wake=wake
    e.priorTick=priorTick
    e.movable=movable
    if(e.status===200&&e.scope==='home'){
      c.priorTick=e.tick
      if(denied){
        denied.recovery=ms(e.ready-denied.ready)
        denied=null
      }
    }
    const locked=kind==='move'&&e.status===409&&e.error==='Let the worker finish returning.'
    if(locked)denied=e
    previous=e
    next=e.ready+(locked&&refresh?0:c.role===1?2000:750)
    events.push(e)
  }
}
const observations=[]
async function observe(c,index){
  const out=index>=32,period=out?Infinity:index<16?750:8000
  for(let due=100+index*11;due<seconds*1000;due+=period){
    if(due>elapsed())await sleep(Math.ceil(due-elapsed()))
    const e=await send(out?{}:c,out?'out':'observer',null,index%16,due)
    e.ready=elapsed()
    e.delay=e.ready-due
    observations.push(e)
    assert.equal(e.status,out?401:200)
    if(out)assert.equal(e.error,'Join this region first.')
  }
}
function replay(expected){
  const w=JSON.parse(initial),paid=new Map()
  let views=0,refusals=0
  for(const e of entries.sort((a,b)=>a.seq-b.seq)){
    if(e.kind==='stale'||e.kind==='out')continue
    const id=e.c.id
    assert.ok(e.observed>=w.tick)
    if(e.status!==200){
      assert.equal(e.status,409,e.error)
      // A rejected-only group does not advance the authoritative clock.
      const copy=structuredClone(w)
      advance(copy,e.observed-copy.tick)
      const err=attempt(copy,copy.players[id-1],e.cmd)
      assert.ok(err)
      assert.equal(err.message,e.error)
      refusals++
      continue
    }
    assert.equal(e.tick,e.observed)
    advance(w,e.tick-w.tick)
    const p=w.players[id-1]
    if(e.cmd&&e.kind!=='retry'){
      apply(w,p,e.cmd)
      if(!paid.has(id))paid.set(id,[])
      const keys=paid.get(id)
      keys.push([id,e.cmd.key,hash(JSON.stringify(e.cmd,Object.keys(e.cmd).sort()))])
      if(keys.length>32)keys.shift()
    }
    assert.equal(hash(JSON.stringify(snapshot(w,p,e.scope))),e.digest,'view '+e.seq+' '+e.kind)
    views++
  }
  assert.equal(hash(JSON.stringify(w)),hash(expected.data))
  assert.deepEqual(expected.sessions,clients.concat(seats).map(c=>[c.id,hash(c.token)]).sort(([a],[b])=>a-b))
  assert.deepEqual(expected.receipts,[...paid].sort(([a],[b])=>a-b).flatMap(([,keys])=>keys))
  return {views,refusals,world:hash(expected.data).slice(0,16),tick:w.tick,bytes:Buffer.byteLength(expected.data)}
}
// Keep the actual set of issued inputs, use their original deadlines and
// allow the consequences of earlier timing differences to propagate.
function quality(state){
  const ideal=JSON.parse(initial),actual=JSON.parse(state.data)
  let different=0,late=0,rejected=0
  const examples=[]
  for(const e of events.filter(e=>e.cmd).sort((a,b)=>a.due-b.due||a.c.j-b.c.j)){
    advance(ideal,world.tick+Math.floor(e.due/1000)-ideal.tick)
    const err=attempt(ideal,ideal.players[e.c.id-1],e.cmd)
    if(err)rejected++
    if(!!err!==(e.status!==200))different++
    if(e.observed!==ideal.tick)late++
    if(examples.length<8&&(!!err!==(e.status!==200)||e.observed!==ideal.tick)){
      examples.push({site:e.c.n.id,due:e.due,wake:ms(e.wake),sent:ms(e.sent),server:ms(e.arrived),answered:ms(e.answered),
        received:ms(e.received),previous:e.priorTick,delay:ms(e.delay),target:ideal.tick,
        observed:e.observed,ideal:err?.message??'accepted',actual:e.error??'accepted'})
    }
  }
  const horizon=Math.max(actual.tick,world.tick+seconds)
  for(const w of [actual,ideal])advance(w,horizon-w.tick)
  let changedOwner=0,guards=0,stock=0,changedWorkers=0,trips=0
  for(const [i,node] of ideal.nodes.entries()){
    const real=actual.nodes[i]
    if(real.owner!==node.owner)changedOwner++
    guards+=Math.abs(node.guard-real.guard)
  }
  for(const c of clients){
    stock+=Math.abs(ideal.players[c.id-1].stock-actual.players[c.id-1].stock)
    const worker=w=>w.grounds?.[c.ground]?.workers[c.i]
    const a=worker(actual),b=worker(ideal)
    if(a?.earned!==b?.earned||a?.trips!==b?.trips||a?.away!==b?.away||a?.load!==b?.load)changedWorkers++
    trips+=a?.trips??0
  }
  const held=w=>groups.filter(({a,to})=>w.nodes[to-1].owner===a.id).length
  return {horizon,rejected,different,late,examples,changedOwner,guards,stock,changedWorkers,trips,held:held(actual),expectedHeld:held(ideal)}
}
function summary(rows,f=e=>e.delay){
  const values=rows.map(f).sort((a,b)=>a-b)
  const at=q=>ms(values[Math.ceil(values.length*q)-1])
  return values.length?{n:values.length,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}:{n:0}
}

function metrics(cpu,wall){
  const actions=events.filter(e=>e.cmd),reads=events.filter(e=>!e.cmd)
  const ok=actions.filter(e=>e.status===200),no=actions.filter(e=>e.status!==200)
  const deadline=events.filter(e=>e.delay>750).length
  const rejected={}
  for(const e of no)rejected[e.error]=(rejected[e.error]??0)+1
  const action=summary(actions),read=summary(reads),lag=summary(events,e=>e.lag)
  const dispatch=[false,true].map(second=>summary(events.filter(e=>(e.due>=seconds*500)===second),e=>e.sent-e.due))
  const ai=events.filter(e=>e.ai>0)
  const pass=action.p95<=375&&action.p99<=750&&read.p95<=750&&read.p99<=2000&&
    !deadline&&lag.p99<=1&&wall<=seconds*1000+750
  const age=e=>e.observed-e.priorTick
  const profiles=clients.map(c=>{
    const rows=events.filter(e=>e.c===c),commands=rows.filter(e=>e.cmd)
    return {site:c.n.id,lag:c.lag,readAge:summary(rows,e=>e.lag),commandAge:summary(commands,age),
      p95:summary(rows).p95,miss:rows.filter(e=>e.delay>750).length,rejected:commands.filter(e=>e.status!==200).length}
  })
  return {split,timers,refresh,edge,serverMs,pressure,quiet,nearOnly,windowed,
    paidGroups:split?new Set(ok.map(e=>e.group)).size:undefined,
    observers:summary(observations.filter(e=>e.kind==='observer')),
    signedOut:summary(observations.filter(e=>e.kind==='out')),
    observerMiss:observations.filter(e=>e.delay>750).length,
    observerAge:summary(observations.filter(e=>e.kind==='observer'),e=>Math.floor(e.ready/1000)+world.tick-e.tick),
    corrected:no.filter(e=>e.kind==='move').map(e=>({site:e.c.n.id,due:e.due,recovery:e.recovery})),
    skipped:clients.reduce((n,c)=>n+(c.skipped??0),0),bySite:profiles,commandAge:summary(actions,age),
    wake:summary(events,e=>e.wake-e.due),before:summary(events,e=>e.arrived-e.due),after:summary(events,e=>e.ready-e.answered),
    missed:events.filter(e=>e.delay>750).slice(0,5).map(e=>({site:e.c.n.id,due:e.due,wake:ms(e.wake),sent:ms(e.sent),
      arrived:ms(e.arrived),answered:ms(e.answered),received:ms(e.received),ready:ms(e.ready)})),
    count,seconds,profiles:clients.length,batches,requests:events.length,accepted:summary(ok),refused:summary(no),rejected,
    listener:summary(events,e=>e.answered-e.arrived),socket:summary(events,e=>e.received-e.sent),
    offeredHz:ms(actions.length/seconds),onTimeHz:ms(ok.filter(e=>e.delay<=750).length*1000/wall),
    disabled:events.filter(e=>e.kind==='disabled').length,deadline,dispatch,action,read,lag,
    near:summary(events.filter(e=>!e.c.lag)),far:summary(events.filter(e=>e.c.lag)),
    sweeps:actions.filter(e=>e.kind==='sweep').map(e=>[e.c.n.region,e.observed,e.status]),
    aiViews:ai.length,aiFields:new Set(ai.map(e=>e.c.ground)).size,
    wall:ms(wall),cpu:ms((cpu.user+cpu.system)/1000),peakKiB:process.resourceUsage().maxRSS,pass}
}
try{
  await open()
  withDB(file,db=>{
    db.exec('BEGIN')
    db.prepare('UPDATE region SET data=?').run(initial)
    const add=db.prepare('INSERT INTO sessions VALUES(?,?)')
    for(const c of clients.concat(seats))add.run(hash(c.token),c.id)
    db.exec('COMMIT')
  })
  for(const r of await Promise.all(clients.map(c=>send(c,'read'))))assert.equal(r.status,200)
  console.log(JSON.stringify({load:loadavg(),node:process.version,count,seconds,seed:42,world:hash(initial).slice(0,16)}))
  phase='play'
  const usage=process.cpuUsage()
  start=split?await signal('start'):clock()
  {
    const results=await Promise.allSettled([...clients.map(play),...seats.slice(0,40).map(observe)])
    const lost=results.filter(r=>r.status==='rejected')
    if(lost.length){
      const planned=timers||pressure?undefined:clients.reduce((count,c)=>count+plan(c).length,0)
      console.log(JSON.stringify({planned,answered:events.length+observations.length,missing:planned===undefined?undefined:planned-events.length,
        errors:lost.map(r=>r.reason.message),pass:false}))
      throw lost[0].reason
    }
    if(elapsed()<seconds*1000)await sleep(seconds*1000-elapsed())
  }
  const cpu=process.cpuUsage(usage),wall=elapsed()
  if(split){
    const report=await signal('measure')
    stamps(report)
    serverMs=ms(report.serverMs)
    batches=report.batches
  }
  for(const e of events)e.lag=Math.floor(e.ready/1000)-(e.observed-world.tick)
  const run=metrics(cpu,wall)
  console.log(JSON.stringify(run))
  phase='restart'
  const c=clients[0],stale={type:'policy',policy:'harvest',key:c.key},retry=c.last
  const t=clock()
  if(split)await signal('backup')
  else app.backup()
  const backed=clock()
  await close()
  const savedAtStop=saved(file)
  assert.deepEqual(saved(file+'.bak'),savedAtStop)
  const next=join(dir,'restored.db')
  copyFileSync(file+'.bak',next)
  const cold=clock()
  start-=quiet*1000
  await open(next)
  // Let a long-idle profile initiate the catch-up. A signed-out request
  // should get no state. A live player arrives behind the idle reader.
  let observerMs,outMs
  let observing
  if(pressure){
    observing=send(seats.at(-1),'return').then(r=>{
      assert.equal(r.status,200)
      observerMs=ms(clock()-cold)
    })
    await sleep(20)
    const denied=await send({},'out')
    assert.equal(denied.status,401)
    outMs=ms(clock()-cold)
  }
  const first=await send(c,'read')
  assert.equal(first.status,200)
  await observing
  const ready=clock()
  const denied=await send(c,'stale',stale)
  assert.equal(denied.status,409)
  assert.equal(denied.error,'stale_order')
  assert.ok(retry)
  assert.equal((await send(c,'retry',retry)).status,200)
  assert.equal((await send(c,'fresh',{...stale,key:c.key})).status,200)
  const writable=clock()
  await close()
  const result=replay(saved(next))
  const delta=quality(savedAtStop)
  const exact=!delta.late&&!delta.changedOwner&&!delta.different&&!delta.changedWorkers&&!delta.guards&&!delta.stock
  const passed=run.pass&&!run.observerMiss&&!(run.observerAge.p99>1)&&
    (pressure?exact:!delta.changedOwner&&!delta.different)&&ready-cold<=2000&&writable-t<=5000
  console.log(JSON.stringify({...result,delta,observerMs,outMs,backupMs:ms(backed-t),restartReadMs:ms(ready-cold),
    recoverMs:ms(writable-t),pass:passed}))
}finally{
  await close()
  rmSync(dir,{recursive:true,force:true})
}
