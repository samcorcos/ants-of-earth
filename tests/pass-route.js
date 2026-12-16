// node tests/pass-route.js — A real first meal and second worker, followed
// by a choice of who staffs the peach while the first chamber is dug.
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {chooseTrip,firstTripHTML} from '../src/first-trip.js'
import {dump,load} from '../src/save.js'

function tick(w){
  const s=site(w).sim
  step(s,1/30)
  advance(w,1/30)
  recordHistory(s)
}
function open(seed){
  const s=createGame(seed),w=campaign(s),a=s.ants[0]
  function scent(id){
    const f=s.foods[id]
    command(s,f.seen?{type:'repeat',id}:{type:'move',scentId:id,x:f.x,y:f.y,repeat:true})
  }
  scent(1)
  let queued=false,peach=false
  while(w.tick<165*30){
    if(!queued&&a.load){
      command(s,{type:'feed',queue:true,resume:true})
      queued=true
    }
    if(!peach&&a.career.delivered===3){
      scent(0)
      peach=true
    }
    tick(w)
  }
  assert.match(firstTripHTML(s),/Repeat Peach #1/)
  assert.equal(a.career.fed,1)
  return w
}
function branch(w,choice,work){
  let s=site(w).sim
  if(choice!=='free')chooseTrip(s,0,choice==='repeat')
  delete site(w).sim
  const d=load(dump({s,realm:w,scents:true,muted:true}))
  w=d.realm
  s=site(w).sim=d.s
  while(s.issued<2&&w.tick<190*30)tick(w)
  const a=s.ants[0],b=s.ants.find(v=>!v.rival&&v.number===2)
  assert.equal(!!b.haul,choice==='repeat')
  if(choice==='repeat'){
    assert.equal(b.haul.loads,0)
    assert.equal(b.haul.source,0)
    assert.equal(a.haul,undefined)
  }
  if(work!=='keep')command(s,{type:'dig',queue:true})
  let sent=false,loads=0
  const first=[],samples=[]
  while(w.tick<420*30&&!s.over){
    if(!sent&&a.task==='idle'&&s.rooms){
      command(s,work==='scout'?{type:'move',x:2140,y:580}:{type:'auto'})
      sent=true
    }
    tick(w)
    if(b.career.delivered!==loads){
      if(loads<2)first.push(+s.time.toFixed(1))
      loads=b.career.delivered
    }
    if(w.tick===240*30||w.tick===300*30||w.tick===420*30){
      samples.push({seed:s.seed,choice,work,t:w.tick/30,rooms:s.rooms,issued:s.issued,fed:s.stats.fed,
        sugar:s.sugar,protein:s.protein,loads:s.stats.delivered,seen:s.foods.filter(f=>f.seen).length})
    }
  }
  return {samples,first}
}
for(const seed of [42,73,1234,12,77]){
  const w=open(seed)
  for(const [choice,work] of [['free','keep'],['free','dig'],['once','dig'],['repeat','dig'],['repeat','scout']])
    console.log(JSON.stringify(branch(structuredClone(w),choice,work)))
}
