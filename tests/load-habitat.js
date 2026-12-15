// Node 24. node tests/load-habitat.js [--return | --shift]
// One minute sampling misses short occupations. Keep an untouched branch
// for comparison with the original AI and an optional daily return cohort.
import {apply,createRegion,advance,register,snapshot} from '../server/region.js'
import assert from 'node:assert/strict'
const arrivals=process.argv.includes('--return')
let w=createRegion(42)
function join(){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  return p
}
function found(p,to){
  apply(w,p,{type:'found',to})
  apply(w,p,{type:'outpost',enabled:true})
}
if(process.argv.includes('--shift')){
  // A larger arrival wave in a one-day-old world. Alternate whether a
  // founder starts the nurse shift at maturity. No colony may resettle.
  advance(w,86400)
  const entrants=Array.from({length:12},()=>{
    const p=join()
    const id=snapshot(w,p,'home').me.landing.id
    found(p,id)
    return {p,id,yield:w.nodes[id-1].yield,minutes:0,nurses:false}
  })
  for(let minute=0;minute<1440;minute++){
    if(minute===2)for(const [i,row] of entrants.entries()){
      const {p,id}=row
      if(i%2 && w.nodes[id-1].owner===p.id && p.stock>=12){
        apply(w,p,{type:'duty',action:'start',to:id})
        row.nurses=true
      }
    }
    advance(w,60)
    const owners=new Set(w.nodes.map(n=>n.owner))
    for(const row of entrants)if(owners.has(row.p.id))row.minutes++
  }
  console.table(entrants.map(({p,...rest})=>rest))
  console.log({eightHours:entrants.filter(e=>e.minutes>=480).length,day:entrants.filter(e=>e.minutes===1440).length})
}else observe()

function observe(){
  const first=join()
  found(first,6)
  apply(w,first,{type:'forage',action:'move',x:760,y:85,to:6})
  advance(w,14)
  apply(w,first,{type:'forage',action:'teach',to:6})
  const food=w.nodes.map(n=>n.yield)
  let switches=0,lastOwner=first.id,recovered=0
  for(let day=1;day<=7;day++){
    let occupied=0,full=0,restarted=0
    const returning=w.players.filter(p=>!p.ai)
    const alive=new Set(w.nodes.map(n=>n.owner))
    if(arrivals && day>1){
      for(const p of [...returning,join()]){
        if(alive.has(p.id))continue
        const state=snapshot(w,p,'home')
        const id=state.me.landing?.id??state.nodes.filter(n=>!n.owner).sort((a,b)=>b.yield-a.yield)[0]?.id
        assert.ok(id && p.stock>=8)
        found(p,id)
        if(p.id!==w.players.length)restarted++
      }
    }
    const players=w.players.filter(p=>!p.ai)
    let prior=w.nodes.map(n=>n.yield)
    for(let minute=1;minute<=1440;minute++){
      advance(w,((day-1)*1440+minute)*60-w.tick)
      if(w.nodes[5].owner!==lastOwner){switches++;lastOwner=w.nodes[5].owner}
      const sites=new Set()
      for(const [i,n] of w.nodes.entries()){
        if(prior[i]<n.yield)recovered++
        prior[i]=n.yield
        sites.add(n.owner)
      }
      for(const p of players)if(sites.has(p.id)){
        occupied++
        if(p.stock===80)full++
      }
    }
    const owners=new Set(w.nodes.map(n=>n.owner))
    console.log(JSON.stringify({day,players:players.length,restarted,survivors:players.filter(p=>owners.has(p.id)).length,
      latestAlive:owners.has(players.at(-1).id),occupiedMinutes:occupied,cappedWhileOccupied:full,peachChanges:switches,
      sites:w.nodes.length,impaired:food.filter((v,i)=>v>w.nodes[i].yield).length,recovered,
      aiCap:w.players.filter(p=>p.ai&&p.stock===80).length,aiLow:w.players.filter(p=>p.ai&&p.stock<=12).length}))
    w=JSON.parse(JSON.stringify(w))
  }
  assert.equal(w.tick,604800)
}
