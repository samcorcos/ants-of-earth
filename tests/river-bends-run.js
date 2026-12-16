// Start on the river picker. Keep the first two trips and the Rose plan
// identical across bends. Every fork is a normal Order in an earned save.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {placeStart} from '../src/place.js'
import {command} from '../src/sim.js'
import {site,order,visit} from '../src/campaign.js'
import {available,readiness} from '../src/migration.js'
import {migrationWalk} from '../src/greenways.js'
import {load} from '../src/save.js'
import {grow,launchGarden,pack} from './greenways-run.js'
import {play} from './shoreline-run.js'

export function opening(id){
  const {seed,mode}=placeStart(id)
  return grow(seed,mode)
}
const identify=(s,key)=>s.ants.find(b=>b.career?.originKey===key)
export function reload(w){
  const {s,realm}=load(pack(w))
  site(realm).sim=s
  return realm
}

// Spend real sugar and capacity. Reload during each walk and verify the
// same ant arrives, even when her local worker number changes.
export function cross(before,number,role,to='garden'){
  const w=structuredClone(before),a=site(w),n=site(w,to)
  const b=available(a.sim).find(q=>q.number===number)
  assert.ok(b,'Expected #'+number+' at '+w.time)
  const key=b.career.originKey||a.sim.seed+'/'+b.id,cost=a.sim.sugar
  command(a.sim,{type:'role',id:b.id,role})
  const walk=migrationWalk(a,n,role)
  const result=order(w,'chooseMigrant',to,b.id)
  const trip=w.trips.find(t=>t.kind==='move')
  assert.ok(trip,result)
  assert.equal(trip.party[0].role,role)
  assert.equal(trip.duration,walk?.seconds??40)
  assert.equal(a.sim.sugar,cost-1)
  assert.ok(visit(w,to))
  if(!n.sim.ants.find(q=>q.id===n.sim.player).auto)command(n.sim,{type:'auto'})
  play(w,trip.duration/2)
  const realm=reload(w),s=site(realm).sim
  const t=realm.trips.find(q=>q.kind==='move')
  assert.equal(migrationWalk(site(realm,t.from),site(realm),role,t.start)?.seconds??40,t.duration)
  assert.ok(play(realm,t.duration/2+1,()=>identify(s,key)))
  assert.ok(Math.abs(realm.time-t.start-t.duration)<.04)
  assert.equal(identify(s,key).role,role)
  return {w:realm,key,number:identify(s,key).number,eta:t.duration}
}

export function bloom(before,number,role,switchAfter=5){
  const {w,key,number:now,eta}=cross(before,number,role)
  const s=site(w).sim,e=s.ecology,d=identify(s,key)
  if(switchAfter!==null){
    play(w,switchAfter)
    command(s,{type:'role',id:d.id,role:'general'})
    assert.equal(d.role,'general')
  }
  let guard,dew,secured,tender,hauler
  play(w,120,()=>{
    if(e.guarded){
      guard??=e.age
      tender??=s.ants.find(q=>q.id===e.staff)?.number
    }
    if(d.roseDrop)hauler??=d.number
    if(e.dew)dew??=e.age
    if(e.success)secured??=e.age
    return e.age>=146
  })
  assert.equal(e.age,146)
  return {w,report:{key,number,now,role,switchAfter,eta,tender,guard,dew,hauler,
    secured,banked:!!e.rose.banked,lost:e.rose.lost,sugar:s.sugar,loads:d.career.delivered}}
}

export function reserveReturn(after,expand=true){
  const w=structuredClone(after.w),n=site(w,'home'),a=site(w)
  if(expand){
    assert.ok(visit(w,'home'))
    assert.match(order(w,'plan','home'),/queued/)
    assert.ok(visit(w,'garden'))
  }
  const ready=()=>!readiness(a,n,1)&&available(a.sim).some(b=>b.career.originKey===after.report.key)
  for(let i=0;i<540&&!ready();i++)play(w,1)
  return w
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const folder=process.argv[2]
  // Also works with pre-bend game code where these migrants all took
  // 40 seconds. No substitute prices are inserted into the simulation.
  if(folder==='--compare'){
    for(const [id,delays] of [['bend',[40,80]],['hook',[50,60]],['reach',[10,90]]]){
      const start=opening(id)
      for(const delay of delays){
        const before=launchGarden(start,delay)
        for(const role of ['scout','carrier'])for(const after of [0,5]){
          const result=bloom(before,id==='hook'?3:6,role,after)
          console.log(JSON.stringify({id,delay,...result.report}))
        }
      }
    }
  }else createSaves(folder)
}

function createSaves(folder){
  if(folder)mkdirSync(folder,{recursive:true})
  function save(w,name){
    if(folder)writeFileSync(join(folder,name+'.json'),pack(w))
  }
  const start=opening('hook'),pre=structuredClone(start)
  play(pre,50)
  assert.ok(pre.unlocked)
  save(pre,'flight')
  save(opening('reach'),'reach')
  const before=launchGarden(start,50)
  save(before,'garden')
  for(const role of ['scout','carrier']){
    const result=bloom(before,3,role)
    console.log(result.report)
    if(role==='scout'){
      const returned=reserveReturn(result)
      save(returned,'return')
      const back=cross(returned,result.report.now,'general','home')
      console.log('Return',returned.time,back.number,back.key,back.eta)
    }
  }
}
