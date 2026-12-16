// node tests/load-redirect.js /path/to/earlier/server [profiles=256] [pairs=4]
// Generated private SQLite worlds only. As in server-batch, hand a fixed
// burst of complete requests to the actual listener. No sockets or browsers.
import {createRegion,register,advance,apply} from '../server/region.js'
import {spot,ordinary} from '../server/habitat.js'
import {createFrontier} from '../server/index.js'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {Readable} from 'node:stream'
import assert from 'node:assert/strict'

const [path,count='256',pairs='4']=process.argv.slice(2)
const n=Number(count), repetitions=Number(pairs)
assert.ok(path&&Number.isInteger(n)&&n%8===0&&n>=8&&n<=256)
assert.ok(Number.isInteger(repetitions)&&repetitions>0)
const reference=await import(pathToFileURL(resolve(path,'index.js')))
const digest=text=>createHash('sha256').update(text).digest('hex')
const token=id=>digest('redirect fixture '+id)
const clock=()=>performance.now()
const ms=x=>Math.round(x*10)/10
function fixture(){
  const w=createRegion(42),people=[]
  for(let k=0;k<n;k++){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    const site=w.nodes.find(s=>!s.owner&&ordinary(s)&&s.region!==1)
    apply(w,p,{type:'found',to:site.id})
    const {local,i}=spot(w,site)
    const command={type:'forage',action:'move',to:site.id,ground:local.id}
    // Every other worker reaches a seed in 3-4 s. Some lose a tie.
    apply(w,p,{...command,...(k%2?{x:i%2?712:188,y:205}:{x:450,y:20})})
    people.push({id:p.id,i,cmd:{...command,x:450,y:390}})
  }
  advance(w,2)
  const data=JSON.stringify(w)
  advance(w,2)
  for(const [k,{cmd,i}] of people.entries()){
    const a=w.grounds[cmd.ground].workers[i]
    assert.ok(a.away)
    assert.equal(!!a.returning,k%2===1)
  }
  return {people,data}
}
const {people,data}=fixture()
const control='poll',normal='one in eight',crowded='half'
function workload(mode,rotation){
  const jobs=people.map((p,k)=>({...p,kind:k%2===0?'steer':
    mode===crowded||mode===normal&&k%8===1?'late':'poll'}))
  return jobs.slice(rotation).concat(jobs.slice(0,rotation))
}

