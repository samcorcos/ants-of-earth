// node tests/load-resume.js [prior-server-dir|-] [profiles] [hours,...] [pairs] [seed] [workers|carriers|none] [waves|first]
// The simulated clock is fixed during each HTTP burst. No remote connections,
// real saves, player data or changes to the server's admission limits.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {createFrontier} from '../server/index.js'
import {advance,apply} from '../server/region.js'
import {startWorkers,startCarriers} from './resume-opening.js'

const [prior='-',profiles='256',hours='1,8,24',pairs='1',worldSeed='42',mode='workers',traffic='waves']=process.argv.slice(2)
assert.ok(['workers','none','carriers'].includes(mode))
assert.ok(['waves','first'].includes(traffic))
const count=Number(profiles),seed=Number(worldSeed),repeats=Number(pairs)
assert.ok(Number.isInteger(count)&&count>0&&count<=256)
assert.ok(Number.isInteger(seed)&&Number.isInteger(repeats)&&repeats>=1)
const stamp=1_000_000
const gaps=hours.split(',').map(h=>Number(h)*3600)
assert.ok(gaps.every(s=>Number.isSafeInteger(s+stamp)&&s>=0))
const versions={current:{createFrontier,advance}}
if(prior!=='-'){
  const load=name=>import(pathToFileURL(resolve(prior,name+'.js')))
  versions.before={createFrontier:(await load('index')).createFrontier,advance:(await load('region')).advance}
}
const digest=text=>createHash('sha256').update(text).digest('hex')
const dir=mkdtempSync(join(tmpdir(),'ants-resume-'))
const path=join(dir,'source.db')
const sessions=[]
let opening,openingTick
function stats(w){
  const workers=Object.values(w.grounds??{}).flatMap(f=>f.workers.filter(Boolean))
  return {carriers:w.nodes.filter(n=>n.detour?.freight?.run).length,
    repeats:w.nodes.filter(n=>n.detour?.freight?.auto).length,routes:w.routes.length,workers:workers.length,trained:workers.filter(a=>a.auto).length,
    trips:workers.reduce((n,a)=>n+a.trips,0),sites:w.nodes.length,
    survivors:new Set(w.nodes.filter(n=>n.owner&&!w.players[n.owner-1].ai).map(n=>n.owner)).size}
}
async function serve(open,file,now,run){
  const {server,backup}=open({path:file,seed,now:()=>now})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port+'/api/'
  try {
    return await run(base,backup)
  } finally {
    server.close()
    await once(server,'close')
  }
}
function inspect(file){
  const db=new DatabaseSync(file,{readOnly:true})
  try {
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions').get().n,count)
    const {data,stamp}=db.prepare('SELECT data,stamp FROM region').get()
    return {world:digest(data),stamp,bytes:statSync(file).size,receipts:db.prepare('SELECT COUNT(*) n FROM receipts').get().n}
  } finally {db.close()}
}
async function build(){
  // Join over HTTP. Build a deterministic dense opening via ordinary game
  // commands, skipping only HTTP transport for the preparation turns.
  await serve(createFrontier,path,stamp,async base=>{
    for(let i=0;i<count;i++){
      const res=await fetch(base+'join',{method:'POST',headers:{'Content-Type':'application/json','X-Ants-Region':'home'},body:'{}'})
      assert.equal(res.status,200)
      const {me}=await res.json()
      sessions.push({cookie:res.headers.get('set-cookie').split(';')[0],id:me.id})
    }
  })
  const db=new DatabaseSync(path)
  try{
    const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
    for(const {id} of sessions){
      const p=w.players[id-1]
      for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
      apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
      apply(w,p,{type:'outpost',enabled:true})
    }
    if(mode!=='none')startWorkers(w)
    else advance(w,10)
    if(mode==='carriers')startCarriers(w)
    openingTick=w.tick
    opening=JSON.stringify(w)
    db.prepare('UPDATE region SET data=?').run(opening)
    console.log(JSON.stringify({node:process.version,count,seed,mode,...stats(w),ai:w.players.filter(p=>p.ai).length}))
  } finally {db.close()}
  await serve(createFrontier,path,stamp,async (_,backup)=>backup())
  const source=inspect(path+'.bak')
  assert.equal(source.world,inspect(path).world)
  console.log(JSON.stringify({source}))
}

