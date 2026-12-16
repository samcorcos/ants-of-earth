// Earn Willow from the Fair Oaks Park opener with ordinary worker orders.
// Optional directory receives playable saves at the decision points.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parkWay,parkSeed} from '../src/park.js'
import {campaign,workers,site,advance,launch,visit,order,ours,blocked} from '../src/campaign.js'
import {createGame,step,command} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {recordHistory,initHistory} from '../src/history.js'
import {sunriseBerry,sunriseOptions} from '../src/sunrise.js'

function opening(){
  const s=createGame(parkSeed,'park')
  initHistory(s)
  const tasks=new Map([
    [0,{type:'trail',id:0,points:parkWay}],[1,{type:'food',id:0}],
    [30,{type:'move',x:740,y:920}],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],[300,{type:'dig'}],[360,{type:'auto'}]
  ])
  let scout
  for(let sec=0;sec<1800&&!s.history.won&&!s.over;sec++){
    if(tasks.has(sec))command(s,tasks.get(sec))
    if(sec===540){
      scout=s.ants.find(a=>!a.rival&&a.id!==s.player).id
      command(s,{type:'role',id:scout,role:'scout'})
    }
    if(sec===940)command(s,{type:'role',id:scout,role:'general'})
    if(sec>=960&&sec%30===0){
      if(s.sugar>=45&&s.focus!==-1)command(s,{type:'assign',id:-1})
      if(s.sugar<45&&s.focus===-1){
        const f=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount).sort((a,b)=>b.amount-a.amount)[0]
        if(f)command(s,{type:'assign',id:f.id})
      }
    }
    for(let i=0;i<30;i++){step(s);recordHistory(s)}
  }
  assert.ok(s.history.won)
  for(let i=0;i<600;i++){step(s);recordHistory(s)}
  return campaign(s)
}
function tick(w){
  const s=site(w).sim
  step(s);recordHistory(s);advance(w,1/30)
}
function expand(w){
  for(const {id,sim:s} of ours(w)){
    if(workers(s)>=2&&s.reserve!==32){visit(w,id);order(w,'reserve',id)}
    if(!s.rooms&&!s.buildTo){visit(w,id);order(w,'plan',id)}
    if(['garden','house'].includes(id)&&!s.ecology.policy){visit(w,id);ecologyOrder(s,'policy')}
  }
  const pending=(kind,to)=>w.trips.some(t=>t.kind===kind&&t.to===to)
  for(const [from,to,pick] of [['home','house',0],['home','garden',1],['house','creek',1],['garden','creek',1]]){
    const a=site(w,from),n=site(w,to)
    if(a.owner!=='us'||n.owner==='us'||pending('found',to))continue
    if(n.owner==='red'){
      if(!pending('raid',to)&&workers(a.sim)>=4&&a.sim.sugar>=5){visit(w,from);order(w,'raid',to)}
    }else if(!blocked({...w,active:from},n)){visit(w,from);launch(w,to,pick)}
  }
  for(const n of ours(w)){
    if(n.sim.sugar>=7||pending('supply',n.id))continue
    const donor=ours(w).filter(a=>a.sim.sugar>=20).sort((a,b)=>b.sim.sugar-a.sim.sugar)[0]
    if(donor&&visit(w,donor.id))order(w,'supply',n.id)
  }
}
const w=opening()
for(let i=0;i<1380&&!site(w,'creek').sim;i++){
  if(i%5===0)expand(w)
  for(let j=0;j<30;j++)tick(w)
}
console.log('Colony sites',ours(w).map(n=>[n.name,n.born]))
assert.ok(site(w,'creek').sim?.sunrise)
assert.ok(visit(w,'creek'))
function save(w,key){
  if(!process.argv[2])return
  const s=site(w).sim
  delete site(w).sim
  writeFileSync(join(process.argv[2],key+'.json'),JSON.stringify({s,realm:w,muted:true}))
  site(w).sim=s
}
save(w,'arrival')
for(const age of [2,68,127]){
  const world=structuredClone(w),s=site(world).sim,a=s.ants[0]
  command(s,{type:'switch',id:a.id})
  command(s,{type:'exit'})
  while(s.ecology.age<age&&s.time<160)tick(world)
  assert.equal(sunriseOptions(s).fruit,undefined)
  save(world,'scout-'+age)
  command(s,{type:'move',...sunriseBerry})
  while(!s.foods[12].seen&&s.time<age+45)tick(world)
  assert.ok(s.foods[12].seen)
  save(world,'pick-'+age)
  for(const kind of ['direct','shelter']){
    const trial=structuredClone(world),n=site(trial),s=n.sim
    const plan=sunriseOptions(s)[kind]
    command(s,{type:'trail',id:12,points:plan.waypoints})
    command(s,{type:'food',id:12})
    while(!n.memories?.length&&s.time<age+120)tick(trial)
    const run=n.memories?.[0]
    assert.equal(run?.fate,age===68&&kind==='direct'?'Sunrise flood · load lost':'Delivered')
    assert.equal(run.worker,a.number)
    assert.equal(run.rise!=null,true)
    console.log(age,kind,run.fate,'at',s.time.toFixed(1),'s')
    save(trial,kind+'-'+age)
  }
}
