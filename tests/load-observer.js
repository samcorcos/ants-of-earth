// An independent event loop sends the same worker input to four local worlds.
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {createFrontier} from '../server/index.js'
import {createRegion,register,advance,apply,snapshot} from '../server/region.js'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {request,Agent} from 'node:http'
import assert from 'node:assert/strict'

const clock=()=>performance.now()
const ms=t=>Math.round(t*10)/10
const digest=s=>createHash('sha256').update(s).digest('hex')
const token=id=>digest('private observer '+id)
const driver=new URL(import.meta.url)

if(!isMainThread){
  let app,tick,record,cpu
  parentPort.on('message',async ({task,path,initial,gap})=>{
    if(task==='start'){
      tick=0
      record={}
      app=createFrontier({path,now:()=>1000+tick,seed:42})
      const db=new DatabaseSync(path)
      db.prepare('UPDATE region SET data=?').run(initial)
      for(const id of [33,34])db.prepare('INSERT INTO sessions VALUES(?,?)').run(digest(token(id)),id)
      db.close()
      app.server.prependListener('request',(req,res)=>{
        const name=req.headers['x-trial']
        record[name]={enter:clock()}
        res.once('finish',()=>record[name].out=clock())
      })
      app.server.listen(0,'127.0.0.1')
      await once(app.server,'listening')
      parentPort.postMessage(app.server.address().port)
    }else if(task==='jump'){
      tick=gap
      parentPort.postMessage(true)
    }else if(task==='measure'){
      cpu=process.threadCpuUsage()
      parentPort.postMessage(true)
    }else{
      const used=process.threadCpuUsage(cpu)
      const end=once(app.server,'close')
      app.server.close()
      await end
      parentPort.postMessage({record,cpuMs:ms((used.user+used.system)/1000)})
    }
  })
}else{
  const [gap=720,pairs=2]=process.argv.slice(2).map(Number)
  assert.ok(Number.isInteger(gap)&&gap>0&&gap<=86400&&Number.isInteger(pairs)&&pairs>0)
  const seed=createRegion(42)
  for(const to of [9,4]){
    const p=register(seed)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(seed,p,{type:'yard',action})
    apply(seed,p,{type:'found',to})
  }
  const initial=JSON.stringify(seed)
  const ideal=JSON.parse(initial)
  advance(ideal,gap)
  const actor=ideal.players[32]
  const panel=(w,i)=>JSON.stringify(snapshot(w,w.players[i-1],'home'))
  const quietView=digest(panel(ideal,34))
  const site=snapshot(ideal,actor,'home').grounds?.find(f=>f.sites.includes(9))
  assert.ok(site,'Use an interval where the worker still owns Willow bend')
  const {x,y}=site.crops[0]
  const order={type:'forage',action:'move',to:9,ground:site.id,x,y}
  apply(ideal,actor,order)
  const expected=digest(JSON.stringify(ideal)),view=digest(panel(ideal,33))
  console.log(JSON.stringify({gap,pairs,expected:expected.slice(0,16),node:process.version}))
  const thread=new Worker(driver)
  const dir=mkdtempSync(join(tmpdir(),'ants-observer-'))
  async function call(task,data={}){
    const reply=once(thread,'message')
    thread.postMessage({task,...data})
    return (await reply)[0]
  }
  let num=0
  async function trial(warm,visit,pair){
    const path=join(dir,'trial'+(++num)+'.db')
    const port=await call('start',{initial,path})
    const pool=new Agent({keepAlive:true})
    function send(name,id,cmd){
      const at=clock()
      return new Promise((resolve,reject)=>{
        const req=request({agent:pool,port,host:'127.0.0.1',method:cmd?'POST':'GET',
          path:cmd?'/api/order':'/api/state',headers:{Cookie:'ants_session='+token(id),
          'Content-Type':'application/json','X-Ants-Region':'home','X-Trial':name}},res=>{
          let body=''
          res.setEncoding('utf8')
          res.on('error',reject)
          res.on('data',text=>body+=text)
          res.on('end',()=>{
            try{
              const state=JSON.parse(body)
              assert.equal(res.statusCode,200,state.error)
              const key=state.me.orderKey
              delete state.me.orderKey
              resolve({sent:at,end:clock(),key,hash:digest(JSON.stringify(state))})
            }catch(err){reject(err)}
          })
        })
        req.on('error',reject)
        req.end(cmd&&JSON.stringify(cmd))
      })
    }
    try{
      const [worker]=await Promise.all([send('early',33),send('lastVisit',34)])
      await call('jump',{gap})
      if(warm)await send('current',33)
      await call('measure')
      const t=clock()
      const quiet=visit?send('observer',34):null
      await sleep(Math.max(0,Math.ceil(t+25-clock())))
      const [turn,other]=await Promise.all([send('worker',33,{...order,key:worker.key}),quiet])
      const {record,cpuMs}=await call('stop')
      const db=new DatabaseSync(path,{readOnly:true})
      const world=digest(db.prepare('SELECT data FROM region').get().data)
      const receipts=db.prepare('SELECT count(*) n FROM receipts').get().n
      db.close()
      assert.equal(turn.hash,view)
      if(visit)assert.equal(other.hash,quietView)
      assert.equal(world,expected)
      assert.equal(receipts,1)
      const at=record.worker
      console.log(JSON.stringify({pair,warm,visit,cpuMs,sendLag:ms(turn.sent-t-25),
        beforeHandler:ms(at.enter-turn.sent),handler:ms(at.out-at.enter),worker:ms(turn.end-turn.sent),
        observer:visit?ms(other.end-other.sent):null,
        overlap:visit&&at.enter<record.observer.out,matched:true}))
    }finally{pool.destroy()}
  }
  try{
    for(let p=1;p<=pairs;p++){
      const order=[[true,false],[true,true],[false,false],[false,true]]
      if(p%2===0)order.reverse()
      for(const [warm,visit] of order)await trial(warm,visit,p)
    }
  }finally{
    await thread.terminate()
    rmSync(dir,{recursive:true,force:true})
  }
}
