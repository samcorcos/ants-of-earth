// Shift-click Peach once and hand off the earned trail in Brood. All
// subsequent forks start at that pantry, including the late scent queue.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {campaign,site} from '../src/campaign.js'
import {lastLoadGoal} from '../src/first-reserve.js'
import {chooseTrip} from '../src/first-trip.js'
import {handoffMessage} from '../src/handoff.js'
import {command,createGame} from '../src/sim.js'
import {restore} from './peach-pass-run.js'
import {play} from './shoreline-run.js'

const at=s=>+s.time.toFixed(2)
function once(s,id){
  const f=s.foods[id]
  command(s,{type:'move',scentId:id,x:f.x,y:f.y,queue:!!s.ants[0].load,repeat:false})
}

export function teachPeach(){
  const s=createGame(42),w=campaign(s)
  once(s,0)
  assert.ok(play(w,40,()=>s.stats.delivered===1))
  chooseTrip(s,0,true)
  assert.ok(s.firstTrip?.repeat)
  return w
}

export function penultimate(before){
  const w=restore(before),s=site(w).sim,a=s.ants[0]
  command(s,{type:'repeat',id:0})
  assert.ok(play(w,180,()=>lastLoadGoal(s,a,false,true)))
  return w
}

export function outcome(before,choice){
  const w=restore(before),s=site(w).sim,a=s.ants[0],f=s.foods[0]
  const result={choice,start:at(s),births:[]}
  const intervene=choice!=='stay'
  const dig=()=>command(s,{type:'dig',queue:true})
  if(choice==='dig')dig()
  else if(intervene)once(s,1)
  if(choice==='late'){
    assert.equal(a.afterDrop?.scentId,1)
    assert.deepEqual(a.path,site(before).sim.ants[0].path)
    assert.equal(lastLoadGoal(s,a,false,true),undefined)
  }
  let issued=1
  assert.ok(play(w,310,()=>{
    if(a.load==='protein'&&!result.protein){
      result.protein=at(s)
      if(intervene)command(s,{type:'feed',queue:true})
    }
    if(s.stats.fed&&!result.fed){
      result.fed=at(s)
      if(intervene){
        if(!s.rooms)dig()
        else command(s,{type:'auto'})
      }
    }
    if(s.rooms&&!result.dug){
      result.dug=at(s)
      if(choice==='dig')once(s,1)
      else command(s,{type:'auto'})
    }
    const b=s.ants.find(x=>!x.rival&&x.number===2)
    if(s.issued>issued){
      if(!result.born)result.born=handoffMessage(s,b,{})
      result.births.push(at(s))
      issued=s.issued
    }
    if(!f.amount&&!result.empty){
      result.empty=at(s)
      result.holders=s.ants.filter(x=>!x.rival&&x.load&&x.source===0).map(x=>x.number)
      if(b)result.last=handoffMessage(s,b,{})
    }
    if(b?.career.firstTrip&&!result.first){
      result.first=at(s)
      result.source=b.career.firstTrip.source
      result.receipt=handoffMessage(s,b,{})
    }
    return s.tick>=300*30
  }))
  return {...result,sugar:s.sugar,proteinLeft:s.protein,workers:s.issued}
}

// Let the pantry hold the first protein. A one-second change to 01's
// departure decides whether 02 gets Peach or feeds that larva instead.
export function mealRace(){
  const s=createGame(8),w=campaign(s)
  once(s,1)
  assert.ok(play(w,35,()=>s.protein===1))
  command(s,{type:'dig'})
  assert.ok(play(w,20,()=>s.rooms===1))
  once(s,0)
  assert.ok(play(w,40,()=>s.stats.delivered===2))
  chooseTrip(s,0,true)
  assert.ok(s.firstTrip?.repeat)
  return w
}

export function finishRace(before,pause){
  const w=restore(before),s=site(w).sim
  play(w,pause)
  command(s,{type:'repeat',id:0})
  const departure=at(s)
  assert.ok(play(w,160,()=>s.issued===2))
  const b=s.ants.find(a=>!a.rival&&a.number===2)
  assert.ok(play(w,20,()=>!s.foods[0].amount))
  const empty=at(s)
  assert.ok(play(w,45,()=>b.career.fed||b.career.delivered))
  return {departure,empty,when:at(s),fed:b.career.fed,delivered:b.career.delivered,message:handoffMessage(s,b,{})}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const opening=teachPeach(),late=penultimate(opening)
  for(const branch of ['now','dig','late','stay'])
    console.log(JSON.stringify(outcome(branch==='now'||branch==='dig'?opening:late,branch)))
  const moth=mealRace()
  for(const pause of [0,1])console.log(JSON.stringify(finishRace(moth,pause)))
}
