// An emergency grower uses the idle movement task while she works. Keep
// that crop visible and productive until a genuine sugar shortage.
import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {createLineage,lineageOrder,traits} from '../src/lineage.js'
import {gardenDuty,bedWorkers} from '../src/garden-labor.js'
import {caretakerStep,caretakerHTML,delegateHTML} from '../src/caretaker.js'
import {colonyHTML,inspectorHTML} from '../src/roles.js'
import {reservePause} from '../src/reasons.js'
import {cultureHTML} from '../src/culture.js'

const log=(w,text)=>w.log.push(text)
const label=(a,b)=>a+b
function nest(mode,paired=false){
  const s=createGame(42)
  Object.assign(s,{sugar:16,protein:6,habitat:'house',lineage:createLineage('fungus')})
  const e=s.lineage.economy
  Object.assign(e,{tips:0,garden:3})
  const a=s.ants[0]
  command(s,{type:'auto'})
  if(paired){
    e.culture='wet'
    worker(s)
  }
  const n={id:'house',name:'Pantry Lane',sim:s,owner:mode==='kin'?'kin':'us'}
  if(mode==='first')n.firstRoom=true
  if(mode==='standing')n.delegated='standing'
  const w={active:mode==='kin'?'home':'house',time:0,nodes:[n],unlocked:true,log:[]}
  const manage=()=>caretakerStep(w,n,log)
  const run=(seconds,care=false)=>{
    for(let tick=1;tick<=30*seconds;tick++){
      step(s)
      traits(s,1/30)
      w.time+=1/30
      if(care&&tick%30===0)manage()
    }
  }
  run(10)
  assert.equal(a.task,'idle')
  assert.ok(gardenDuty(s,a))
  assert.equal(bedWorkers(s),paired?2:1)
  return {w,n,s,a,e,manage,run}
}

for(const mode of ['first','standing','kin']){
  test(mode+' care digs with the free sibling beside a working General and never announces an impossible meal',()=>{
    const {w,n,s,a,e,manage,run}=nest(mode)
    const b=worker(s)
    const crew=colonyHTML(s,label,label)
    assert.match(crew,/Worker 01.*Tending emergency crop/)
    assert.match(crew,/Worker 02.*Idle/)
    assert.equal(reservePause(s,a).label,'Tending emergency crop')
    assert.match(inspectorHTML(s,a,label,label),/General · Tending emergency crop/)
    assert.match(inspectorHTML(s,a,label,label),/Only assigned Nurses can tend a deep bed/)
    if(mode==='first')assert.match(delegateHTML(w,n),/an idle General digs.*emergency crop stay/)
    if(mode==='standing')assert.match(delegateHTML(w,n),/another free General first/)
    const before=structuredClone(a)
    manage()
    assert.deepEqual(a,before)
    assert.equal(b.job,'dig')
    assert.equal(b.auto,true)
    assert.equal(e.tips,0)
    assert.equal(s.stats.fed,0)
    const report=mode==='first'?w.log.at(-1):caretakerHTML(w,n)
    assert.match(report,/Worker 02 started/)
    assert.doesNotMatch(report,/called to feed/)
    const progress=e.progress
    run(10,true)
    assert.ok(e.progress>progress)
  })
}

test('a first chamber waits for a truly idle sibling, including after a scout has left',()=>{
  const {s,manage}=nest('first')
  const b=worker(s)
  b.task='scout'
  b.target={x:1400,y:1300}
  const before=structuredClone(s.ants)
  manage()
  assert.deepEqual(s.ants,before)
  command(s,{type:'role',id:b.id,role:'general'})
  manage()
  assert.equal(b.job,'dig')
})

