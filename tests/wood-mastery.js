// node tests/wood-mastery.js [stem|traveling]
// Same heat, different training. Retry a failed ending in place, then compare
// the other ending on a serialized copy of the earned pre-trial state.
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {train,run} from './wood-path-run.js'
import {blocked,launch,order,ours,site,visit,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {ecologyOrder} from '../src/ecology.js'
import {endingOrder} from '../src/endings.js'

const elapsed=w=>Math.round(w.time-w.path.started)
const pending=(w,kind,to)=>w.trips.some(t=>t.kind===kind&&t.to===to)
const free=a=>!a.rival&&!a.load&&!a.errand&&a.role==='general'

function care(w,{id,sim:s}){
  const count=workers(s)
  const here=()=>assert.ok(visit(w,id))
  if(count>=2&&s.reserve!==32){here();order(w,'reserve',id)}
  if(!s.rooms&&!s.buildTo){here();order(w,'plan',id)}
  if(count>=4&&!s.ants.some(a=>!a.rival&&a.role==='guard')){
    const a=s.ants.find(a=>!a.rival&&a.id!==s.player&&!a.load&&a.role==='general')
    if(a){here();command(s,{type:'role',role:'guard',id:a.id})}
  }
  if(id==='garden'&&count>=6&&!s.lineage.eras&&s.sugar>=6&&s.protein){
    here()
    lineageOrder(s,'canopy')
    console.log(elapsed(w),id,lineageOrder(s,'era'))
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
  const s=site(w).sim
  lineageOrder(s,'wood-roam')
  command(s,{type:'assign',id:-1})
  for(let i=0;i<3200;i++){
    if(i%5===0){
      for(const n of ours(w))care(w,n)
      expand(w,'home','house',0)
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
    if(w.qualified&&site(w,'desert').owner==='us'&&workers(site(w,'desert').sim)>=3)return
  }
  assert.fail('No prepared Mojave outpost')
}

function post(w,id,count){
  visit(w,id)
  const s=site(w).sim
  const ready=()=>s.ants.filter(a=>a.auto&&!a.rival&&a.role==='guard'&&!a.errand&&!a.load).length>=count
  for(let i=0;i<90;i++){
    for(const a of s.ants){
      if(ready())return
      if(free(a))command(s,{type:'role',role:'guard',id:a.id})
    }
    if(ready())return
    run(w,1)
  }
  assert.fail('Waiting for guards at '+id)
}

function trial(w,id,count,win){
  if(id==='guard')post(w,'desert',count)
  else for(const nest of ['home','house','garden']){
    post(w,nest,1)
    lineageOrder(site(w).sim,'shelter')
  }
  const result=endingOrder(w,id)
  const f=w.finale
  assert.equal(f?.status,'running',result)
  if(id==='guard')endingOrder(w,'watch-'+count)
  else if(count){
    assert.ok(f.climates)
    // Shipping sugar out makes room for real return trips.
    for(const [from,a,b] of [['home','house','garden'],['house','garden','creek'],['garden','house','creek']]){
      visit(w,from)
      order(w,'supply',a)
      order(w,'supply',b)
    }
  }
  for(let i=0;i<121&&f.status==='running';i++)run(w,1)
  console.log(elapsed(w),w.path.id,id,f.attempt,f.status,f.reason||f.record)
  assert.equal(f.status,win?'won':'failed')
  assert.equal(w.won,win)
}

const start=mature(42).s
for(const id of process.argv[2]?[process.argv[2]]:['stem','traveling']){
  const w=train(start,id)
  prepare(w)
  assert.ok(w.achieved.practice&&w.achieved.adapt&&w.adaptationRecord)
  console.log(elapsed(w),'qualified',w.adaptationRecord.branches.map(b=>[b.name,b.side,b.upkeep,b.family]))
  const alt=JSON.parse(JSON.stringify(w))
  if(id==='stem'){
    trial(w,'guard',0,false)
    trial(w,'guard',1,true)
    trial(alt,'escort',0,true)
  }else{
    trial(w,'escort',0,false)
    trial(w,'escort',1,true)
    trial(alt,'guard',1,false)
    trial(alt,'guard',2,true)
  }
}
