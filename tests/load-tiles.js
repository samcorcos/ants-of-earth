// Node 24. node tests/load-tiles.js /trusted/previous/server [profiles] [turns] [periodMs] [pairs]
// One process. Temporary worlds. All requests use the real in-process
// listener and SQLite, with no sockets, browser or external credentials.
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance} from '../server/region.js'
import {ordinary,spot} from '../server/habitat.js'
import {createFrontier} from '../server/index.js'
import {Readable} from 'node:stream'
import {once} from 'node:events'
import {mkdtempSync,rmSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as sleep} from 'node:timers/promises'

const [source,count='128',turns='12',pace='750',pairs='2']=process.argv.slice(2)
const [n,rounds,period,repetitions]=[count,turns,pace,pairs].map(Number)
assert.ok(source&&[n,rounds,period,repetitions].every(Number.isInteger))
assert.ok(n>=8&&n%4===0&&n<=256&&rounds>=4&&rounds%2===0&&rounds<=48&&period>=0&&repetitions>0)
const prior=await import(pathToFileURL(resolve(source,'index.js')))
const hash=s=>createHash('sha256').update(s).digest('hex')
const cookie=id=>hash('synthetic tile '+id)
const clock=()=>performance.now()
const ms=x=>Math.round(x*10)/10
function fixture(){
  const w=createRegion(42),clients=[]
  const population=[]
  // Spread arrivals across the original regions before filling new ones.
  for(let j=0;j<n;j++){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    const landing=w.nodes.filter(o=>ordinary(o)&&!o.owner&&o.region!==1)
      .sort((a,b)=>(population[a.region]||0)-(population[b.region]||0))[0]
    apply(w,p,{type:'found',to:landing.id})
    population[landing.region]=(population[landing.region]||0)+1
    const {local,i}=spot(w,landing)
    const seed={type:'forage',action:'move',to:landing.id,ground:local.id,x:i%2?712:188,y:205}
    apply(w,p,seed)
    clients.push({id:p.id,i,seed,j,area:landing.region})
  }
  advance(w,10)
  let lessons=0
  for(const {id,i,j,seed} of clients){
    const a=w.grounds[seed.ground].workers[i]
    if(j%4>=2&&!a.away&&a.route.length){
      apply(w,w.players[id-1],{...seed,action:'teach'})
      lessons++
    }
  }
  advance(w,27-w.tick)
  const data=JSON.stringify(w)
  console.log({node:process.version,n,rounds,period,repetitions,workers:clients.length,lessons,
    ai:w.players.filter(p=>p.ai).length,regions:population.filter(Boolean).length,bytes:Buffer.byteLength(data),fixture:hash(data)})
  return {data,clients}
}
const start=fixture()
function next(c,k,areas){
  if(c.j%4===3)return {kind:'visit',scope:(k+c.area+1)%areas}
  if(c.j%4===2)return {kind:'home',scope:'home'}
  if(c.j%8===0){
    if(k%8===0)return {kind:'steer',scope:'home',cmd:{...c.seed,key:c.key}}
    if(k%8===3&&c.last)return {kind:'retry',scope:'home',cmd:c.last}
    if(k%8!==4)return {kind:'home',scope:'home'}
  }
  // Turn around the pools, then try a seed. At pickup, some orders
  // will be too late even though they carry a valid key.
  const point=[{x:450,y:16},{x:455,y:370},null,null][(k+c.j%2)%4]
  return {kind:'steer',scope:'home',cmd:{...c.seed,...point,key:c.key}}
}
async function run(factory,offset){
  const dir=mkdtempSync(join(tmpdir(),'ants-tiles-')),path=join(dir,'world.db')
  const clients=structuredClone(start.clients)
  const areas=JSON.parse(start.data).regions.length
  const log=createHash('sha256')
  const stats=[],samples=[],durations=[]
  let app,db,tick=27,batches,retry,backupMs
  function open(){
    app=factory({path,seed:42,now:()=>{batches?.push(clock());return 1000+tick}})
    db=new DatabaseSync(path)
  }
  async function close(){
    db.close()
    const done=once(app.server,'close')
    app.server.close()
    await done
  }
  const world=()=>db.prepare('SELECT data FROM region').get().data
  const receipts=()=>db.prepare('SELECT player,COUNT(*) AS n FROM receipts GROUP BY player ORDER BY player').all()
  function request(c,{scope='home',cmd,kind='setup'}={}){
    return new Promise(resolve=>{
      const req=Readable.from(cmd?[JSON.stringify(cmd)]:[])
      req.url=cmd?'/api/order':'/api/state'
      req.method=cmd?'POST':'GET'
      req.headers={host:'localhost',cookie:'ants_session='+cookie(c.id),
        'content-type':'application/json','x-ants-region':String(scope)}
      app.server.emit('request',req,{
        setHeader(){},
        writeHead(status){this.status=status},
        end(text){resolve({text,status:this.status,at:clock(),c,scope,cmd,kind})}
      })
    })
  }
  function read(r){
    const {status,c,cmd,text,kind,scope}=r
    const view=JSON.parse(text)
    if(status===409){
      assert.equal(kind,'steer')
      assert.ok(!view.code&&view.error)
      log.update(text)
      return
    }
    assert.equal(status,200,text.slice(0,100))
    assert.equal(view.tick,tick)
    assert.equal(view.me.id,c.id)
    if(scope!=='home')assert.equal(view.region,scope)
    assert.ok(view.nodes.every(o=>!o.detour||o.owner===c.id))
    c.key=view.me.orderKey
    if(kind==='steer'){
      c.last=cmd
      c.accepted=(c.accepted??0)+1
      retry={c,cmd}
    }
    log.update(text.replace(c.key,'KEY'))
  }
  async function refresh(){
    for(const r of await Promise.all(clients.map(c=>request(c))))read(r)
  }
  function checkpoint(){
    const data=world()
    log.update(data)
    const counts=receipts()
    const expected=clients.filter(c=>c.accepted).map(c=>[c.id,Math.min(c.accepted,32)])
    assert.deepEqual(counts.map(r=>[r.player,r.n]),expected)
    assert.equal(JSON.parse(data).tick,tick)
    return hash(data)
  }
  try{
    open()
    db.exec('BEGIN IMMEDIATE')
    const add=db.prepare('INSERT INTO sessions VALUES(?,?)')
    for(const c of clients)add.run(hash(cookie(c.id)),c.id)
    db.prepare('UPDATE region SET data=?').run(start.data)
    db.exec('COMMIT')
    await refresh()
    // One accepted key per profile in flight. A virtual second closes
    // only after the entire wave. Late waves carry their debt forward.
    for(let half=0;half<2;half++){
      const epoch=clock()
      for(let step=0;step<rounds/2;step++){
        const k=half*rounds/2+step
        const deadline=epoch+step*period
        if(clock()<deadline)await sleep(deadline-clock())
        const at=clock(),cpu=process.cpuUsage()
        tick++
        batches=[]
        const slot=(offset+k*17)%n
        const queue=clients.slice(slot).concat(clients.slice(0,slot))
        const replies=await Promise.all(queue.map(c=>request(c,next(c,k,areas))))
        const starts=batches
        batches=null
        assert.equal(starts.length,Math.ceil(n/64))
        for(const r of replies)read(r)
        const elapsed=process.cpuUsage(cpu)
        const end=clock()
        stats.push({cpu:(elapsed.system+elapsed.user)/1000,wall:end-at,debt:Math.max(0,end-deadline-period)})
        for(const [i,r] of replies.sort((a,b)=>a.at-b.at).entries()){
          const lag=starts[Math.floor(i/64)]-deadline
          assert.ok(lag<=r.at-deadline)
          samples.push({kind:r.kind,status:r.status,id:r.c.id,ms:r.at-deadline,service:r.at-at,lag})
        }
      }
      durations.push(clock()-epoch)
      const digest=checkpoint()
      if(!half){
        const t=clock()
        app.backup()
        await close()
        renameSync(path+'.bak',path)
        open()
        assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
        assert.equal(checkpoint(),digest)
        assert.ok(retry)
        read(await request(retry.c,{cmd:retry.cmd,kind:'retry'}))
        assert.equal(checkpoint(),digest)
        await refresh()
        backupMs=clock()-t
      }
    }
    return {oracle:log.digest('hex'),stats,samples,backupMs,wall:durations[0]+durations[1]}
  }finally{
    await close()
    rmSync(dir,{recursive:true})
  }
}
function report(label,records){
  const rows=records.flatMap(r=>r.stats),samples=records.flatMap(r=>r.samples)
  const turns=samples.filter(s=>s.kind==='steer'),active=turns.filter(s=>s.status===200)
  const stat=(xs,key='ms')=>{
    const a=xs.map(x=>x[key]).sort((a,b)=>a-b)
    return [.5,.95,.99,1].map(q=>ms(a[Math.ceil(q*a.length)-1]))
  }
  const sum=(rs,k)=>ms(rs.reduce((a,r)=>a+r[k],0))
  const byPlayer=new Map()
  for(const x of active)byPlayer.set(x.id,Math.max(x.ms,byPlayer.get(x.id)||0))
  console.log(JSON.stringify({label,requests:samples.length,active:active.length,refusals:turns.length-active.length,
    retries:samples.filter(r=>r.kind==='retry').length,restarts:records.length,
    wallMs:records.map(r=>ms(r.wall)),cpuMs:records.map(r=>sum(r.stats,'cpu')),busyMs:records.map(r=>sum(r.stats,'wall')),
    backupRestoreMs:records.map(r=>ms(r.backupMs)),overdue:rows.filter(s=>s.debt>0).length,
    debt:stat(rows,'debt'),turnMs:stat(active),serviceMs:stat(active,'service'),lagMs:stat(active,'lag'),
    homeMs:stat(samples.filter(s=>s.kind==='home')),visitorMs:stat(samples.filter(s=>s.kind==='visit')),
    maxByPlayer:stat([...byPlayer.values()].map(ms=>({ms}))),over8s:active.filter(s=>s.ms>8000).length,oracles:records.map(r=>r.oracle.slice(0,16))}))
}
const runs=[[],[]]
for(let i=0;i<repetitions;i++){
  for(const j of i%2?[1,0]:[0,1]){
    const result=await run(j?createFrontier:prior.createFrontier,i*19)
    runs[j].push(result)
  }
  assert.equal(runs[0][i].oracle,runs[1][i].oracle)
}
for(const [j,rows] of runs.entries())report(j?'after':'before',rows)
