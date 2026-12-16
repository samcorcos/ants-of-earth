// node tests/load-close-return.js /trusted/prior/server [seconds=720] [days=1] [feedback|reverse]
// Eight synthetic profiles, one returning founder, two queued worker moves.
// Repeat days at a full 86,400 seconds only. No clock changes during a burst.
import assert from 'node:assert/strict'
import {PerformanceObserver} from 'node:perf_hooks'
import {createHash,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {copyFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {loadavg,tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {pathToFileURL} from 'node:url'
import {createFrontier} from '../server/index.js'
const [prior,secondsText='720',daysText='1']=process.argv.slice(2)
const seconds=Number(secondsText),days=Number(daysText)
const reverse=process.argv[5]==='reverse',feedback=reverse||process.argv[5]==='feedback'
assert(prior&&Number.isInteger(seconds)&&seconds>=600&&seconds<=86400)
assert(Number.isInteger(days)&&days>0&&days<=3&&(days===1||seconds===86400))
const reference=await import(pathToFileURL(resolve(prior,'index.js')))
const dir=mkdtempSync(join(tmpdir(),'worker-door-'))
const sites=[3,4,7,8,183,184,187,188],sessions={}
const stamp=100000,hash=s=>createHash('sha256').update(s).digest('hex'),clock=()=>performance.now()
const ms=n=>Math.round(n*10)/10
let now,base,trace
const cpuMs=start=>{
  const {user,system}=process.threadCpuUsage(start)
  return (user+system)/1000
}
// The injected clock is read at the start of each batch and each replay
// turn. Time synchronous work until control returns. Nested reads (backup)
// belong to that same turn. No changes to scheduling of the simulation.
function wall(){
  const t=trace
  if(t&&!t.busy){
    t.busy=true
    const start=process.threadCpuUsage()
    queueMicrotask(()=>{
      t.turnMs+=cpuMs(start)
      t.turns++
      t.busy=false
    })
  }
  return now
}
function state(file){
  const db=new DatabaseSync(file,{readOnly:true})
  try{
    const {stamp,data}=db.prepare('SELECT stamp,data FROM region').get()
    const w=JSON.parse(data)
    return {stamp,world:hash(data),tick:w.tick,occupied:w.nodes.filter(n=>n.owner&&!w.players[n.owner-1].ai).map(n=>n.id),
      receipts:db.prepare('SELECT count(*) n FROM receipts').get().n}
  }finally{db.close()}
}
async function run(factory,file,task){
  now=stamp
  const app=factory({path:file,seed:42,now:wall})
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
  base='http://127.0.0.1:'+app.server.address().port+'/api/'
  try{return await task(app)}
  finally{
    const closed=once(app.server,'close')
    app.server.close()
    app.server.closeIdleConnections()
    await closed
  }
}
async function send(to,route,cmd,ticket,label=''){
  const headers={Cookie:sessions[to]??'','Content-Type':'application/json','X-Ants-Region':'home','X-Trial':label}
  if(ticket)headers['X-Ants-Request']=ticket
  const post=route==='join'||route==='order'
  let response,body
  try{
    response=await fetch(base+route,{method:post?'POST':'GET',headers,body:post?JSON.stringify(cmd??{}):undefined})
    body=await response.json()
  }catch(error){
    // A missed progress read never cancels the original operation, nor
    // earns a deadline extension. Never retry a lost mutation silently.
    const code=error.cause?.code
    if(feedback&&route==='progress'&&['ECONNRESET','UND_ERR_SOCKET'].includes(code))return {loss:code}
    throw Error('Failed '+route+' at site '+to+' '+label,{cause:error})
  }
  if(route==='progress')return {status:response.status,body}
  if(response.headers.has('set-cookie'))sessions[to]=response.headers.get('set-cookie').split(';')[0]
  if(!label)assert.equal(response.status,200,body.error)
  const key=body.me?.orderKey
  if(key)delete body.me.orderKey
  return {status:response.status,body,key}
}
async function setup(){
  const actions=['defend','defend','forage','nurse','nurse','nurse']
  for(const to of sites){
    const joined=await send(to,'join')
    const trained=await send(to,'order',{type:'lesson',species:'guard',actions,key:joined.key})
    const result=await send(to,'order',{type:'found',to,key:trained.key})
    assert.equal(result.body.nodes.find(n=>n.id===to).owner,result.body.me.id)
  }
}
async function measure(name,factory){
  const file=join(dir,name+'.db')
  copyFileSync(join(dir,'start.db'),file)
  return run(factory,file,async({server,backup})=>{
    const actor=3,far=183,watcher=4
    const moves={}
    for(const to of [actor,far]){
      const {body,key}=await send(to,'state')
      const ground=body.grounds.find(g=>g.sites.includes(to))
      const {x,y}=ground.crops[0]
      moves[to]={type:'forage',action:'move',to,ground:ground.id,x,y,key}
    }
    for(let day=1;day<days;day++){
      now+=seconds
      assert.equal((await send(watcher,'join')).body.tick,day*seconds)
    }
    now+=seconds
    const entries={},progress={}
    const entered=Promise.withResolvers()
    let gc,probe
    if(reverse){
      trace={turns:0,turnMs:0,probeMs:0,gcCount:0,gcWall:0}
      gc=new PerformanceObserver(list=>{
        if(trace)for(const e of list.getEntries()){
          trace.gcCount++
          trace.gcWall+=e.duration
        }
      })
      gc.observe({entryTypes:['gc']})
      // Measure just the synchronous /progress handler, between two
      // request listeners. This excludes sockets and the client.
      server.on('request',req=>{
        if(trace&&req.url==='/api/progress')trace.probeMs+=cpuMs(probe)
      })
    }
    server.prependListener('request',(req,res)=>{
      if(trace&&req.url==='/api/progress')probe=process.threadCpuUsage()
      const label=req.headers['x-trial']
      if(!label)return
      entries[label]={receive:ms(clock()-start)}
      // Trigger the other two requests independently of polling cadence.
      if(feedback&&label==='observer')entered.resolve()
      res.once('finish',()=>entries[label].finish=ms(clock()-start))
    })
    const load=loadavg()[0],cpu=process.threadCpuUsage(),start=clock()
    async function request(label,to,order){
      const ticket=randomBytes(16).toString('hex')
      const sent=ms(clock()-start)
      let done=false
      const pending=send(to,order?'order':'join',order,ticket,label).then(reply=>{
        done=true
        return {...reply,end:ms(clock()-start)}
      })
      const initial=name==='candidate'?400:order?3000:8000
      if(feedback)await Promise.race([pending,sleep(initial,null,{ref:false})])
      else await new Promise(resolve=>setImmediate(resolve))
      const samples=progress[label]=[]
      // Track when a real client would stop waiting, without abandoning
      // the request. A pending order can still settle after disconnection.
      const losses=[]
      let first=null,moved=null,polls=0,grace=order?8000:30000
      for(let i=0;!done&&i<(feedback?120:24);i++){
        if(feedback&&clock()-start-sent>=grace)break
        const check=await send(to,'progress',null,ticket)
        polls++
        if(!feedback&&label==='observer')entered.resolve()
        if(check.status===200){
          assert.deepEqual(Object.keys(check.body),['percent'])
          const p=check.body.percent
          if(p!==null){
            assert.ok(Number.isInteger(p)&&p>=0&&p<100&&p>=(samples.at(-1)??0))
            const at=clock()-start-sent
            if(feedback&&!done&&at<grace){
              first??=ms(at)
              if(p>0)moved??=ms(at)
              if(p>(samples.at(-1)??-1))grace=Math.min(180000,at+30000)
            }
            samples.push(p)
          }
        }else if(check.loss)losses.push(check.loss)
        else assert.equal(check.status,404)
        const delay=feedback&&initial===400&&!i&&!samples.length?(order?3000:8000)-400:1500
        if(feedback||samples.length||i>=2)await Promise.race([pending,sleep(delay,null,{ref:false})])
      }
      const {body,status,end}=await pending
      assert.ok(status===200||order&&status===409)
      if(status===200)assert.equal(body.tick,seconds*days)
      Object.assign(entries[label],{sent,end,status,error:body.error})
      if(feedback)Object.assign(entries[label],{first,moved,polls,losses,wait:ms(end-sent),withinGrace:end-sent<grace})
      if(order)entries[label].overlap=entries[label].receive<entries.observer.finish
      return {status,hash:hash(JSON.stringify(body))}
    }
    const observer=request('observer',watcher)
    await Promise.race([entered.promise,observer])
    if(feedback)await sleep(100)
    const replies=await Promise.all([observer,request('same',actor,moves[actor]),request('far',far,moves[far])])
    const dt=process.threadCpuUsage(cpu)
    const profile=trace
    if(profile){
      gc.disconnect()
      trace=null
      delete profile.busy
      for(const k of ['turnMs','probeMs','gcWall'])profile[k]=ms(profile[k])
    }
    const saved=state(file)
    assert.equal(saved.tick,seconds*days)
    assert.equal(saved.stamp,now)
    assert.equal(saved.receipts,2*sites.length+replies.slice(1).filter(r=>r.status===200).length)
    if(feedback){
      for(const [i,to] of [actor,far].entries()){
        const retry=await send(to,'order',moves[to],undefined,'retry')
        assert.equal(retry.status,replies[i+1].status)
        if(retry.status===200){
          const stale=await send(to,'order',{...moves[to],x:moves[to].x+1},undefined,'retry')
          assert.equal(stale.status,409)
          assert.equal(stale.body.code,'stale_order')
        }
      }
      delete entries.retry
      assert.deepEqual(state(file),saved)
    }
    backup()
    assert.deepEqual(state(file+'.bak'),saved)
    console.log(JSON.stringify({name,seconds,days,load,entries,progress,profile,thread:ms((dt.user+dt.system)/1000),saved}))
    return {saved,replies}
  })
}
try{
  await run(createFrontier,join(dir,'start.db'),setup)
  const order=[['prior',reference.createFrontier],['candidate',createFrontier]]
  if(reverse)order.reverse()
  const before=await measure(...order[0])
  assert.deepEqual(await measure(...order[1]),before)
}finally{rmSync(dir,{recursive:true,force:true})}
