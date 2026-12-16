// Node 24. node tests/load-local.js active arrivals spacing-ms duration-s [paced|burst] [manual|serial|lesson|established]
// One process, real loopback sockets, synthetic profiles, temporary SQLite.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {Agent,request} from 'node:http'
import {tmpdir,loadavg} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as sleep} from 'node:timers/promises'
import {createFrontier} from '../server/index.js'
import {createRegion,advance,register,apply,attempt,snapshot} from '../server/region.js'
import {ordinary,spot,habitat} from '../server/habitat.js'

const [n=4,m=4,spacing=1000,seconds=16]=process.argv.slice(2,6).map(Number)
const mode=process.argv[6]??'paced'
const nursery=process.argv[7]??'manual'
assert.ok(['manual','serial','lesson','established'].includes(nursery))
export let passed=false
assert.ok([n,m,spacing,seconds].every(Number.isInteger)&&n>=2&&n%2===0&&m>=0&&m%2===0&&n+m<=128)
assert.ok(['paced','burst'].includes(mode)&&spacing>=0&&seconds>=8&&seconds<=180)
assert.ok((m-1)*spacing+3500<seconds*1000)
assert.ok(mode!=='burst'||spacing===0)
const established=nursery==='established'
const residents=established?n+m:n
const steady=m&&!established?(m-1)*spacing+2400:0
const yard=['defend','defend','forage','nurse','nurse','nurse']
const clock=()=>performance.now()
const ms=t=>Math.round(t*10)/10
const hash=s=>createHash('sha256').update(s).digest('hex')
const clean=o=>JSON.parse(JSON.stringify(o))
const epoch=10000
const entries=[],clients=[],events=[],jitter=[]
const world=createRegion(42)
const regions=world.regions.length
const vacant=world.nodes.filter(s=>!s.owner&&ordinary(s)&&s.region!==1)
const occupancy=Array(regions).fill(0)
for(let j=0;j<n+m;j++){
  vacant.sort((a,b)=>occupancy[a.region]-occupancy[b.region]||a.id-b.id)
  const site=vacant.shift()
  occupancy[site.region]++
  const {local,i}=spot(world,site),gate=habitat(local.code).gates[i]
  const worker={type:'forage',to:site.id,ground:local.id}
  const c={j,worker,gate,i,lag:j%4>=2?160:0,active:(!established||j<n)&&j%2===0,area:site.region}
  clients.push(c)
  if(j>=residents)continue
  const p=register(world)
  if(established)apply(world,p,{type:'lesson',actions:['forage','defend','defend','nurse','nurse','nurse'],species:'trail'})
  else for(const action of yard)apply(world,p,{type:'yard',action})
  apply(world,p,{type:'found',to:site.id})
  if(!c.active)apply(world,p,{...worker,action:'move',x:i%2?712:188,y:205})
  c.id=p.id
  c.token=hash('offline resident '+p.id)
}
advance(world,10)
let taught=0
for(const c of clients.slice(0,residents))if(!c.active){
  const a=world.grounds[c.worker.ground].workers[c.i]
  if(!a.away&&a.route.length){
    apply(world,world.players[c.id-1],{...c.worker,action:'teach'})
    taught++
  }
}
const initial=JSON.stringify(world)
const dir=mkdtempSync(join(tmpdir(),'ants-local-')),file=join(dir,'region.db')
let app,agent,port,start,sequence=0,phase='setup'
const elapsed=()=>start==null?0:clock()-start
const now=()=>epoch+Math.floor(elapsed()/1000)
async function open(path=file){
  app=createFrontier({path,seed:42,now})
  agent=new Agent({keepAlive:true,timeout:3500})
  // Observe reply order before socket backpressure and client decoding.
  app.server.prependListener('request',(req,res)=>{
    const entry=entries[Number(req.headers['x-local-trial'])]
    entry.arrived=elapsed()
    const end=res.end
    res.end=function(...args){
      entry.seq=sequence++
      entry.answered=elapsed()
      return end.apply(this,args)
    }
  })
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
  port=app.server.address().port
}
async function close(){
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
  sessions:db.prepare('SELECT count(*) n FROM sessions').get().n,
  receipts:db.prepare('SELECT player,count(*) n FROM receipts GROUP BY player ORDER BY player').all().map(r=>[r.player,r.n])
}))
function send(c,kind,cmd,scope='home',due=elapsed()){
  const e={c,kind,phase,scope,cmd,due,sent:elapsed()}
  const id=entries.push(e)-1
  const route=kind==='join'||kind==='resume'?'join':cmd?'order':'state'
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
            if(route==='join'&&!c.token)c.token=res.headers['set-cookie'][0].split(';')[0].split('=')[1]
            c.id??=data.me.id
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
    req.end(cmd?JSON.stringify(cmd):route==='join'?'{}':undefined)
  })
}
function plan(c){
  const schedule=[]
  const arrival=c.j>=n
  const origin=arrival?(c.j-n)*spacing:0
  if(arrival&&established){
    // Existing profiles reconnect with their own cookies. They view home,
    // inspect another region, then go quiet until their next visit.
    for(let due=origin;due<seconds*1000;due+=12000){
      schedule.push([due,'resume'])
      if(due+750<seconds*1000)schedule.push([due+750,'read'])
      if(due+2000<seconds*1000)schedule.push([due+2000,'visit',null,(c.area+1)%regions])
    }
    return schedule
  }
  if(arrival){
    schedule.push([origin,'join'])
    // Compare identical automatic plans, sent on each acknowledgement.
    // Keep the human landing decision and every worker input at fixed times.
    if(nursery==='manual'){
      yard.forEach((action,k)=>schedule.push([origin+(k+1)*300,'yard',{type:'yard',action}]))
    }else{
      const actions=['forage','defend','defend','nurse','nurse','nurse']
      const species='trail'
      if(nursery==='lesson')schedule.push([origin,'yard',{type:'lesson',actions,species}])
      else{
        for(const action of actions)schedule.push([origin,'yard',{type:'yard',action}])
        schedule.push([origin,'yard',{type:'charter',species}])
      }
    }
    schedule.push([origin+2100,'found',{type:'found',to:c.worker.to}])
  }
  const period=c.active?750:2000
  const offset=mode==='burst'?0:Math.floor(period*Math.floor(c.j/2)/((n+m)/2))
  for(let k=0;;k++){
    const due=origin+(arrival?2400:0)+offset+k*period
    if(due>=seconds*1000)break
    const turn=k%8
    if(!c.active&&k%2)schedule.push([due,'visit',null,(c.area+k)%regions])
    else if(c.active&&(turn===0||turn===2)){
      const {x,y}=c.gate
      schedule.push([due,'steer',{...c.worker,action:'move',x:x+(x<450?1:-1)*(turn?56:30),y:y+(turn?12:-8)}])
    }else if(c.active&&turn===4)schedule.push([due,'recall',{...c.worker,action:'home'}])
    else schedule.push([due,'read'])
  }
  return schedule
}
async function play(c){
  for(const [due,kind,body,scope] of plan(c)){
    const wait=due-elapsed()
    if(wait>0)await sleep(Math.ceil(wait))
    const cmd=body?{...body,key:c.key}:undefined
    const e=await send(c,kind,cmd,scope,due)
    if(c.lag)await sleep(c.lag)
    e.ready=elapsed()
    e.delay=e.ready-due
    e.lag=Math.floor(e.ready/1000)-(e.tick-world.tick)
    events.push(e)
    if(e.status!==200&&['join','yard','found'].includes(kind))break
  }
}
function replay(expected){
  const w=JSON.parse(initial),paid=new Map()
  let views=0
  for(const e of entries.filter(e=>e.phase!=='full'&&e.status===200).sort((a,b)=>a.seq-b.seq)){
    assert.ok(e.tick>=w.tick)
    advance(w,e.tick-w.tick)
    const id=e.c.id
    if(e.kind==='join')assert.equal(register(w).id,id)
    const p=w.players[id-1]
    if(e.cmd&&e.kind!=='retry'){
      apply(w,p,e.cmd)
      paid.set(id,Math.min(32,(paid.get(id)??0)+1))
    }
    const actual=hash(JSON.stringify(snapshot(w,p,e.scope)))
    assert.equal(actual,e.digest,'view '+e.seq+' '+e.kind)
    views++
  }
  assert.deepEqual(clean(w),JSON.parse(expected.data))
  assert.equal(expected.sessions,w.players.filter(p=>!p.ai).length)
  assert.deepEqual(expected.receipts,[...paid].sort(([a],[b])=>a-b))
  return {matchedViews:views,world:hash(expected.data).slice(0,16),tick:w.tick,bytes:Buffer.byteLength(expected.data)}
}
// Compare actual final state to prompt execution of the SAME planned commands.
// The direct authority replay above must agree exactly. This separate comparison
// answers whether latency changed play, even with a perfectly correct server.
function quality(savedState){
  const ideal=JSON.parse(initial),actual=JSON.parse(savedState.data)
  const mapping=new Map(),jobs=[]
  for(const c of clients){
    if(c.j<residents)mapping.set(c,c.id)
    for(const [due,kind,body] of plan(c))jobs.push({c,due,kind,body})
  }
  let rejected=0
  for(const {c,due,kind,body} of jobs.sort((a,b)=>a.due-b.due||a.c.j-b.c.j)){
    advance(ideal,world.tick+Math.floor(due/1000)-ideal.tick)
    if(kind==='join')mapping.set(c,register(ideal).id)
    if(body&&attempt(ideal,ideal.players[mapping.get(c)-1],body))rejected++
  }
  const horizon=Math.max(actual.tick,world.tick+seconds)
  for(const w of [actual,ideal])advance(w,horizon-w.tick)
  const canonical=new Map(clients.filter(c=>c.id).map(c=>[c.id,mapping.get(c)]))
  let changedOwner=0,guards=0,stock=0,changedWorkers=0
  for(const [i,node] of ideal.nodes.entries()){
    const real=actual.nodes[i]
    if((canonical.get(real?.owner)??real?.owner)!==node.owner)changedOwner++
    guards+=Math.abs(node.guard-(real?.guard??0))
  }
  for(const c of clients){
    stock+=Math.abs(ideal.players[mapping.get(c)-1].stock-(actual.players[c.id-1]?.stock??0))
    const worker=w=>w.grounds?.[c.worker.ground]?.workers[c.i]
    const a=worker(actual),b=worker(ideal)
    if(a?.earned!==b?.earned||a?.trips!==b?.trips||a?.away!==b?.away||a?.load!==b?.load)changedWorkers++
  }
  return {horizon,changedOwner,guards,stock,changedWorkers,idealRejections:rejected}
}

