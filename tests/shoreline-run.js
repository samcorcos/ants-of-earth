// The same visible scouting, food and planning actions across both banks.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign,site,advance,blocked,launch,workers,visit,order} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {shorePlan} from '../src/shore-plan.js'
import {lakeSeed} from '../src/natoma.js'
import {ecologyOrder} from '../src/ecology.js'
import {inviteSisters} from '../src/welcome.js'

export function play(w,t,ok=()=>false){
  const s=site(w).sim
  for(let i=0;i<t*30&&!ok();i++){
    step(s);recordHistory(s);advance(w,1/30)
  }
  return ok()
}

export function firstTrip(w,id,east,points){
  const s=site(w).sim,f=s.foods[id],before=s.stats.delivered
  if(!f.seen){
    const p=id===10?shorePlan(s).scout:f
    command(s,{type:'move',x:p.x,y:p.y})
  }
  assert.ok(play(w,90,()=>f.seen))
  if(id===10)command(s,{type:'trail',id,points:east?points??shorePlan(s).bridge.waypoints:[]})
  command(s,{type:'food',id})
  assert.ok(play(w,120,()=>s.stats.delivered>before))
}

export function prepare(east=true,profile='north'){
  const s=createGame(lakeSeed,'natoma'),w=campaign(s),n=site(w,'garden')
  if(profile!=='north'){
    firstTrip(w,0)
    firstTrip(w,1)
  }
  if(profile!=='near')firstTrip(w,10,east)
  command(s,{type:'dig'})
  play(w,48,()=>s.rooms===1)
  command(s,{type:'auto'})
  while(s.time<1300&&!s.over&&blocked(w,n)){
    if(s.time>300&&s.rooms===1&&s.sugar>=10&&!s.buildTo)order(w,'plan','home')
    play(w,1)
  }
  assert.equal(blocked(w,n),'')
  return w
}

export function dig(w){
  assert.match(launch(w,'garden',2),/flight/)
  play(w,36)
  assert.ok(visit(w,'garden'))
  const s=site(w).sim
  assert.ok(ecologyOrder(s,'policy'))
  command(s,{type:'dig'})
  play(w,40,()=>s.rooms)
  assert.equal(s.rooms,1)
}

export function aid(w){
  const s=site(w).sim,e=s.ecology,m=site(w,'home').sim
  let sent,landed,guarded,honeydew,secured,empty=0
  while(e.age<146){
    if(!sent){
      inviteSisters(w,1,'home')
      if(w.trips.some(t=>t.kind==='move')){sent=e.age;command(s,{type:'auto'})}
    }
    if(workers(s)>1)landed??=e.age
    if(e.guarded)guarded??=e.age
    if(e.dew)honeydew??=e.age
    if(e.success)secured??=e.age
    play(w,1)
    if(!m.sugar)empty++
  }
  return {sent,landed,guarded,honeydew,secured,lost:e.rose.lost,empty}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--fixture')){
    // Both routes have a free donor at the same garden age after
    // the opening meals. North first leaves all the donors busy.
    const w=prepare(true,'meals'),s=site(w).sim
    const nodes=w.nodes.map(n=>n.id==='home'?{...n,sim:undefined}:n)
    process.stdout.write(JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
  }else for(const profile of ['north','meals','near'])for(const east of [true,false]){
    if(profile==='near'&&!east)continue
    const w=prepare(east,profile),s=site(w).sim
    const flight=Math.round(w.time)
    dig(w)
    console.log({profile,flight,via:s.shoreCrossing?.via,eta:s.shoreCrossing?.seconds??40,...aid(w)})
  }
}
