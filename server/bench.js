// node server/bench.js [players ...]  — isolated, temporary SQLite worlds.
// Measures loopback HTTP bursts, including JSON parsing, against 32 AI colonies.
import { once } from 'node:events'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir, cpus } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { advance, apply, createRegion, register } from './region.js'
import { createFrontier } from './index.js'

async function benchmark(count) {
  assert.ok(Number.isInteger(count)&&count>=1&&count<=256)
  const dir=mkdtempSync(join(tmpdir(),'ants-benchmark-'))
  const path=join(dir,'region.db')
  let now=100, api, base
  const open=async()=>{
    api=createFrontier({path,seed:42,now:()=>now})
    api.server.listen(0,'127.0.0.1')
    await once(api.server,'listening')
    base='http://127.0.0.1:'+api.server.address().port+'/api/'
  }
  async function close() {
    api.server.close()
    await once(api.server,'close')
  }
  function client() {
    let cookie='',key
    return async function request(cmd,scope='home') {
      const action=cmd?(cmd.type?'order':'join'):'state'
      const res=await fetch(base+action,{
        method:cmd?'POST':'GET',headers:{...(scope===null?{}:{'X-Ants-Region':scope}),Cookie:cookie,'Content-Type':'application/json'},
        body:cmd ? JSON.stringify({...cmd,key}) : undefined
      })
      const data=await res.json()
      assert.equal(res.status,200,data.error)
      key=data.me.orderKey
      cookie=res.headers.get('set-cookie')?.split(';')[0]??cookie
      return data
    }
  }
  const clients=Array.from({length:count},client)
  const begin=performance.now()
  try {
    await open()
    await Promise.all(clients.map(async request=>{
      await request({})
      for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
        await request({type:'yard',action})
    }))
    for(const request of clients) {
      const state=await request(null,null)
      await request({type:'found',to:state.nodes.find(n=>!n.owner).id})
    }
    const setup=performance.now()-begin
    const times=[]
    let sites,peak=0,maxVisible=0
    const start=performance.now()
    // Twelve simultaneous bursts. Alternate polls with durable policy changes.
    for(let turn=0;turn<12;turn++) {
      now+=15
      await Promise.all(clients.map(async request=>{
        const sent=performance.now()
        const s=await request(turn%2?{type:'policy',policy:turn%4===1?'harvest':'guard'}:null)
        assert.equal(s.tick,(turn+1)*15)
        times.push(performance.now()-sent)
        sites=s.regions.reduce((sum,r)=>sum+r.count,0)
        maxVisible=Math.max(maxVisible,s.nodes.length)
      }))
      peak=Math.max(peak,process.memoryUsage().rss)
    }
    const elapsed=performance.now()-start
    times.sort((a,b)=>a-b)
    const beforeBackup=performance.now()
    api.backup()
    const backup=performance.now()-beforeBackup
    await close()
    now+=3600
    const restart=performance.now()
    await open()
    const state=await clients[0]()
    assert.equal(state.tick,3780)
    const catchup=performance.now()-restart
    return {clients:count,ai:32,sites,maxVisible,setupMs:Math.round(setup),requests:times.length,
      reqPerSec:Math.round(1000*times.length/elapsed),p95Ms:+times[Math.ceil(times.length*.95)-1].toFixed(1),
      peakRSSMiB:Math.ceil(peak/2**20),databaseKiB:Math.ceil(statSync(path).size/1024),
      backupMs:+backup.toFixed(1),restartPlusHourMs:+catchup.toFixed(1)}
  } finally {
    if(api.server.listening) await close()
    rmSync(dir,{recursive:true})
  }
}

console.log(process.version,process.platform,process.arch,cpus()[0].model)
const results=[]
for(const count of process.argv.length>2 ? process.argv.slice(2).map(Number) : [2,32,128,256])
  results.push(await benchmark(count))
console.table(results)


// Isolate simulation cost from HTTP and persistence. Delegate every colony
// to the same AI controller and perform one hour of elapsed event processing.
function simulate(count) {
  const w=createRegion()
  for(let i=32;i<count;i++) {
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
  }
  const before=performance.now()
  advance(w,3600,count)
  const ms=performance.now()-before
  return {ai:count,sites:w.nodes.length,simulatedSeconds:w.tick,wallMs:+ms.toFixed(2),
    acceleratedBy:Math.round(1000*w.tick/ms)}
}
console.table([32,64,128,256].map(simulate))
