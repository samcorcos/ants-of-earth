// Node 24. node tests/load-frontier.js [2 32 128 256] [--live=30] [--hours=2] [--ai]
// The child owns the temporary SQLite world. The driver holds only synthetic
// in-memory session cookies. No production profile, account or remote host.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir,cpus} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {createFrontier} from '../server/index.js'
import {advance,apply,register,createRegion} from '../server/region.js'

const actions=['defend','defend','forage','nurse','nurse','nurse']
const clock=()=>performance.now()
const ms=t=>Math.round(t*10)/10
const kib=path=>Math.ceil(statSync(path).size/1024)

async function service(path,initial) {
  let stamp=Number(initial),real
  const now=()=>stamp+(real?Math.floor((clock()-real)/1000):0)
  const {server,backup}=createFrontier({path,seed:42,now})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  process.send(server.address().port)
  process.on('message',async command=>{
    const before=clock()
    if(command==='cpu'){
      const {user,system}=process.cpuUsage()
      process.send((user+system)/1000)
      return
    }
    if(command==='stop'){
      server.close()
      await once(server,'close')
      const cpu=process.cpuUsage()
      process.send({peakMiB:Math.ceil(process.resourceUsage().maxRSS/1024),cpuMs:ms((cpu.user+cpu.system)/1000)})
      process.disconnect()
      return
    }
    if(command==='backup') backup()
    else if(command==='live') real=clock()
    else stamp+=command
    process.send(ms(clock()-before))
  })
  process.on('disconnect',()=>{if(server.listening)server.close()})
}

function metrics(name,durations,elapsed,bytes=0) {
  durations.sort((a,b)=>a-b)
  const n=durations.length
  const pct=q=>ms(durations[Math.ceil(n*q)-1])
  return {phase:name,requests:n,rps:Math.round(n*1000/elapsed),p50:pct(.5),p95:pct(.95),p99:pct(.99),
    max:pct(1),meanKiB:ms(bytes/n/1024)}
}

