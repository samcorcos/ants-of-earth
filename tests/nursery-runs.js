// Run node tests/nursery-runs.js to replay the same colony's decisions.
import assert from 'node:assert/strict'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {load,dump} from '../src/save.js'
import {chooseTrip} from '../src/first-trip.js'
import {nurseryRuns,swapRuns} from '../src/nursery-runs.js'
import {tickWorld} from './first-scout-run.js'

export function reachRoom(seed=42,turnAt=0){
  const s=createGame(seed),realm=campaign(s,'trail'),a=s.ants[0]
  function until(fn){
    while(!fn()){
      assert.ok(s.time<115,'No '+fn+' at '+s.time)
      tickWorld(s,realm)
    }
  }
  function click(id){
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y,scentId:id,repeat:true})
  }
  until(()=>s.tick===150)
  click(0)
  until(()=>s.stats.delivered===1)
  chooseTrip(s,0,true)
  if(turnAt)until(()=>!a.inside&&a.x>=turnAt)
  click(1)
  until(()=>a.load==='protein')
  command(s,{type:'feed',resume:true,queue:true})
  command(s,{type:'dig',queue:true})
  assert.ok(!nurseryRuns(s,a))
  until(()=>nurseryRuns(s,a))
  delete site(realm).sim
  return dump({s,realm})
}

export function branch(raw,choice,seconds=360){
  const {s,realm}=load(raw),a=s.ants[0],row={choice,at:+s.time.toFixed(1)}
  site(realm).sim=s
  const switchNow=()=>swapRuns(s,a,nurseryRuns(s,a)[2])
  if(choice!=='keep')switchNow()
  if(choice==='undo')switchNow()
  const initial=structuredClone({room:a.haul,lesson:s.firstTrip})
  for(;s.tick<seconds*30;){
    tickWorld(s,realm)
    const b=s.ants.find(v=>!v.rival&&v.number===2)
    const now=+s.time.toFixed(1)
    if(s.stats.fed)row.meal??=now
    if(s.rooms)row.dug??=now
    if(!s.foods[1].amount)row.moth??=now
    if(s.stats.fed>=2)row.next??=now
    if(s.issued>=3)row.third??=now
    if(s.tick===180*30)row.atBirth=[s.sugar,s.protein,s.foods[0].amount,s.foods[1].amount]
    if(b?.career.firstTrip){
      row.pupil??=[b.career.firstTrip.patch,now]
      if(choice==='release'&&!row.stop){
        command(s,{type:'releaseHaul',id:a.id})
        row.stop=now
      }
    }
    if(s.tick===300*30)row.five=[s.sugar,s.protein,s.stats.fed,s.stats.delivered]
  }
  row.six=[s.sugar,s.protein,s.stats.fed,s.stats.delivered]
  row.jobs=s.ants.filter(v=>!v.rival).map(v=>[v.number,v.career.delivered,v.career.fed])
  return {s,realm,initial,row}
}

if(import.meta.main){
  for(const seed of [42,8,73]){
    const raw=reachRoom(seed)
    for(const choice of ['keep','swap','undo','release']){
      console.log(JSON.stringify({seed,...branch(raw,choice).row}))
    }
  }
}
