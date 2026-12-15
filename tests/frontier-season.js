// node tests/frontier-season.js [seed-count=50]    (use 1 for a smoke test)
// Linux single-core example: taskset -c 0 nice -n 15 node tests/frontier-season.js
// Each seed runs 20 two-hour worlds, plus a periodic 32-player stress world.
// JSONL checkpoints go to a fresh temporary directory. No live DB, HTTP,
// browser or solo saves. All competitors enter via ordinary shared orders.
import {strict as assert} from 'node:assert'
import {appendFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'

const count=Number(process.argv[2]??50)
assert.ok(Number.isSafeInteger(count) && count>0)
const results=join(mkdtempSync(join(tmpdir(),'ants-frontier-season-')),'worlds.jsonl')
console.log('Progress file',results)
const start=performance.now()
const pairs={fruit:[6,7],orchard:[4,13],overseas:[20,53],distant:[33,186]}
const policies=['guard','root','outpost','pact','push']
const end=7200
const rows=[]

// Detect passive transfers from landless partners. Compare against an
// otherwise identical qualified player with no territory or routes.
function idleIncome() {
  const w=createRegion(42)
  const players=Array.from({length:14},()=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
      apply(w,p,{type:'yard',action})
    return p
  })
  const [alone,linked,...partners]=players
  for(const other of partners) pact(w,linked,other)
  advance(w,75)
  console.log('Landless stock after 75 seconds', {alone:alone.stock,with12Pacts:linked.stock})
}
idleIncome()

function prepare(w,p,n,policy) {
  apply(w,p,{type:'found',to:n.id})
  if(policy==='guard'||policy==='push') return
  for(const step of [4,5,6]) apply(w,p,{type:'scout',to:n.id,step})
  apply(w,p,{type:'teach',to:n.id})
  if(policy!=='root') apply(w,p,{type:'outpost',enabled:true})
  if(policy==='pact' && (n.id===4 || n.id===13))
    apply(w,p,{type:'orchard',to:n.id,mode:'exchange'})
}

function enter(w,to,policy) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  prepare(w,p,w.nodes[to-1],policy)
  return {p,home:to,alive:0,capped:0,peak:1}
}

// Push is a simple counter-strategy. Take one profitable reachable site per
// minute, committing only enough waves to win against its current garrison.
function push(w,p,owned) {
  if(p.stock<5 || w.routes.some(r=>r.owner===p.id)) return
  const open=w.nodes.filter(n=>!n.owner).length>1
  let best
  for(const from of owned) if(from.guard>5) for(const id of from.links) {
    const to=w.nodes[id-1]
    if(to.owner===p.id || (!open && !to.owner)) continue
    const waves=1+Math.floor(to.guard/5)
    if(from.guard<=waves*5 || p.stock<waves*5) continue
    const score=to.yield*3-to.guard+(to.owner?2:0)-(from.region===to.region?0:3)
    if(!best || score>best.score) best={from:from.id,to:id,score,waves}
  }
  if(best) for(let i=0;i<best.waves;i++) apply(w,p,{type:'claim',from:best.from,to:best.to})
}

function pact(w,a,b) {
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
}

// One terminal loss allows one automatic retry in the original region if
// possible after 60 seconds. A return from an in-flight claim counts too.
function observe(w,s,owned,policy,threat) {
  const {p}=s
  if(w.nodes[s.home-1].owner!==p.id) s.lostHome??=w.tick
  if(!owned.length) {
    s.loss??=w.tick
    if(!s.back && w.tick>=s.loss+60 && p.stock>=8) {
      const region=w.nodes[s.home-1].region
      const free=w.nodes.filter(n=>!n.owner)
      const n=free.find(n=>n.region===region)??free[0]
      s.relocated=n.region!==region
      prepare(w,p,n,policy)
      s.back=w.tick
    } else if(s.back) s.secondLoss??=w.tick
    return
  }
  if(s.loss) s.back??=w.tick
  s.alive++
  // Expose near-saturation separately from actually hitting the stock limit.
  s.high=(s.high??0)+Number(p.stock>=70)
  s.low=(s.low??0)+Number(p.stock<12)
  s.starved=(s.starved??0)+Number(p.stock===0)
  if(p.stock===80) {
    s.capped++
    if(!s.loss) s.cap??=w.tick
  }
  if(!s.loss) {
    if(threat) s.threat??=w.tick
    if(!s.fork && p.stock>=5) {
      const open=w.nodes.filter(n=>!n.owner).length>1
      if(owned.some(n=>n.guard>5 && n.links.filter(id=>{
        const owner=w.nodes[id-1].owner
        return owner ? owner!==p.id && !w.deals.some(d=>d.accepted &&
          ((d.from===p.id && d.to===owner)||(d.to===p.id && d.from===owner))) : open
      }).length>=2)) s.fork=w.tick
    }
  }
  s.peak=Math.max(s.peak,owned.length)
  if(policy==='push' && w.tick%60===0 && w.tick<end) push(w,p,owned)
}