async function load(count,seconds,hours) {
  assert.ok(Number.isInteger(count)&&count>=2&&count<=256)
  const dir=mkdtempSync(join(tmpdir(),'ants-load-')),path=join(dir,'region.db')
  let child,address
  const open=async stamp=>{
    child=fork(fileURLToPath(import.meta.url),['--service',path,String(stamp)],{stdio:['ignore','ignore','inherit','ipc']})
    const [port]=await once(child,'message')
    address='http://127.0.0.1:'+port+'/api/'
  }
  async function call(command) {
    const next=once(child,'message')
    child.send(command)
    return (await next)[0]
  }
  async function stop() {
    const exit=once(child,'exit')
    const usage=await call('stop')
    await exit
    child=undefined
    return usage
  }
  const clients=Array.from({length:count},()=>({}))
  async function request(c,body,status=200,scope='home') {
    const endpoint=body?(body.type?'order':'join'):'state'
    const res=await fetch(address+endpoint,{method:body?'POST':'GET',
      headers:{Cookie:c.cookie??'','Content-Type':'application/json',...(scope?{'X-Ants-Region':scope}:{})},
      body:body?JSON.stringify({key:c.orderKey,...body}):undefined})
    const text=await res.text()
    const data=JSON.parse(text)
    assert.equal(res.status,status,endpoint+' '+data.error)
    c.cookie??=res.headers.get('set-cookie')?.split(';')[0]
    if(data.me) {
      c.orderKey=data.me.orderKey
      c.id??=data.me.id
      assert.equal(data.me.id,c.id)
    }
    return {data,size:Buffer.byteLength(text)}
  }
  try {
    const started=clock()
    await open(1000)
    await Promise.all(clients.map(async c=>{
      await request(c,{})
      for(const action of actions) await request(c,{type:'yard',action})
    }))
    assert.equal(new Set(clients.map(c=>c.id)).size,count)
    const world=(await request(clients[0],null,200,null)).data
    const empty=world.nodes.filter(n=>!n.owner).sort((a,b)=>Number(b.id===5||b.id===6)-Number(a.id===5||a.id===6))
    // Found existing sites together. Later seed banks appear one by one.
    await Promise.all(clients.slice(0,empty.length).map((c,i)=>request(c,{type:'found',to:empty[i].id})))
    for(let i=empty.length;i<count;i++) await request(clients[i],{type:'found',to:193+i-empty.length})
    for(let i=0;i<2;i++) await request(clients[i],{type:'forage',action:'move',x:450,y:205,to:5+i})
    await call(19)
    const winner=(await request(clients[0])).data.field.workers.findIndex(a=>a?.trips)
    assert.equal(winner,0)
    await request(clients[winner],{type:'forage',action:'teach',to:5+winner})
    const initialKiB=kib(path)
    const setupMs=ms(clock()-started)
    const timings=[]
    async function group(name,turns,select,users=clients,step=15) {
      const times=[]
      const startCpu=await call('cpu')
      let bytes=0,elapsed=0
      for(let k=0;k<turns;k++) {
        if(step) await call(step)
        const start=clock()
        await Promise.all(users.map(async (c,i)=>{
          const before=clock()
          const [cmd,status]=select(k,i)
          const {size}=await request(c,cmd,status)
          times.push(clock()-before)
          bytes+=size
        }))
        elapsed+=clock()-start
        if(step===60) await sleep(Math.max(0,103-(clock()-start)))
      }
      timings.push({...metrics(name,times,elapsed,bytes),serverCpuMs:ms(await call('cpu')-startCpu)})
    }
    const policy=k=>({type:'policy',policy:k%2?'guard':'harvest'})
    if(!process.argv.includes('--mixed'))await group('scoped polls',6,()=>[null])
    if(!process.argv.includes('--mixed'))await group('policy writes',6,k=>[policy(k)])
    // These are authentic, current keys with no-longer-valid game actions.
    await group('mixed with 1 in 8 stale',4,(k,i)=>i%8===0?[{type:'yard',action:'nurse'},409]:[i%3?null:policy(k)])
    if(hours){
      // One authenticated order per minute per player. Virtual time advances
      // between bursts. Real pacing respects the server's per-client limits.
      const before=kib(path)
      await group('one order per minute',60*hours,k=>[policy(k)],clients,60)
      console.log({hours,orders:60*hours*count,startKiB:before,endKiB:kib(path),autoBackupKiB:kib(path+'.bak')})
    }
    if(seconds) {
      await call('live')
      const before=clock(),times=[]
      let bytes=0
      await Promise.all(clients.map(async (c,i)=>{
        const period=i<2?750:2000
        let seq=0
        await sleep(i*period/count)
        while(clock()-before<seconds*1000){
          const sent=clock()
          const {size}=await request(c,++seq%5===0?policy(seq):null)
          bytes+=size
          times.push(clock()-sent)
          if(clock()-before+period<seconds*1000) await sleep(period)
          else break
        }
      }))
      timings.push(metrics('staggered live',times,clock()-before,bytes))
    }
    const backupMs=await call('backup')
    const stats=await stop()
    const db=new DatabaseSync(path,{readOnly:true})
    const receipts=db.prepare('SELECT COUNT(*) AS n FROM receipts').get().n
    assert.ok(receipts<=32*count)
    if(hours) assert.equal(receipts,32*count)
    const {data,stamp}=db.prepare('SELECT data,stamp FROM region').get()
    const tick=JSON.parse(data).tick
    db.close()
    const dbKiB=kib(path),backupKiB=kib(path+'.bak')
    const cold=clock()
    await open(stamp+7200)
    await group('stale after 2h offline',1,()=>[{type:'yard',action:'nurse'},409],clients.slice(0,8),0)
    const recovered=(await request(clients[0])).data
    assert.equal(recovered.tick,tick+7200)
    const replayMs=ms(clock()-cold)
    await group('all return',1,()=>[null],clients,0)
    const after=await stop()
    console.log({count,setupMs,initialKiB,dbKiB,backupKiB,backupMs,receipts,worldKiB:Math.ceil(Buffer.byteLength(data)/1024),
      peakServerMiB:stats.peakMiB,peakRestartMiB:after.peakMiB,replayMs,restartAndRejoinCpuMs:after.cpuMs})
    console.table(timings)
  } finally {
    if(child && child.exitCode===null && child.signalCode===null) {
      const done=once(child,'exit')
      child.kill()
      await done
    }
    rmSync(dir,{recursive:true})
  }
}

function manyAI() {
  const rows=[]
  for(const amount of [32,128,256]) {
    const w=createRegion(42)
    for(let i=32;i<amount;i++) {
      const p=register(w)
      for(const action of actions) apply(w,p,{type:'yard',action})
      apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    }
    const start=clock()
    advance(w,7200,amount)
    const first=clock()
    advance(w,79200,amount)
    rows.push({colonies:amount,sites:w.nodes.length,firstTwoHoursMs:ms(first-start),wholeDayMs:ms(clock()-start),
      pending:w.routes.length,worldKiB:Math.ceil(Buffer.byteLength(JSON.stringify(w))/1024)})
  }
  console.table(rows)
}

const args=process.argv.slice(2)
if(args[0]==='--service') await service(args[1],args[2])
else {
  const sizes=args.filter(a=>!a.startsWith('--')).map(Number)
  const seconds=Number(args.find(a=>a.startsWith('--live='))?.split('=')[1]??0)
  assert.ok(Number.isFinite(seconds)&&seconds>=0)
  console.log(process.version,process.platform,process.arch,cpus()[0].model)
  const hours=Number(args.find(a=>a.startsWith('--hours='))?.split('=')[1]??0)
  assert.ok(Number.isInteger(hours)&&hours>=0)
  for(const count of sizes.length?sizes:[2,32,128,256]) await load(count,seconds,hours)
  if(args.includes('--ai')) manyAI()
}