async function trial(version,gap,pair){
  const file=join(dir,version+'-'+gap+'-'+pair+'.db')
  copyFileSync(path+'.bak',file)
  const now=stamp+gap
  const views=createHash('sha256')
  const tick=openingTick+Math.min(gap,86400)
  const metrics={version,count,seed,pair,hours:gap/3600,tick,mode}
  if(traffic==='first'){
    // The clock moves only on this one authenticated read. Unlike the
    // synchronized wave, no other client competes with the returning one.
    await serve(versions[version].createFrontier,file,now,async base=>{
      const {cookie,id}=sessions[0]
      const start=performance.now(),cpu=process.cpuUsage()
      const res=await fetch(base+'state',{headers:{Cookie:cookie,'X-Ants-Region':'home'}})
      assert.equal(res.status,200)
      const state=await res.json()
      const {user,system}=process.cpuUsage(cpu)
      metrics.first={ms:Math.round(performance.now()-start),cpu:Math.round((user+system)/1000)}
      assert.equal(state.tick,tick)
      assert.equal(state.me.id,id)
      delete state.me.orderKey
      views.update(JSON.stringify(state))
    })
    const saved=inspect(file)
    assert.equal(saved.stamp,now)
    assert.equal(saved.receipts,0)
    const identity={world:saved.world,views:views.digest('hex')}
    console.log(JSON.stringify({...metrics,...saved,...identity,peakMiB:Math.ceil(process.resourceUsage().maxRSS/1024)}))
    return identity
  }
  await serve(versions[version].createFrontier,file,now,async (base,backup)=>{
    for(const label of ['resume','mixed']){
      const start=performance.now(),cpu=process.cpuUsage()
      const request=async (session,i)=>{
        const post=label==='mixed'&&i%4===0
        if(post)session.command=JSON.stringify({type:'policy',policy:'harvest',key:session.key})
        const res=await fetch(base+(post?'order':'state'),{
          method:post?'POST':'GET',
          headers:{Cookie:session.cookie,'Content-Type':'application/json','X-Ants-Region':'home'},
          body:post?session.command:undefined
        })
        if(label==='resume'&&res.status===408){
          await res.arrayBuffer()
          return {ms:performance.now()-start,timeout:true}
        }
        assert.equal(res.status,200)
        const s=await res.json()
        const ms=performance.now()-start
        assert.equal(s.tick,tick)
        assert.equal(s.me.id,session.id)
        if(post)assert.equal(s.me.policy,'harvest')
        session.key=s.me.orderKey
        delete s.me.orderKey
        return {ms,s}
      }
      const rows=await Promise.all(sessions.map(request))
      const times=rows.map(r=>r.ms).sort((a,b)=>a-b)
      const percentile=p=>Math.round(times[Math.ceil(count*p)-1])
      const {user,system}=process.cpuUsage(cpu)
      metrics[label]={first:Math.round(times[0]),p50:percentile(.5),p95:percentile(.95),last:percentile(1),
        over8s:times.filter(t=>t>=8000).length,over30s:times.filter(t=>t>=30000).length,
        http408:rows.filter(row=>row.timeout).length,cpu:Math.round((user+system)/1000)}
      // Exercise manual recovery after a server timeout. Count the failed
      // request at its actual response time. Never retry any write here.
      for(const [i,row] of rows.entries())if(row.timeout){
        rows[i]=await request(sessions[i],i)
        assert.ok(!rows[i].timeout,'second HTTP 408 reading a returning session')
      }
      // Only reads are independent of interleaving with other orders.
      // Verification work stays outside the measured wave.
      if(label==='resume')for(const row of rows)views.update(digest(JSON.stringify(row.s)))
    }
    const start=performance.now()
    backup()
    metrics.backupMs=Math.ceil(performance.now()-start)
  })
  const saved=inspect(file+'.bak')
  assert.equal(saved.world,inspect(file).world)
  assert.equal(saved.stamp,now)
  assert.equal(saved.receipts,Math.ceil(count/4))
  // Reopen a private backup and retry one accepted order using the same
  // cookie and receipt. A restart invalidates every *unspent* order key.
  copyFileSync(file+'.bak',file)
  await serve(versions[version].createFrontier,file,now,async base=>{
    const {cookie,command,id}=sessions[0]
    const res=await fetch(base+'order',{method:'POST',
      headers:{Cookie:cookie,'Content-Type':'application/json','X-Ants-Region':'home'},body:command})
    assert.equal(res.status,200)
    const s=await res.json()
    assert.equal(s.me.id,id)
    assert.equal(s.me.policy,'harvest')
    assert.equal(s.tick,tick)
  })
  const resumed=inspect(file)
  assert.equal(resumed.world,saved.world)
  assert.equal(resumed.receipts,saved.receipts)
  // Isolate replay CPU from HTTP queues, SQLite and returning every view.
  const w=JSON.parse(opening)
  const cpu=process.cpuUsage(),start=performance.now()
  versions[version].advance(w,tick-w.tick)
  const {user,system}=process.cpuUsage(cpu)
  metrics.replay={cpu:Math.round((user+system)/1000),ms:Math.round(performance.now()-start),...stats(w)}
  const identity={world:saved.world,views:views.digest('hex'),simulation:digest(JSON.stringify(w))}
  for(let i=0;i<count;i+=4)apply(w,w.players[sessions[i].id-1],{type:'policy',policy:'harvest'})
  assert.equal(digest(JSON.stringify(w)),saved.world)
  console.log(JSON.stringify({...metrics,...saved,...identity,peakMiB:Math.ceil(process.resourceUsage().maxRSS/1024)}))
  return identity
}
try{
  await build()
  for(const gap of gaps){
    let reference
    for(let pair=1;pair<=repeats;pair++){
      const order=Object.keys(versions)
      if(pair%2)order.reverse()
      for(const version of order){
        const result=await trial(version,gap,pair)
        reference??=result
        assert.deepEqual(result,reference)
      }
    }
  }
}finally{
  rmSync(dir,{recursive:true})
}
