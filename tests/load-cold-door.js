// node tests/load-cold-door.js [unoccupied seconds] [occupied seconds] [founders]
import {createFrontier} from '../server/index.js'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,copyFileSync,existsSync} from 'node:fs'
import {tmpdir,loadavg} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {request} from 'node:http'
import assert from 'node:assert/strict'

const [empty=86400,occupied=10815,count=12]=process.argv.slice(2).map(Number)
for(const seconds of [empty,occupied])assert.ok(Number.isInteger(seconds)&&seconds>=600&&seconds<=86400)
assert.ok(Number.isInteger(count)&&count>=1&&count<=12)
const hash=s=>createHash('sha256').update(s).digest('hex')
const dir=mkdtempSync(join(tmpdir(),'ants-door-'))
const main=join(dir,'world.db')
const cost=v=>Math.round((v.user+v.system)/1000)
let now=1e6,app
async function open(path){
  app=createFrontier({path,seed:72,now:()=>now})
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
}
async function close(){
  const stopped=once(app.server,'close')
  app.server.close()
  await stopped
  app=null
}
function state(file){
  const db=new DatabaseSync(file,{readOnly:true})
  try{
    const {stamp,data}=db.prepare('SELECT stamp,data FROM region').get()
    const w=JSON.parse(data)
    return {stamp,tick:w.tick,world:hash(data),bytes:Buffer.byteLength(data),routes:w.routes.length,
      owned:w.nodes.filter(n=>n.owner&&!w.players[n.owner-1].ai).length,
      sessions:db.prepare('SELECT count(*) n FROM sessions').get().n,
      receipts:db.prepare('SELECT count(*) n FROM receipts').get().n}
  }finally{db.close()}
}
async function send(client,cmd){
  const route=!client.cookie?'join':cmd?'order':'state'
  const req=request({host:'127.0.0.1',port:app.server.address().port,path:'/api/'+route,
    method:route==='state'?'GET':'POST',headers:{'Content-Type':'application/json','X-Ants-Region':'home',Cookie:client.cookie??''}})
  req.end(route==='state'?undefined:JSON.stringify(cmd??{}))
  const [res]=await once(req,'response')
  let body=''
  for await(const chunk of res)body+=chunk
  const value=JSON.parse(body)
  assert.equal(res.statusCode,200,value.error)
  if(route==='join')client.cookie=res.headers['set-cookie'][0].split(';')[0]
  client.key=value.me.orderKey
  delete value.me.orderKey
  return value
}
async function admission(seconds,profiles){
  const client={}
  now+=seconds
  const load=loadavg()[0]
  const start=performance.now(),cpu=process.cpuUsage(),thread=process.threadCpuUsage()
  const s=await send(client)
  const timing={thread:cost(process.threadCpuUsage(thread)),cpu:cost(process.cpuUsage(cpu)),wall:Math.round(performance.now()-start)}
  const saved=state(main)
  assert.equal(saved.stamp,now)
  assert.equal(saved.tick,now-1e6)
  assert.equal(saved.sessions,profiles+1)
  assert.equal(saved.receipts,profiles*8)
  assert.equal(existsSync(main+'.recovering'),false)
  assert.deepEqual(state(main+'.bak'),saved)
  console.log(JSON.stringify({seconds,profiles,load,...timing,...saved,view:hash(JSON.stringify(s))}))
  return client
}
try{
  console.log(JSON.stringify({seed:72,node:process.version,unit:'ms'}))
  await open(main)
  const first=await admission(empty,0)
  const homes=[]
  for(let i=0;i<count;i++){
    const c=i?{}:first
    if(i)await send(c)
    const issue=cmd=>send(c,{...cmd,key:c.key})
    let s
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])s=await issue({type:'yard',action})
    const to=s.me.landing?.id??s.nodes.find(n=>!n.owner).id
    homes.push(to)
    await issue({type:'found',to})
    c.last={type:'outpost',enabled:true,key:c.key}
    await send(c,c.last)
  }
  await close()
  const start=state(main)
  console.log(JSON.stringify({homes,start}))
  await open(main)
  await admission(occupied,count)
  const view=await send(first)
  const end=state(main)
  assert.notEqual(end.world,start.world)
  await close()
  const copy=join(dir,'copy.db')
  copyFileSync(main+'.bak',copy)
  await open(copy)
  assert.deepEqual(await send(first),view)
  assert.deepEqual(await send(first,first.last),view)
  assert.deepEqual(state(copy),end)
  console.log(JSON.stringify({restore:true,receiptReplay:true,home:hash(JSON.stringify(view))}))
}finally{
  if(app)await close()
  rmSync(dir,{recursive:true,force:true})
}