function summary(rows,f=e=>e.delay){
  const values=rows.map(f).sort((a,b)=>a-b)
  const at=q=>ms(values[Math.ceil(values.length*q)-1])
  return values.length?{n:values.length,p95:at(.95),p99:at(.99),max:at(1)}:{n:0}
}
function metrics(cpu,wall){
  const ok=events.filter(e=>e.status===200)
  const worker=e=>['steer','recall'].includes(e.kind)
  const joined=ok.filter(e=>e.kind==='join'),founded=ok.filter(e=>e.kind==='found')
  const action=summary(events.filter(worker)),read=summary(events.filter(e=>['read','visit'].includes(e.kind)))
  const admission=summary(established?ok.filter(e=>e.kind==='resume'):joined)
  const setup=summary(founded,e=>e.ready-joined.find(r=>r.c===e.c).due)
  const qualified=summary(ok.filter(e=>['lesson','charter'].includes(e.cmd?.type)))
  const tickLag=summary(ok,e=>e.lag)
  const expected=clients.reduce((sum,c)=>sum+plan(c).length,0)
  const missing=expected-events.length
  const failures=events.filter(e=>e.status!==200)
  const rejected={}
  for(const e of failures)rejected[e.status+' '+e.error]=(rejected[e.status+' '+e.error]??0)+1
  const deadline=events.filter(e=>e.delay>(e.c.active&&!['join','yard','found'].includes(e.kind)?750:2000)).length
  const stable=events.filter(e=>e.due>=seconds*500)
  const windows=[events.filter(e=>e.due<seconds*500),stable].map(rows=>summary(rows,e=>e.sent-e.due))
  const resident=summary(events.filter(e=>e.c.j<n)),visitor=summary(events.filter(e=>e.c.j>=n))
  const fairness=clients.map(c=>summary(events.filter(e=>e.c===c)).p95)
  const count=ok.filter(worker).length
  const allIn=events.filter(e=>e.due>=steady)
  const tempo=seconds-steady/1000
  const states=allIn.filter(e=>e.status===200)
  const late=allIn.filter(worker)
  const steadyState={seconds:tempo,offered:allIn.length,accepted:states.length,
    hz:ms(states.filter(e=>e.ready<=seconds*1000).length/tempo),worker:summary(late),read:summary(allIn.filter(e=>!worker(e))),
    offeredInputsPerSec:ms(late.length/tempo),usableInputsPerSec:ms(late.filter(e=>e.status===200&&e.delay<=750).length/tempo)}
  const limits={action:action.p95<=375&&action.p99<=750,read:read.p95<=750&&read.p99<=2000,
    join:!m||admission.p99<=2000&&(established||setup.p99<=3500&&founded.length===m),
    lag:tickLag.p99<=1,delivery:!missing&&!failures.length&&!deadline,drain:wall<=seconds*1000+750}
  return {steadyState,resident,visitor,jitterMs:summary(jitter,v=>v),expected,offered:events.length,missing,rejected,deadline,joins:joined.length,founded:founded.length,
    workerOrders:count,wallMs:ms(wall),cpuMs:ms((cpu.user+cpu.system)/1000),
    deliveredPerSec:ms(ok.length*1000/wall),workerOrdersPerSec:ms(count*1000/wall),
    action,read,admission,setup,qualified,tickLag,slow:summary(events.filter(e=>e.c.lag)),fast:summary(events.filter(e=>!e.c.lag)),
    worstProfileP95:Math.max(...fairness),dispatchLagByHalf:windows,
    http:summary(events,e=>e.received-e.sent),atServer:summary(events,e=>e.answered-e.arrived),limits}
}
async function capacity(path){
  phase='full'
  withDB(path,db=>{
    const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
    const add=db.prepare('INSERT INTO sessions VALUES(?,?)')
    db.exec('BEGIN')
    for(let i=w.players.filter(p=>!p.ai).length;i<256;i++)add.run(hash('synthetic inactive '+i),register(w).id)
    db.prepare('UPDATE region SET data=?').run(JSON.stringify(w))
    db.exec('COMMIT')
  })
  const before=saved(path)
  assert.equal(before.sessions,256)
  await open(path)
  const denied=await send({},'join')
  assert.equal(denied.status,409)
  assert.match(denied.error,/Region full/)
  assert.deepEqual(saved(path),before)
  const blockedMs=ms(denied.received-denied.sent)
  const still=await send(clients[0],'read')
  assert.equal(still.status,200)
  const full=saved(path)
  const contenders=Array.from({length:4},()=>send({},'join'))
  const resumed=send(clients[0],'fresh',{type:'policy',policy:'guard',key:clients[0].key})
  for(const r of await Promise.all(contenders)){
    assert.equal(r.status,409)
    assert.match(r.error,/Region full/)
  }
  const reply=await resumed
  assert.equal(reply.status,200)
  const actual=saved(path)
  assert.equal(actual.sessions,256)
  const expected=JSON.parse(full.data)
  advance(expected,reply.tick-expected.tick)
  const p=expected.players[clients[0].id-1]
  apply(expected,p,reply.cmd)
  assert.equal(hash(JSON.stringify(snapshot(expected,p,'home'))),reply.digest)
  // Full-only failures must not advance the clock or mint identities.
  assert.deepEqual(clean(expected),JSON.parse(actual.data))
  await close()
  return {blockedMs,existingReadMs:ms(still.received-still.sent),existingWriteMs:ms(reply.received-reply.sent),refused:5}
}
try{
  await open()
  withDB(file,db=>{
    db.exec('BEGIN')
    db.prepare('UPDATE region SET data=?').run(initial)
    const add=db.prepare('INSERT INTO sessions VALUES(?,?)')
    for(const c of clients.slice(0,residents))add.run(hash(c.token),c.id)
    db.exec('COMMIT')
  })
  for(const r of await Promise.all(clients.slice(0,residents).map(c=>send(c,'read'))))assert.equal(r.status,200)
  console.log(JSON.stringify({load:loadavg(),node:process.version,n,m,spacing,seconds,mode,nursery,taught,seed:42,world:hash(initial).slice(0,16)}))
  phase='play'
  const usage=process.cpuUsage()
  start=clock()
  let last=start
  const pulse=setInterval(()=>{
    const t=clock()
    jitter.push(Math.max(0,t-last-50))
    last=t
  },50)
  try{
    const results=await Promise.allSettled(clients.map(play))
    const lost=results.filter(r=>r.status==='rejected')
    if(lost.length){
      const planned=clients.reduce((count,c)=>count+plan(c).length,0)
      console.log(JSON.stringify({planned,answered:events.length,missing:planned-events.length,
        errors:lost.map(r=>r.reason.message),pass:false}))
      throw lost[0].reason
    }
    if(elapsed()<seconds*1000)await sleep(seconds*1000-elapsed())
  }finally{
    clearInterval(pulse)
    jitter.push(Math.max(0,clock()-last-50))
  }
  const run=metrics(process.cpuUsage(usage),elapsed())
  console.log(JSON.stringify(run))
  phase='restart'
  const c=clients[0],stale={type:'policy',policy:'harvest',key:c.key},retry=c.last
  const t=clock()
  app.backup()
  const backed=clock()
  await close()
  const savedAtStop=saved(file)
  assert.deepEqual(saved(file+'.bak'),savedAtStop)
  const next=join(dir,'restored.db')
  copyFileSync(file+'.bak',next)
  const cold=clock()
  await open(next)
  const first=await send(c,'read')
  assert.equal(first.status,200)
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
  const admission=await capacity(next)
  passed=Object.values(run.limits).every(Boolean)&&!delta.changedOwner&&ready-cold<=2000&&writable-t<=5000
  console.log(JSON.stringify({...result,delta,admission,backupMs:ms(backed-t),restartReadMs:ms(ready-cold),
    recoverMs:ms(writable-t),pass:passed}))
}finally{
  await close()
  rmSync(dir,{recursive:true,force:true})
}
