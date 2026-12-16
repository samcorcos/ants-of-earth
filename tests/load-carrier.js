// node tests/load-carrier.js /path/to/trusted/prior/server [pairs=1]
// Eight synthetic sessions. One rejoin plus seven paid dispatch decisions.
// All activity stays on loopback in a temporary SQLite world.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {Agent,request} from 'node:http'
import {createHash} from 'node:crypto'
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {tmpdir,loadavg} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {createFrontier} from '../server/index.js'

const [prior,pairText='1']=process.argv.slice(2)
const pairs=Number(pairText)
assert(prior&&Number.isInteger(pairs)&&pairs>=1&&pairs<=4)
const reference=await import(pathToFileURL(resolve(prior,'index.js')))
const dir=mkdtempSync(join(tmpdir(),'carrier-window-')),opening=join(dir,'start.db')
const ids=[0,1,2,3,4,5,6,7],late=[1,3,5],timely=[2,4,6,7]
const cookies=[]
const clock=()=>performance.now()
const hash=s=>createHash('sha256').update(s).digest('hex')
const ms=t=>Math.round(t*10)/10
const carrier=(i,action,road)=>({type:'carrier',to:i+2,action,road})
const flight=(body,i)=>body.nodes.find(n=>n.id===i+2).detour.freight.run
let tick=0,live=false,start,record
async function serve(factory,file,run){
  const app=factory({path:file,seed:42,now:()=>{
    const elapsed=live?Math.floor((clock()-start)/1000):0
    if(record)record.ticks.push(tick+elapsed)
    return 10000+tick+elapsed
  }})
  const {server}=app
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const agents=ids.map(()=>new Agent({keepAlive:true,maxSockets:1}))
  const keys=[]
  server.prependListener('request',(req,res)=>{
    const entry=record?.events[Number(req.headers['x-trial-id'])]
    if(!entry)return
    entry.receive=ms(clock()-start)
    res.on('finish',()=>entry.finish=ms(clock()-start))
  })
  async function send(i,cmd,key=keys[i]){
    const entry=record?.events[i]
    if(entry)entry.sent=ms(clock()-start)
    const join=cmd==='join',method=cmd?'POST':'GET'
    const req=request({host:'127.0.0.1',port:server.address().port,agent:agents[i],method,
      path:'/api/'+(join?'join':cmd?'order':'state'),
      headers:{Cookie:cookies[i]??'','Content-Type':'application/json','X-Ants-Region':'home','X-Trial-Id':i}})
    req.end(cmd?JSON.stringify(join?{}:{...cmd,key}):undefined)
    const [response]=await once(req,'response')
    if(response.headers['set-cookie'])cookies[i]=response.headers['set-cookie'][0].split(';')[0]
    let text=''
    for await(const chunk of response)text+=chunk
    const body=JSON.parse(text),status=response.statusCode
    if(entry)Object.assign(entry,{end:ms(clock()-start),status,tick:body.tick})
    if(status===200){
      keys[i]=body.me.orderKey
      delete body.me.orderKey
    }else if(!entry)assert.fail(JSON.stringify(body))
    return {status,body}
  }
  try{await run(send,app)}
  finally{
    live=false
    record=null
    for(const a of agents)a.destroy()
    server.close()
    await once(server,'close')
  }
}
async function setup(send){
  await Promise.all(ids.map(i=>send(i,'join')))
  await Promise.all(ids.map(i=>send(i,{type:'lesson',species:'guard',actions:['defend','defend','forage','nurse','nurse','nurse']})))
  await Promise.all(ids.map(i=>send(i,{type:'found',to:i+2})))
  await Promise.all(late.map(i=>send(i,carrier(i,'leave','root'))))
  tick=5
  await Promise.all(timely.map(i=>send(i,carrier(i,'leave','root'))))
  tick=11
  const replies=await Promise.all(ids.map(i=>send(i)))
  for(const i of [...late,...timely]){
    const r=flight(replies[i].body,i)
    assert.equal(r.phase,'stores')
    assert.equal(r.end,late.includes(i)?26:31)
  }
}
function state(db){
  const {stamp,data}=db.prepare('SELECT stamp,data FROM region').get()
  return {world:hash(data),stamp,receipts:db.prepare('SELECT count(*) n FROM receipts').get().n}
}
async function trial(pair,name,mode,factory){
  const file=join(dir,pair+'-'+mode+'-'+name+'.db')
  copyFileSync(opening,file)
  tick=11
  let outcome
  await serve(factory,file,async(send,app)=>{
    const db=new DatabaseSync(file)
    try{
      db.exec('CREATE TABLE writes (seen INTEGER); CREATE TRIGGER monitor AFTER INSERT ON region BEGIN INSERT INTO writes VALUES(1); END;')
      await Promise.all(ids.map(i=>send(i)))
      const before=state(db)
      tick=mode==='expired'?31:26
      const trial={pair,name,mode,load:loadavg()[0],ticks:[],events:ids.map(i=>({i}))}
      const cpu=process.threadCpuUsage()
      start=clock()
      live=mode==='live'
      record=trial
      const replies=await Promise.all(ids.map(i=>send(i,i?carrier(i,'return','moss'):'join')))
      const used=process.threadCpuUsage(cpu)
      record=null
      live=false
      const saved=state(db)
      const writes=db.prepare('SELECT count(*) n FROM writes').get().n
      assert.equal(replies[0].status,200)
      for(const i of late)assert.equal(replies[i].status,409)
      for(const i of timely){
        const {body,status}=replies[i]
        if(mode!=='live')assert.equal(status,mode==='expired'?409:200)
        if(status===200){
          assert.ok(body.tick<31)
          assert.equal(flight(body,i).back,'moss')
        }else assert.equal(status,409)
      }
      const accepted=timely.filter(i=>replies[i].status===200).length
      assert.equal(saved.receipts-before.receipts,accepted)
      app.backup()
      const backup=new DatabaseSync(file+'.bak',{readOnly:true})
      try{assert.deepEqual(state(backup),saved)}finally{backup.close()}
      const events=trial.events
      console.log(JSON.stringify({...trial,thread:ms((used.user+used.system)/1000),writes,accepted,
        inWindow:timely.filter(i=>events[i].status===200&&events[i].end<5000).length,world:saved.world}))
      outcome={saved,responses:hash(JSON.stringify(replies))}
    }finally{db.close()}
  })
  return outcome
}
try{
  await serve(createFrontier,opening,setup)
  for(let pair=1;pair<=pairs;pair++)for(const mode of ['fixed','expired','live']){
    const cases=[['prior',reference.createFrontier],['current',createFrontier]]
    if(pair%2===0)cases.reverse()
    const [a,b]=cases
    const left=await trial(pair,a[0],mode,a[1])
    const right=await trial(pair,b[0],mode,b[1])
    if(mode!=='live')assert.deepEqual(left,right)
  }
}finally{rmSync(dir,{recursive:true,force:true})}
