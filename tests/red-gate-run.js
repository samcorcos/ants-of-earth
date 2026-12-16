// node tests/red-gate-run.js --sighting /tmp/escort.json
// node tests/red-gate-run.js --settlement /tmp/creek.json
// node tests/red-gate-run.js --recovery /tmp/river/scent-recovery.json
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import {createGame,command,step,worker} from '../src/sim.js'
import {campaign,visit,site,advance,order} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {initHistory,recordHistory} from '../src/history.js'
import {queenEscort,moveHint} from '../src/exodus.js'
import {dump,load} from '../src/save.js'
import {groupOrder} from '../src/groups.js'
import {writeFileSync,readFileSync} from 'node:fs'
import {reviewLoss} from '../src/tracememory.js'

// Stage a five-worker settlement with ordinary Red founders. Simulate
// the river, the food reports, escort recruitment and contact.
function patrol(){
  const seed=9
  const w=campaign(createGame(42))
  const s=createGame(seed)
  Object.assign(site(w,'creek'),{sim:s,owner:'us'})
  Object.assign(w,{active:'creek',unlocked:true,showEverything:true})
  initHistory(s)
  s.lineage=createLineage('trail',seed)
  prepareHabitat(s,'creek')
  Object.assign(s,{sugar:25,protein:5,rooms:2,capacity:10,reserve:32})
  for(let i=0;i<4;i++)worker(s)
  run(w,522)
  command(s,{type:'move',x:2586,y:102})
  run(w,558)
  assert.match(moveHint(s)[0],/Flood · Red queen/)
  assert.equal(s.rival.exodus.ids.length,2)
  return pack(w)
}

function run(w,t,stop){
  const s=site(w,'creek').sim
  while(s.tick<t*30&&!s.over){
    const active=site(w).sim
    step(active)
    recordHistory(active)
    advance(w,1/30)
    if(stop?.())break
  }
}

function pack(w){
  const realm=structuredClone(w),s=site(realm).sim
  delete site(realm).sim
  return dump({realm,s,muted:true,scents:true})
}
function unpack(data){
  const {s,realm}=load(data)
  site(realm).sim=s
  return realm
}

function report(s){
  const r=s.rival
  return {at:Math.round(s.time),sugar:s.sugar,loads:s.stats.delivered,
    redSugar:r.sugar,redLoads:r.stats.delivered,
    east:s.foods[13].amount,west:s.foods[17].amount,
    moving:r.exodus?.food,settled:r.moved?.food,
    turned:r.deferred&&Math.round(r.deferred.at*10)/10}
}

function attempt(w,id){
  const s=site(w).sim,a=s.ants.find(b=>b.id===s.player)
  const before=a.career.delivered,escaped=a.career.escapes,f=s.foods[id]
  if(!f.seen||!f.amount||a.load)return 'unavailable'
  command(s,{type:'food',id})
  run(w,s.time+65,()=>a.career.delivered>before||a.career.escapes>escaped)
  const result=a.career.delivered>before?'stored':a.career.escapes>escaped?'scattered':'no delivery'
  return result+' at '+s.time.toFixed(1)
}

function compare(data){
  const rows=[]
  for(const count of [0,2,4]){
    const w=unpack(data),s=site(w).sim
    if(count){
      const escort=queenEscort(s)
      groupOrder(s,'size-'+count)
      groupOrder(s,'intercept-'+escort.id)
      assert.equal(s.group.members.length,count)
    }
    for(const t of [605,695,900]){
      run(w,t)
      const result={count,...report(s)}
      // Harvest in a separate save so it cannot affect the next flood.
      if(t===605)result.eastTrip=attempt(unpack(pack(w)),13)
      if(t===900)result.westTrip=attempt(unpack(pack(w)),17)
      rows.push(result)
    }
  }
  console.table(rows)
  const outcome=(count,t)=>rows.find(row=>row.count===count&&row.at===t)
  assert.match(outcome(4,605).eastTrip,/stored/)
  assert.equal(outcome(0,605).eastTrip,'unavailable')
  assert.equal(outcome(2,605).settled,13)
  assert.equal(outcome(4,900).settled,17)
  assert.match(outcome(4,900).westTrip,/scattered/)
  assert.match(outcome(0,900).westTrip,/stored/)
}

function followSettlement(file){
  const w=unpack(readFileSync(file,'utf8'))
  assert.ok(visit(w,'creek'))
  order(w,'plan','creek')
  const rows=[]
  for(const t of [100,250,400,525,550,575,610,670,700,730,765,825,850,900]){
    run(w,t)
    rows.push(report(site(w).sim))
  }
  console.table(rows)
}

// Worker 1 missed the peach on the outward journey. Worker 2 reached
// it, then lost her load. Either worker can still save the pantry.
function rescue(file){
  const data=readFileSync(file,'utf8'),rows=[],hashes={auto:[],away:[]}
  for(const mode of ['manual','auto','away']){
    for(const release of [false,true])for(const balance of [false,true]){
      const w=unpack(data),n=site(w),s=n.sim
      const r=n.memories.at(-1)
      assert.equal(r.fate,'Tie with Red · load lost')
      assert.equal(r.worker,2)
      const id=reviewLoss(n,r).id
      assert.equal(id,s.focus)
      if(release)command(s,{type:'trail',id,points:null})
      if(balance)command(s,{type:'assign',id:-1})
      if(mode!=='manual')command(s,{type:'auto'})
      if(mode==='away')assert.ok(visit(w,'home'))
      let first,empty=0
      run(w,s.time+150,()=>{
        if(!s.sugar)empty++
        else first??=+s.time.toFixed(1)
      })
      if(mode!=='manual')hashes[mode].push(createHash('sha256').update(JSON.stringify(n)).digest('hex'))
      rows.push({mode,release,balance,first,empty:Math.round(empty/30),
        stored:s.stats.delivered,sugar:s.sugar,lost:s.stats.lost})
    }
  }
  console.table(rows)
  const strip=mode=>rows.filter(r=>r.mode===mode).map(({mode,...row})=>row)
  assert.deepEqual(strip('auto'),strip('away'))
  assert.deepEqual(hashes.auto,hashes.away)
  const [keep,balanced,free,both]=strip('manual')
  assert.equal(keep.lost,1)
  assert.equal(balanced.lost,0)
  assert.equal(free.lost,0)
  assert.ok(balanced.first<free.first)
  assert.equal(balanced.first,both.first)
}

const {values}=parseArgs({options:{sighting:{type:'string'},settlement:{type:'string'},recovery:{type:'string'}}})
if(values.recovery)rescue(values.recovery)
else if(values.settlement)followSettlement(values.settlement)
else{
  const data=patrol()
  if(values.sighting)writeFileSync(values.sighting,data)
  else compare(data)
}
