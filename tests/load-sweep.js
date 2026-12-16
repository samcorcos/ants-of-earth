// Private synthetic gates. No player data or network.
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {once} from 'node:events'
import {mkdtempSync,rmSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
const hash=s=>createHash('sha256').update(s).digest('hex')
const cookie=id=>hash('synthetic sweep '+id)
const ms=x=>Math.round(x*10)/10
const cpu=x=>ms((x.system+x.user)/1000)
const [source,scale,mode]=process.argv.slice(2)
const count=Number(scale),late=mode==='late'
assert.ok(Number.isInteger(count)&&count>=1&&count<=16&&['live','late'].includes(mode))
const {createFrontier}=await import(pathToFileURL(resolve(source,'index.js')))
const {createRegion,register,apply,advance,snapshot}=await import(pathToFileURL(resolve(source,'region.js')))
const {spot}=await import(pathToFileURL(resolve(source,'habitat.js')))

function gates(count,late){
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
  // In the late arm the sweep arrives just as that scout expires.
  jump(late?4:5)
  for(const {b,to} of groups)apply(w,b.p,{type:'watch',from:b.n.id,to})
  jump(78)
  for(const {c,to} of groups)apply(w,c.p,{type:'claim',from:c.n.id,to})
  jump(79)
  for(const {b,to} of groups)apply(w,b.p,{type:'claim',from:b.n.id,to})
  // C sends again. The third claim lands at 91, after the controls
  // have had exactly one opportunity to clear a live watch.
  for(const {c,to} of groups)apply(w,c.p,{type:'claim',from:c.n.id,to})
  jump(89)
  return {w,clients,groups}
}
const {w,clients,groups}=gates(count,late)
const dir=mkdtempSync(join(tmpdir(),'ants-gates-')),path=join(dir,'world.db')
let tick=89,app,db
function open(){
  app=createFrontier({path,seed:42,now:()=>1000+tick})
  db=new DatabaseSync(path)
}
async function close(){
  db.close()
  const done=once(app.server,'close')
  app.server.close()
  await done
}
function request({id},cmd){
  return new Promise(resolve=>{
    const req=Readable.from(cmd?[JSON.stringify(cmd)]:[])
    req.url=cmd?'/api/order':'/api/state'
    req.method=cmd?'POST':'GET'
    req.headers={host:'localhost',cookie:'ants_session='+cookie(id),
      'content-type':'application/json','x-ants-region':'home'}
    app.server.emit('request',req,{
      setHeader(){},
      writeHead(status){this.status=status},
      end(text){resolve({text,status:this.status,at:performance.now()})}
    })
  })
}
const log=createHash('sha256')
const read=({status,text},c)=>{
  const view=JSON.parse(text)
  assert.equal(status,200,text.slice(0,100))
  assert.equal(view.me.id,c.id)
  assert.equal(view.tick,tick)
  const key=view.me.orderKey
  delete view.me.orderKey
  const state=JSON.stringify(view)
  assert.equal(hash(state),hash(JSON.stringify(snapshot(w,c.p,'home'))))
  log.update(state)
  return key
}
const world=()=>db.prepare('SELECT data FROM region').get().data
const receipts=()=>db.prepare('SELECT COUNT(*) AS n FROM receipts').get().n
const writes=()=>db.prepare('SELECT COUNT(*) AS n FROM writes').get().n
try{
  open()
  db.exec('BEGIN IMMEDIATE')
  for(const {id} of clients)db.prepare('INSERT INTO sessions VALUES(?,?)').run(hash(cookie(id)),id)
  db.prepare('UPDATE region SET data=?,stamp=?').run(JSON.stringify(w),1000+tick)
  db.exec('CREATE TABLE writes(n INTEGER); CREATE TRIGGER hits AFTER INSERT ON region BEGIN INSERT INTO writes VALUES(1); END; COMMIT')
  const views=await Promise.all(clients.map(c=>request(c)))
  const orders=clients.map((c,i)=>({...c.cmd,key:read(views[i],c)}))
  for(const {a,to} of groups)assert.equal(snapshot(w,a.p,'home').nodes.find(n=>n.id===to).watched,true)
  const before=hash(world())
  tick++
  // Time only this one burst. Each arm warms its own module on the same
  // earned setup and polls before this point. Parse and compare afterward.
  const processStart=process.cpuUsage(),start=process.threadCpuUsage(),at=performance.now()
  const replies=await Promise.all(clients.map((c,i)=>request(c,orders[i])))
  const total=performance.now()-at,thread=cpu(process.threadCpuUsage(start)),processMs=cpu(process.cpuUsage(processStart))
  const peakKiB=process.resourceUsage().maxRSS
  const samples=replies.map(r=>r.at-at).sort((a,b)=>a-b)
  const p95=ms(samples[Math.ceil(samples.length*.95)-1])
  const hits=writes()
  // Check each private response at its own point in the sequential model.
  advance(w,1)
  // Is it worth spending a guard? Fork the earned state and change
  // just that action. Everyone else steers exactly as before.
  const wait=structuredClone(w)
  for(const c of clients)if(c.cmd.type!=='sweep')apply(wait,wait.players[c.id-1],c.cmd)
  advance(wait,1)
  for(const {a,c,to} of groups)assert.equal(wait.nodes[to-1].owner,late?a.id:c.id)
  for(const [i,c] of clients.entries()){
    const r=replies[i]
    if(late&&c.cmd.type==='sweep'){
      assert.equal(r.status,409)
      assert.equal(JSON.parse(r.text).error,'No rival scouts at this nest.')
      assert.throws(()=>apply(w,c.p,c.cmd),/No rival scouts/)
      log.update(r.text)
    }else{
      apply(w,c.p,c.cmd)
      read(r,c)
    }
  }
  for(const {a} of groups){
    assert.equal(a.n.guard,late?7:6)
    assert.equal(a.n.detour.uses,1)
  }
  const after=hash(world()),worldBytes=Buffer.byteLength(world())
  assert.equal(after,hash(JSON.stringify(w)))
  assert.equal(receipts(),count*(late?3:4))
  // Restore a cold backup and retry the first worker's paid direction.
  app.backup()
  await close()
  renameSync(path+'.bak',path)
  open()
  read(await request(clients[0],orders[0]),clients[0])
  assert.equal(hash(world()),after)
  assert.equal(receipts(),count*(late?3:4))
  assert.equal(writes(),hits)
  tick+=30
  advance(w,30)
  const final=await Promise.all(clients.map(c=>request(c)))
  final.forEach((r,i)=>read(r,clients[i]))
  for(const {a} of groups)assert.equal(a.n.owner,a.id)
  const trips=clients.filter(c=>c.cmd.type==='forage').reduce((sum,c)=>{
    const {local,i}=spot(w,c.n)
    return sum+(w.grounds[local.id]?.workers[i]?.trips??0)
  },0)
  const noSweep=hash(JSON.stringify(wait))
  const end=hash(world())
  assert.equal(end,hash(JSON.stringify(w)))
  console.log(JSON.stringify({noSweep,trips,source,count,mode,orders:orders.length,accepted:receipts(),hits,worldBytes,
    thread,processMs,wall:ms(total),p95,peakKiB,before,after,end,views:log.digest('hex')}))
}finally{
  if(db?.isOpen)await close()
  rmSync(dir,{recursive:true,force:true})
}
