import assert from 'node:assert/strict'
import {advance,blocked,launch,mission,order,ours,site,visit,workers} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {lineageOrder} from '../src/lineage.js'
import {ecologyOrder} from '../src/ecology.js'

const elapsed=w=>Math.round(w.time-w.path.started)
const crew=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const economy=n=>n.sim.lineage.economy
function tick(w){
  for(let j=0;j<30;j++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function staff(w,n,count){
  const s=n.sim,team=crew(s)
  let need=count-team.filter(a=>a.auto&&a.role==='nurse').length
  for(const a of team){
    if(need<=0)break
    if(a.role==='nurse'||a.load)continue
    visit(w,n.id)
    command(s,{type:'role',role:'nurse',id:a.id})
    if(a.role==='nurse'&&a.auto)need--
  }
  return need<=0
}
function care(w,n){
  const {id,sim:s}=n,count=workers(s)
  const here=()=>assert.ok(visit(w,id))
  if(count>=2&&s.reserve!==32){here();order(w,'reserve',id)}
  if(!s.rooms&&!s.buildTo){here();order(w,'plan',id)}
  if(w.species==='fungus'&&count>=4)staff(w,n,1)
  if(id==='house'&&count>=6&&!w.achieved.adapt){
    if(!s.lineage.eras&&s.sugar>=12&&s.protein>=3){
      here()
      lineageOrder(s,'close')
      lineageOrder(s,'dune')
      console.log(elapsed(w),'Pantry Lane',lineageOrder(s,'era'))
    }
    if(s.lineage.eras&&count>=s.capacity&&s.rooms<4&&!s.buildTo){here();order(w,'plan',id)}
  }
  const e=s.ecology
  if(!e)return
  const field=action=>{here();ecologyOrder(s,action)}
  if(['garden','house','forest'].includes(id)&&!e.policy)field('policy')
  if(id==='house'&&e.exposure>=44&&!e.swept&&!e.success&&s.sugar>=2)field('hide')
  if(id==='creek'&&!e.secured&&e.age%150>=75&&e.phase!=='Flood'&&s.sugar>=2)field('levee')
  if(id==='coast'&&!e.success&&count>=2){
    if(!e.secured&&e.phase!=='High tide'&&s.sugar>=3)field('wall')
    const beach=s.foods[2]
    if(beach.seen&&beach.amount&&s.focus!==beach.id){here();command(s,{type:'assign',id:beach.id})}
  }else if(id==='coast'&&s.focus!==-1){here();command(s,{type:'assign',id:-1})}
}
function expand(w,from,to,index){
  const source=site(w,from),target=site(w,to)
  const pending=kind=>w.trips.some(t=>t.kind===kind&&t.to===to)
  if(source.owner!=='us'||target.owner==='us'||pending('found'))return
  if(target.owner==='red'){
    if(!pending('raid')&&workers(source.sim)>=4&&source.sim.sugar>=5){visit(w,from);order(w,'raid',to)}
  }else if(!blocked({...w,active:from},target)){
    visit(w,from)
    console.log(elapsed(w),launch(w,to,index))
  }
}
function prepare(w){
  for(let i=0;i<3200;i++){
    if(i%5===0){
      for(const n of ours(w))care(w,n)
      expand(w,'home','garden',1)
      expand(w,'house','creek',1)
      expand(w,'garden','creek',1)
      expand(w,'creek','desert',0)
      expand(w,'creek','forest',1)
      expand(w,'creek','coast',2)
      for(const n of ours(w)){
        if(n.sim.sugar>=7||w.trips.some(t=>t.kind==='supply'&&t.to===n.id))continue
        const donor=ours(w).find(m=>m.sim.sugar>=20)
        if(donor&&visit(w,donor.id))order(w,'supply',n.id)
      }
    }
    tick(w)
    if(w.qualified&&ours(w).length===7&&ours(w).every(n=>n.id==='home'||n.sim.ecology.success))return
  }
  console.log(ours(w).map(n=>[n.id,workers(n.sim),n.sim.sugar,n.sim.protein,n.sim.ecology?.success]),mission(w))
  assert.fail('Preparation timed out')
}
export {elapsed,crew,economy,tick,staff,prepare}
