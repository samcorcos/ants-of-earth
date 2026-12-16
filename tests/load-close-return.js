// node tests/load-close-return.js /trusted/prior/server [seconds=720] [days=1]
// Eight synthetic profiles, one returning founder, two queued worker moves.
// Repeat days at a full 86,400 seconds only. No clock changes during a burst.
import assert from 'node:assert/strict'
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
assert(prior&&Number.isInteger(seconds)&&seconds>=600&&seconds<=86400)
assert(Number.isInteger(days)&&days>0&&days<=3&&(days===1||seconds===86400))
const reference=await import(pathToFileURL(resolve(prior,'index.js')))
const dir=mkdtempSync(join(tmpdir(),'worker-door-'))
const sites=[3,4,7,8,183,184,187,188],sessions={}
const stamp=100000,hash=s=>createHash('sha256').update(s).digest('hex'),clock=()=>performance.now()
const ms=n=>Math.round(n*10)/10
let now,base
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
  const app=factory({path:file,seed:42,now:()=>now})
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
  const response=await fetch(base+route,{method:post?'POST':'GET',headers,body:post?JSON.stringify(cmd??{}):undefined})
  const body=await response.json()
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
    server.prependListener('request',(req,res)=>{
      const label=req.headers['x-trial']
      if(!label)return
      entries[label]={receive:ms(clock()-start)}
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
      await new Promise(resolve=>setImmediate(resolve))
      const samples=progress[label]=[]
      for(let i=0;!done&&i<24;i++){
        const check=await send(to,'progress',null,ticket)
        if(label==='observer')entered.resolve()
        if(check.status===200){
          assert.deepEqual(Object.keys(check.body),['percent'])
          const p=check.body.percent
          if(p!==null){
            assert.ok(Number.isInteger(p)&&p>=0&&p<100&&p>=(samples.at(-1)??0))
            samples.push(p)
          }
        }else assert.equal(check.status,404)
        if(samples.length||i>=2)await Promise.race([pending,sleep(1500,null,{ref:false})])
      }
      const {body,status,end}=await pending
      assert.ok(status===200||order&&status===409)
      if(status===200)assert.equal(body.tick,seconds*days)
      Object.assign(entries[label],{sent,end,status,error:body.error})
      if(order)entries[label].overlap=entries[label].receive<entries.observer.finish
      return {status,hash:hash(JSON.stringify(body))}
    }
    const observer=request('observer',watcher)
    await Promise.race([entered.promise,observer])
    const replies=await Promise.all([observer,request('same',actor,moves[actor]),request('far',far,moves[far])])
    const dt=process.threadCpuUsage(cpu)
    const saved=state(file)
    assert.equal(saved.tick,seconds*days)
    assert.equal(saved.stamp,now)
    assert.equal(saved.receipts,2*sites.length+replies.slice(1).filter(r=>r.status===200).length)
    backup()
    assert.deepEqual(state(file+'.bak'),saved)
    console.log(JSON.stringify({name,seconds,days,load,entries,progress,thread:ms((dt.user+dt.system)/1000),saved}))
    return {saved,replies}
  })
}
try{
  await run(createFrontier,join(dir,'start.db'),setup)
  const before=await measure('prior',reference.createFrontier)
  assert.deepEqual(await measure('candidate',createFrontier),before)
}finally{rmSync(dir,{recursive:true,force:true})}
