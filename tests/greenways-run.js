// Reach a real empty chamber with the same choices as a player. Fork before
// the queen leaves so each arm gets the same young Rose and the same pantry.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createGame,command} from '../src/sim.js'
import {campaign,site,blocked,visit,order} from '../src/campaign.js'
import {available} from '../src/migration.js'
import {dump,load} from '../src/save.js'
import {patchRoutes} from '../src/patch-routes.js'
import {migrationWalk} from '../src/greenways.js'
import {play,firstTrip,dig} from './shoreline-run.js'

export const oak=1800001479
export function grow(seed=oak,mode='park'){
  const s=createGame(seed,mode),w=campaign(s),n=site(w,'garden')
  if(mode==='park'){
    const p=patchRoutes(seed)
    command(s,{type:'trail',id:0,points:p.direct<p.detour?[]:p.way})
  }
  firstTrip(w,0)
  firstTrip(w,1)
  command(s,{type:'dig'})
  assert.ok(play(w,48,()=>s.rooms===1))
  command(s,{type:'auto'})
  while(s.time<1300&&!s.over&&blocked(w,n)){
    if(s.time>300&&s.rooms===1&&s.sugar>=10&&!s.buildTo)order(w,'plan','home')
    play(w,1)
  }
  assert.equal(blocked(w,n),'')
  return w
}

export function launchGarden(start,delay){
  const w=structuredClone(start)
  play(w,delay)
  dig(w)
  assert.ok(visit(w,'home'))
  return w
}

export function pack(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
}

export function rescue(before,role){
  const w=structuredClone(before),a=site(w),garden=site(w,'garden')
  // The first available worker changes as the colony grows. Worker 6
  // is free at each of the four departures from this earned save.
  const b=available(a.sim).find(q=>q.number===6),cost=a.sim.sugar
  assert.ok(b,'Worker 6 is busy at '+w.time)
  command(a.sim,{type:'role',id:b.id,role})
  const walk=migrationWalk(a,garden,role)
  order(w,'chooseMigrant','garden',b.id)
  const trip=w.trips.find(t=>t.kind==='move')
  assert.equal(trip.duration,walk.seconds)
  assert.equal(trip.party[0].role,role)
  assert.equal(a.sim.sugar,cost-1)
  assert.ok(visit(w,'garden'))
  command(garden.sim,{type:'auto'})
  play(w,trip.duration/2)

  // Reload mid-walk, retaining the committed route even across cloud changes.
  const {realm,s}=load(pack(w))
  site(realm).sim=s
  const source=site(realm,'home'),t=realm.trips.find(q=>q.kind==='move')
  assert.equal(migrationWalk(source,site(realm),t.party[0].role,t.start).seconds,t.duration)
  const migrant=()=>s.ants.find(q=>!q.rival&&q.origin)
  assert.ok(play(realm,trip.duration/2+1,migrant))
  const elapsed=realm.time-trip.start
  assert.ok(Math.abs(elapsed-trip.duration)<.04)
  const daughter=migrant()
  assert.equal(daughter.career.originKey,a.sim.seed+'/'+b.id)
  // Remove subsequent specialist behavior as a confound. The sister's
  // role varies only during transport. Her destination job is identical.
  command(s,{type:'role',id:daughter.id,role:'general'})
  assert.equal(daughter.role,'general')
  const e=s.ecology
  let guard,dew,secured
  play(realm,120,()=>{
    if(e.guarded)guard??=e.age
    if(e.dew)dew??=e.age
    if(e.success)secured??=e.age
    return e.age>=146
  })
  assert.equal(e.age,146)
  return {id:b.id,worker:b.number,role,eta:trip.duration,guard,dew,secured,lost:e.rose.lost,sugar:s.sugar}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const start=grow()
  if(process.argv.includes('--fixture')){
    const w=launchGarden(start,0),s=site(w).sim
    const [scout,carrier]=available(s)
    command(s,{type:'role',id:scout.id,role:'scout'})
    command(s,{type:'role',id:carrier.id,role:'carrier'})
    process.stdout.write(pack(w))
  }else for(const delay of [0,40,43,80]){
    const w=launchGarden(start,delay)
    for(const role of ['scout','carrier'])console.log(JSON.stringify({delay,...rescue(w,role)}))
  }
}