async function run(factory,jobs){
  const dir=mkdtempSync(join(tmpdir(),'ants-turn-')),path=join(dir,'world.db')
  const batches=[]
  let time=100,watch=false
  const {server}=factory({path,seed:42,now:()=>{
    // Ordinary batches sample the clock exactly once on entering service.
    if(watch)batches.push(clock())
    return time
  }})
  const db=new DatabaseSync(path)
  try{
    db.exec('BEGIN IMMEDIATE; CREATE TABLE writes (stamp INTEGER)')
    db.prepare('UPDATE region SET data=?').run(data)
    const add=db.prepare('INSERT INTO sessions VALUES(?,?)')
    for(const p of jobs)add.run(digest(token(p.id)),p.id)
    db.exec('CREATE TRIGGER count_writes AFTER INSERT ON region BEGIN INSERT INTO writes VALUES(NEW.stamp); END; COMMIT')
    function send(p,post){
      return new Promise(resolve=>{
        const req=Readable.from(post?[JSON.stringify({...p.cmd,key:p.key})]:[])
        req.url=post?'/api/order':'/api/state'
        req.method=post?'POST':'GET'
        req.headers={host:'localhost',cookie:'ants_session='+token(p.id),'content-type':'application/json','x-ants-region':'home'}
        server.emit('request',req,{
          setHeader(){},
          writeHead(status){this.status=status},
          end(text){resolve({status:this.status,text,at:clock()})}
        })
      })
    }
    // Warm cache and get authentic keys from t2, before the pickup.
    const start=await Promise.all(jobs.map(p=>send(p,false)))
    for(const [k,r] of start.entries()){
      assert.equal(r.status,200)
      jobs[k].key=JSON.parse(r.text).me.orderKey
    }
    time+=2
    const t=clock(),usage=process.cpuUsage()
    watch=true
    const replies=await Promise.all(jobs.map(p=>send(p,p.kind!=='poll')))
    watch=false
    const end=clock(),cpu=process.cpuUsage(usage)
    // Complete GETs queue before the POST body readers finish. The stable
    // completion order identifies the service batch even when it split.
    assert.equal(batches.length,Math.ceil(n/64))
    const samples=[],checks=[]
    function check(r,p,expected){
      assert.equal(r.status,expected)
      const view=JSON.parse(r.text)
      if(expected===409)assert.match(view.error,/finish returning/)
      else{
        assert.equal(view.me.id,p.id)
        assert.equal(view.tick,time-98)
        delete view.me.orderKey
      }
      checks.push(digest(JSON.stringify(view)))
    }
    for(const [k,r] of replies.entries()){
      const {kind}=jobs[k]
      check(r,jobs[k],kind==='late'?409:200)
      samples.push({kind,elapsed:r.at-t})
    }
    const byTime=samples.slice().sort((a,b)=>a.elapsed-b.elapsed)
    for(const [k,s] of byTime.entries()){
      s.batch=Math.floor(k/64)
      s.lag=batches[s.batch]-t
      assert.ok(s.elapsed>=s.lag)
    }
    const writes=db.prepare('SELECT COUNT(*) AS n FROM writes').get().n
    const committed=()=>digest(db.prepare('SELECT data FROM region').get().data)
    const receipts=()=>db.prepare('SELECT player FROM receipts ORDER BY player').all().map(x=>x.player)
    const first=committed()
    assert.deepEqual(receipts(),jobs.filter(p=>p.kind==='steer').map(p=>p.id).sort((a,b)=>a-b))
    // Outside timing, resend one accepted command and one late command
    // after delivery. Only the latter may consume its original key.
    time+=8
    const repeated=jobs.find(p=>p.kind==='steer')
    const late=jobs.find(p=>p.kind==='late')
    for(const p of [repeated,late].filter(Boolean))check(await send(p,true),p,200)
    assert.deepEqual(receipts(),jobs.filter(p=>p.kind==='steer'||p===late).map(p=>p.id).sort((a,b)=>a-b))
    return {samples,writes,cpu:(cpu.user+cpu.system)/1000,wall:end-t,
      oracle:[first,committed(),digest(checks.join(''))]}
  }finally{
    db.close()
    const closed=once(server,'close')
    server.close()
    await closed
    rmSync(dir,{recursive:true})
  }
}
function summarize(mode,version,records){
  const samples=records.flatMap(r=>r.samples)
  const active=samples.filter(x=>x.kind==='steer')
  const activeBatches=active.map(x=>x.batch)
  const first=Math.min(...activeBatches),last=Math.max(...activeBatches)
  const total=k=>records.reduce((sum,r)=>sum+r[k],0)
  function latency(rows,key='elapsed'){
    if(!rows.length)return
    const xs=rows.map(x=>x[key]).sort((a,b)=>a-b)
    return [.5,.95,.99,1].map(q=>ms(xs[Math.ceil(q*xs.length)-1]))
  }
  console.log(JSON.stringify({mode,version,n,repetitions,wallMs:ms(total('wall')),cpuMs:ms(total('cpu')),
    writes:total('writes'),active:active.length,late:samples.filter(s=>s.kind==='late').length,
    acceptedDuplicates:records.length,lateRetries:mode===control?0:records.length,
    activeMs:latency(active),pollMs:latency(samples.filter(s=>s.kind==='poll')),
    activeLagMs:latency(active,'lag'),activeOver750ms:active.filter(s=>s.elapsed>750).length,
    firstActiveBatch:first,lastActiveBatch:last,
    firstBatchMs:latency(active.filter(s=>s.batch===first)),
    lastBatchMs:latency(active.filter(s=>s.batch===last)),
    wallByPair:records.map(r=>ms(r.wall)),cpuByPair:records.map(r=>ms(r.cpu))}))
}

console.log({node:process.version,fixture:digest(data),n,percentiles:'50/95/99/max',bytes:Buffer.byteLength(data)})
for(const mode of [control,normal,crowded]){
  const rows=[[],[]]
  for(let j=0;j<repetitions;j++){
    const rotation=Math.floor(n*j/repetitions)+j%2
    for(const version of j%2?[1,0]:[0,1]){
      const result=await run(version?createFrontier:reference.createFrontier,workload(mode,rotation))
      rows[version].push(result)
    }
    assert.deepEqual(rows[0][j].oracle,rows[1][j].oracle)
  }
  summarize(mode,'before',rows[0])
  summarize(mode,'after',rows[1])
}
