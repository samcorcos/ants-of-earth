// Node 24. node tests/load-crowd.js 512 1024
// A synthetic populated save for measuring recovery, not a change to admissions.
// Never uses an existing world or a remote service.
import {apply,createRegion,advance,register,indexRegion,snapshot} from '../server/region.js'
import {createFrontier} from '../server/index.js'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'

const hash=s=>createHash('sha256').update(s).digest('hex')
const cpu=()=>{const {user,system}=process.cpuUsage();return Math.round((user+system)/1000)}
const elapsed=()=>Math.round(performance.now())
const token=i=>hash('fixture '+i)
function build(count){
  const w=createRegion(42)
  const group=[]
  for(let i=0;i<count;i++){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    if(i%3)apply(w,p,{type:'outpost',enabled:true})
    group.push(p)
  }
  function treaty() {
    for(let i=0;i<count;i+=2) {
      const p=group[i],q=group[i+1]
      apply(w,p,{type:'offer',to:q.id})
      apply(w,q,{type:'accept',to:p.id})
    }
  }
  treaty()
  advance(w,3600)
  treaty()
  return {w,group}
}

async function run(count){
  assert.ok(Number.isInteger(count)&&count>0&&count%2===0&&count<=1024)
  const dir=mkdtempSync(join(tmpdir(),'ants-crowd-')),path=join(dir,'world.db')
  const {w,group}=build(count)
  let stamp=1000
  let server,backup,addr
  async function open(){
    ;({server,backup}=createFrontier({path,now:()=>stamp,seed:42}))
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    addr='http://127.0.0.1:'+server.address().port+'/api/'
  }
  async function stop(){
    server.close()
    await once(server,'close')
  }
  try {
    await open()
    await stop()
    const db=new DatabaseSync(path)
    db.exec('BEGIN IMMEDIATE')
    const session=db.prepare('INSERT INTO sessions VALUES(?,?)')
    const row=db.prepare('INSERT INTO receipts VALUES(?,?,?)')
    for(const p of group){
      session.run(hash(token(p.id)),p.id)
      for(let i=0;i<32;i++)row.run(p.id,token(p.id+'_'+i).slice(0,27),hash('receipt '+i))
    }
    db.prepare('UPDATE region SET data=?').run(JSON.stringify(w))
    db.exec('COMMIT')
    db.close()
    const keys=[]
    async function visit(i,operation){
      const id=group[i].id
      const post=!!operation
      const res=await fetch(addr+(post?'order':'state'),{method:post?'POST':'GET',
        headers:{Cookie:'ants_session='+token(id),'X-Ants-Region':i%5?'0':'home','Content-Type':'application/json'},
        body:post?JSON.stringify({type:'policy',policy:'harvest',key:operation==='stale'?'expired':keys[i]}):undefined})
      const data=await res.json()
      if(operation==='stale'){
        assert.equal(res.status,409)
        assert.equal(data.code,'stale_order')
      } else {
        assert.equal(res.status,200)
        assert.equal(data.me.id,id)
        assert.equal(data.tick,w.tick+stamp-1000)
        assert.ok(data.nodes.every(n=>!n.detour||n.owner===id))
        keys[i]=data.me.orderKey
      }
      return data
    }
    async function burst(label,choose){
      const samples=[],start=elapsed(),t=cpu()
      for(let j=0;j<count;j+=64)await Promise.all(group.slice(j,j+64).map(async(_,k)=>{
        const before=elapsed()
        await visit(j+k,choose(j+k))
        samples.push(elapsed()-before)
      }))
      samples.sort((a,b)=>a-b)
      console.log({label,count,wallMs:elapsed()-start,cpuMs:cpu()-t,p95:samples[Math.ceil(.95*samples.length)-1]})
    }
    await open()
    await burst('80% Fair Oaks',()=>null)
    await burst('mixed',i=>i%8===0?'stale':i%4===1?'write':null)
    backup()
    await stop()
    const copy=new DatabaseSync(path+'.bak',{readOnly:true})
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.equal(copy.prepare('SELECT COUNT(*) n FROM receipts').get().n,count*32)
    const raw=copy.prepare('SELECT data FROM region').get().data
    copy.close()
    const committed=JSON.parse(raw)
    for(const [i,p] of group.entries())assert.equal(committed.players[p.id-1].policy,i%4===1?'harvest':'guard')
    stamp+=7200
    const start=elapsed(),t=cpu()
    await open()
    const state=await visit(0)
    await stop()
    const check=new DatabaseSync(path,{readOnly:true})
    const after=check.prepare('SELECT data FROM region').get().data
    check.close()
    console.log({count,sites:w.nodes.length,regions:w.regions.length,history:group.filter(p=>p.milestones?.pact).length,
      tick:state.tick,dbMiB:(statSync(path).size/1048576).toFixed(1),peakMiB:Math.round(process.resourceUsage().maxRSS/1024),
      restartMs:elapsed()-start,restartCpuMs:cpu()-t,digest:hash(after).slice(0,16)})
    advance(committed,7200)
    assert.deepEqual(JSON.parse(after),JSON.parse(JSON.stringify(committed)))
  } finally {
    if(server?.listening)await stop()
    rmSync(dir,{recursive:true})
  }
}
// For a paired CPU comparison, supply a trusted local copy of the previous
// server directory. No socket or database in this mode.
async function views(count,reference){
  const {w,group}=build(count)
  const index=indexRegion(w)
  for(const [i,p] of group.entries()){
    const scope=i%5===0?'home':0
    const expected=JSON.stringify(reference(w,p,scope))
    const actual=JSON.stringify(snapshot(w,p,scope,index))
    assert.ok(actual===expected,'Snapshot changed at viewer '+i)
  }
  const samples=[[],[]]
  let length
  for(const indexed of [0,1,1,0,0,1]){
    const start=cpu()
    const shared=indexed?indexRegion(w):null
    let chars=0
    for(const [i,p] of group.entries()){
      const scope=i%5===0?'home':0
      const state=indexed?snapshot(w,p,scope,shared):reference(w,p,scope)
      chars+=JSON.stringify(state).length
    }
    samples[indexed].push(cpu()-start)
    length??=chars
    assert.equal(chars,length)
  }
  console.log({count,referenceMs:samples[0],indexedMs:samples[1]})
}

if(process.argv[2]==='--views'){
  const reference=await import(pathToFileURL(resolve(process.argv[3],'region.js')))
  for(const count of process.argv.slice(4).map(Number)){
    assert.ok(Number.isInteger(count)&&count>0&&count%2===0&&count<=1024)
    await views(count,reference.snapshot)
  }
}else{
  for(const n of process.argv.length>2?process.argv.slice(2).map(Number):[256])await run(n)
}
