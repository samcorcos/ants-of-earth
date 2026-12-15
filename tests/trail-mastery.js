// node tests/trail-mastery.js [trunk|mesh] [--snapshot FILE]
// Earn both climate branches. Dispatch the same two late convoys with
// and without express packing. Compare passive marks to worker recruitment.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {train} from './trail-path-run.js'
import {advance,blocked,launch,order,ours,site,visit,workers} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {ecologyOrder} from '../src/ecology.js'
import {endingOrder} from '../src/endings.js'
import {recordHistory} from '../src/history.js'

function run(w,seconds){
  for(let j=0;j<30*seconds;j++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const elapsed=w=>Math.round(w.time-w.path.started)
const pending=(w,kind,to)=>w.trips.some(t=>t.kind===kind&&t.to===to)

function care(w,{id,sim:s}){
  const count=workers(s)
  const here=()=>assert.ok(visit(w,id))
  if(count>=2&&s.reserve!==32){here();order(w,'reserve',id)}
  if(!s.rooms&&!s.buildTo){here();order(w,'plan',id)}
  if(id==='house' && !w.achieved.adapt && count>=6){
    if(!s.lineage.eras && s.sugar>=12 && s.protein>=3){
      here()
      lineageOrder(s,'close')
      lineageOrder(s,'dune')
      const result=lineageOrder(s,'era')
      console.log(elapsed(w), 'Pantry Lane', result)
    }
    if(s.lineage.eras && count>=s.capacity && s.rooms<4 && !s.buildTo){
      here()
      order(w,'plan',id)
    }
  }
  const e=s.ecology
  if(!e)return
  const field=action=>{here();assert.ok(ecologyOrder(s,action))}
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
  if(source.owner!=='us'||target.owner==='us'||pending(w,'found',to))return
  if(target.owner==='red'){
    if(!pending(w,'raid',to)&&workers(source.sim)>=4&&source.sim.sugar>=5){
      visit(w,from)
      order(w,'raid',to)
    }
  }else if(!blocked({...w,active:from},target)){
    visit(w,from)
    launch(w,to,index)
  }
}

function prepare(w){
  for(const n of ours(w)){
    visit(w,n.id)
    for(const a of n.sim.ants)if(a.haul)command(n.sim,{type:'releaseHaul',id:a.id})
  }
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
        if(n.sim.sugar>=7||pending(w,'supply',n.id))continue
        const donor=ours(w).filter(a=>a.sim.sugar>=20).sort((a,b)=>b.sim.sugar-a.sim.sugar)[0]
        if(donor&&visit(w,donor.id))order(w,'supply',n.id)
      }
    }
    run(w,1)
    if(w.qualified&&ours(w).length===7)return
  }
  assert.fail('Preparation timed out')
}


function mark(w,id,work){
  visit(w,id)
  const s=site(w).sim
  const sources=s.foods.filter(f=>f.seen&&f.amount>=3&&!f.heavy&&!(f.alarm>s.time))
  const crew=s.ants.filter(a=>!a.rival&&!a.haul&&!a.load&&!a.visiting&&!a.errand&&
    a.health>=.8&&['idle','move','scout','forage'].includes(a.task))
  if(work==='teach'){
    assert.ok(sources.length>=2)
    sources.sort((a,b)=>b.amount-a.amount)
    // A, B, A. The second carrier on A must collect after the first delivery.
    sources.splice(2,sources.length,sources[0])
  }
  if(work==='express')sources.splice(1)
  for(const [i,f] of sources.entries()){
    if(work!=='mark'){
      if(!crew[i])break
      command(s,{type:'switch',id:crew[i].id})
    }
    if(!f.planned)command(s,{type:'trail',id:f.id,points:[]})
    if(work!=='mark')command(s,{type:'repeat',id:f.id})
  }
}

function attempt(w,mode,win){
  const roads=mode==='teach'||mode==='mark'
  const result=endingOrder(w,roads?'roads':'relay')
  const f=w.finale
  assert.equal(f?.status,'running',result)
  if(roads){
    if(mode==='teach')for(const id of ['garden','house'])mark(w,id,mode)
    else for(const n of ours(w))mark(w,n.id,mode)
  }else{
    const {via,endpoints}=f.relay
    if(mode==='express')mark(w,via,mode)
    // On retry the prior convoy still occupies the crossing for 5s.
    run(w,mode==='retry'?6:75)
    visit(w,via)
    assert.match(order(w,'supply',endpoints[0].id),/Six sugar/)
    const leg=w.trips.find(t=>t.kind==='supply'&&t.from===via&&t.to===endpoints[0].id)
    assert.equal(leg.duration,mode==='express'&&w.path.id==='trunk'?42:50)
    visit(w,'creek')
    assert.match(order(w,'supply',endpoints[1].id),/Six sugar/)
  }
  for(let i=0;i<121&&f.status==='running';i++)run(w,1)
  console.log(elapsed(w),w.path.id,mode,f.attempt,f.status,f.reason||f.record)
  assert.equal(f.status,win?'won':'failed')
  assert.equal(w.won,win)
}

const start=mature(42).s
for(const id of process.argv[2]?[process.argv[2]]:['trunk','mesh']){
  const w=train(start,id)
  prepare(w)
  assert.ok(w.achieved.practice&&w.achieved.adapt&&w.adaptationRecord)
  console.log(elapsed(w),'qualified',w.adaptationRecord.branches.map(b=>[b.name,b.side,b.upkeep,b.family]))
  if(process.argv[3]==='--snapshot')writeFileSync(process.argv[4],JSON.stringify(w))
  const other=JSON.parse(JSON.stringify(w))
  if(id==='trunk'){
    const fresh=structuredClone(w)
    attempt(w,'late',false)
    attempt(w,'retry',true)
    attempt(fresh,'express',true)
    attempt(other,'teach',true)
  }else{
    attempt(w,'mark',false)
    attempt(w,'teach',true)
    attempt(other,'express',false)
    attempt(other,'retry',true)
  }
}