// Forecast the same absence with a single serialized catch-up and with
// frequent visits from a moving camera. Neither branch makes fresh orders.
function offlineCheck(w,p) {
  const saved=JSON.stringify(w)
  const offline=JSON.parse(saved), watched=JSON.parse(saved)
  advance(offline,900)
  for(let i=0;i<60;i++) {
    advance(watched,15)
    const v=snapshot(watched,watched.players[p.id-1],i%16)
    assert.equal(v.regions.reduce((sum,r)=>sum+r.owned,0),watched.nodes.filter(n=>n.owner===p.id).length)
    assert.ok(v.nodes.every(n=>n.owner===p.id || !n.detour))
    assert.ok(v.players.every(a=>!a.home && !a.stock && !a.records))
  }
  assert.deepEqual(offline,watched)
}

function season(seed,scene,policy,check=false) {
  const w=createRegion(seed)
  const ids=pairs[scene]??w.regions.flatMap(r=>w.nodes.filter(n=>n.region===r.id&&!n.owner).slice(0,2).map(n=>n.id))
  const group=ids.map(id=>enter(w,id,policy))
  const first=group[0].p.id
  let high=0,activeRegions=0,departures=0,crossings=0,playerCrossings=0
  const seen=new WeakSet()
  for(let t=0;t<end;t+=15) {
    if(policy==='pact' && t%300===0)
      for(let i=0;i<group.length;i+=2) pact(w,group[i].p,group[i+1].p)
    advance(w,15)
    const holdings=group.map(()=>[])
    for(const n of w.nodes) if(n.owner>=first) holdings[n.owner-first].push(n)
    const danger=new Set()
    for(const r of w.routes) {
      const owner=w.nodes[r.to-1].owner
      if(owner>=first && r.owner!==owner && !r.outpost && ['raid','claim'].includes(r.type)) danger.add(owner)
    }
    for(let i=0;i<group.length;i++) observe(w,group[i],holdings[i],policy,danger.has(i+first))
    if(check && w.tick===180) offlineCheck(w,group[0].p)
    high=Math.max(high,w.routes.length)
    let regions=0
    for(const r of w.routes) {
      const a=w.nodes[r.from-1], b=w.nodes[r.to-1]
      regions|=1<<a.region
      if(seen.has(r)) continue
      seen.add(r)
      departures++
      if(a.region!==b.region) {
        crossings++
        if(r.owner>=first) playerCrossings++
      }
    }
    if(activeRegions<16) {
      let n=0
      for(;regions;regions&=regions-1) n++
      activeRegions=Math.max(activeRegions,n)
    }
  }
  const entrants=group.map(({p,...s})=>{
    assert.ok(p.stock>=0 && p.stock<=80 && p.qualified)
    return {...s,final:w.nodes.filter(n=>n.owner===p.id).length}
  })
  const data={scene,policy,seed,check,high,activeRegions,departures,crossings,playerCrossings,entrants}
  appendFileSync(results,JSON.stringify(data)+'\n')
  return data
}

function report(runs) {
  const all=runs.flatMap(r=>r.entrants)
  const sum=f=>all.reduce((n,s)=>n+Number(f(s)),0)
  const median=key=>{
    const a=all.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>a-b)
    return a[Math.floor(a.length/2)]??'-'
  }
  const eligible=sum(s=>s.back<=end-300)
  return {n:all.length,forkSec:median('fork'),pressureSec:median('threat'),
    quiet5:sum(s=>!(s.threat<=300)&&!(s.loss<=300)),capSec:median('cap'),
    high:Math.round(100*sum(s=>s.high)/sum(s=>s.alive)),
    low:Math.round(100*sum(s=>s.low)/sum(s=>s.alive)),
    starved:Math.round(100*sum(s=>s.starved)/sum(s=>s.alive)),
    fullPct:Math.round(100*sum(s=>s.capped)/sum(s=>s.alive)),
    held10:sum(s=>!(s.loss<=600)),held30:sum(s=>!(s.loss<=1800)),held120:sum(s=>!s.loss),
    home120:sum(s=>!s.lostHome),retry:sum(s=>!!s.back),
    kept5:sum(s=>s.back<=end-300 && !(s.secondLoss<=s.back+300))+'/'+eligible,
    final:sum(s=>s.final>0)}
}

for(let i=0;i<count;i++) {
  const seed=(42+Math.imul(i,2654435761))>>>0
  for(const scene of Object.keys(pairs)) for(const policy of policies)
    rows.push(season(seed,scene,policy,i===0))
  if(i%10===0) rows.push(season(seed,'crowd','pact',true))
  if(i%5===0 || i+1===count) console.log(i+1,'of',count,'seeds',rows.length,'worlds',Math.round((performance.now()-start)/1000),'seconds')
}
const paired=rows.filter(r=>r.scene!=='crowd')
console.table(policies.map(policy=>({policy,...report(paired.filter(r=>r.policy===policy))})))
console.table(Object.keys(pairs).map(scene=>({scene,...report(paired.filter(r=>r.scene===scene))})))
const crowds=rows.filter(r=>r.scene==='crowd')
console.table(crowds.map(r=>({seed:r.seed,peak:r.high,regions:r.activeRegions,departures:r.departures,
  crossings:r.crossings,participantCrossings:r.playerCrossings,...report([r])})))
console.log('Seconds are medians of observed events, sampled every 15 s. held excludes recovery. kept5 counts retries still alive five minutes later.')
console.log(rows.filter(r=>r.check).length,'offline comparisons passed. Peak process MiB',Math.round(process.resourceUsage().maxRSS/1024))