test('a mismatched emergency crop uses both Generals and provides real food before care resumes',()=>{
  const {w,n,s,e,manage,run}=nest('kin',true)
  s.protein=0
  manage()
  assert.equal(bedWorkers(s),2)
  assert.match(caretakerHTML(w,n),/tending an emergency crop/)
  run(55,true)
  assert.equal(e.harvest,1)
  assert.equal(s.stats.fed,0)
  run(20,true)
  const crew=s.ants.filter(a=>!a.rival)
  assert.equal(s.stats.fed,1)
  assert.equal(e.tips,1)
  assert.equal(crew[0].career.fed,1)
  assert.equal(crew[1].job,'dig')
  assert.equal(bedWorkers(s),1)
  assert.match(inspectorHTML(s,crew[0],label,label),/Growth is stopped. Assign a Nurse/)
  assert.ok(crew.every(a=>a.role==='general'))
})

test('care sends the spare worker for urgent sugar before pulling a General off her crop',()=>{
  for(const spare of [true,false]){
    const {s,w,n,a,manage}=nest('standing')
    const b=spare?worker(s):a
    s.sugar=1
    s.foods[0].seen=true
    manage()
    assert.equal(b.source,0)
    assert.equal(gardenDuty(s,a),spare)
    assert.match(caretakerHTML(w,n),spare?/Worker 02 diverted/:/Worker 01 diverted/)
  }
})

test('the Nurse status follows a starter through growth, harvest, a moisture stall and deep-bed work',()=>{
  const s=createGame(42)
  Object.assign(s,{sugar:16,habitat:'desert',lineage:createLineage('fungus')})
  const e=s.lineage.economy,a=s.ants[0]
  const nurse=ant=>command(s,{type:'role',id:ant.id,role:'nurse'})
  const run=seconds=>{for(let i=0;i<30*seconds;i++){step(s);traits(s,1/30)}}
  nurse(a)
  run(10)
  Object.assign(e,{garden:1,progress:.75,culture:'dry'})
  assert.equal(reservePause(s,a).label,'Garden · 75% grown')
  for(let i=0;i<340;i++)traits(s,1/30)
  assert.equal(e.harvest,1)
  assert.equal(reservePause(s,a).label,'Garden needs leaves')
  assert.match(inspectorHTML(s,a,label,label),/Bring fruit for the next fungal crop/)
  s.protein=0
  e.garden=6
  assert.match(lineageOrder(s,'bed-line-wet'),/replanted/)
  run(4)
  assert.equal(e.progress,0)
  assert.equal(reservePause(s,a).label,'Tending moisture')
  assert.match(inspectorHTML(s,a,label,label),/Assign a second Nurse/)
  for(const text of [cultureHTML(s),inspectorHTML(s,a,label,label)]){
    assert.match(text,/when a sister emerges/)
    assert.match(text,/forage as a General/)
    assert.match(text,/Dig a chamber, then move a Nurse/)
    assert.doesNotMatch(text,/a second Nurse in Workers/)
  }
  s.incoming=1
  assert.match(cultureHTML(s),/already on the way/)
  s.incoming=0
  const b=worker(s)
  assert.match(cultureHTML(s),/Assign a second Nurse in Workers/)
  nurse(b)
  run(10)
  assert.ok(e.progress>0)
  assert.equal(reservePause(s,a).label,'Garden · '+Math.floor(100*e.progress)+'% grown')
  assert.match(lineageOrder(s,'bed-start'),/Deep bed planted/)
  run(4)
  assert.ok(e.deep.progress>0&&e.deep.mold>0)
  assert.equal(reservePause(s,a).label,'Deep bed · '+Math.floor(100*e.deep.progress)+'% grown')
  assert.match(inspectorHTML(s,a,label,label),/% mold/)
  command(s,{type:'role',id:b.id,role:'general'})
  assert.equal(reservePause(s,a).label,'Tending moisture')
  for(const change of [{task:'feed'},{inside:false},{auto:false},{haul:{source:1}},{visiting:true}]){
    assert.equal(reservePause(s,{...a,...change}),undefined)
  }
})
