// node tests/review-creek.js [--save /tmp/creek.json] [--flood]
// node tests/review-creek.js --breakfast /tmp/kitchen.json
// node tests/review-creek.js --incident /tmp/incident.json
// node tests/review-creek.js --raid /tmp/raid.json
// node tests/review-creek.js --relief
// Compare how many workers to move after Willow Creek is settled. Every
// variant starts at the same moment from earned seed 42 and uses orders.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {mature} from './mature.js'
import {command,step} from '../src/sim.js'
import {advance,blocked,campaign,launch,order,ours,site,visit,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {ecologyOrder} from '../src/ecology.js'
import {readiness} from '../src/migration.js'
import {groupOrder} from '../src/groups.js'
import {pledgeOrder} from '../src/pledge.js'

const {values} = parseArgs({options:{
  save:{type:'string'},breakfast:{type:'string'},flood:{type:'boolean'},incident:{type:'string'},raid:{type:'string'},relief:{type:'boolean'}
}})

function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function until(w,predicate,limit){
  for(let i=0;i<limit&&!predicate();i++)run(w,1)
  assert.ok(predicate(),String(predicate))
}
function enter(w,id){
  assert.ok(visit(w,id))
  return site(w).sim
}
function settle(w,from,id,choice){
  enter(w,from)
  assert.equal(blocked(w,site(w,id)),'')
  launch(w,id,choice)
  until(w,()=>site(w,id).owner==='us',100)
}
function dig(w,id){
  const s=enter(w,id)
  command(s,{type:'dig'})
  until(w,()=>s.rooms===1,80)
  command(s,{type:'auto'})
}
// Spend three workers on early growth and another two clearing the garden.
// Five stay at Oak. The expedition has to return before another queen can fly.
const start = campaign(mature().s)
const origin = start.tick
settle(start,'home','house',0)
if(values.raid){
  // Let Red settle the garden, fund its own workforce and pick targets.
  // Keep a comparable save at dispatch, before any intervention.
  const threat=()=>start.trips.find(t=>t.kind==='theft'&&t.to==='house'&&!t.local)
  until(start,threat,1500)
  const trip=threat(),enemy=site(start,trip.from)
  assert.equal(enemy.redNest.rival.outgoing,3)
  assert.equal(trip.redTeam.length,3)
  assert.ok(trip.redTeam.every(a=>!enemy.redNest.ants.some(b=>b.id===a.id)))
  console.log('Red sent three workers from',enemy.name,'at',(start.tick-origin)/30,
    'seconds. Workers remaining',enemy.redNest.ants.length,'and sugar',enemy.stores)
  save(start,values.raid)
  process.exit(0)
}
dig(start,'house')
order(start,'reserve','house')
// The first room can fill while Red claims the garden. Give Pantry Lane
// time to dig a second one before inviting three sisters from Oak Hollow.
order(start,'plan','house')
enter(start,'home')
if(values.breakfast){
  const s=site(start,'house').sim
  // Return during the third breakfast to see whether the edge is busy.
  until(start,()=>s.ecology.age>=300&&s.ecology.kitchen.next,500)
  save(start,values.breakfast)
  process.exit(0)
}
until(start,()=>site(start,'garden').owner==='red',600)
assert.equal(readiness(site(start),site(start,'house'),3),'')
order(start,'move3','house')
order(start,'raid','garden')
assert.ok(start.trips.some(t=>t.kind==='raid'))
until(start,()=>!blocked(start,site(start,'garden')),120)
settle(start,'home','garden',1)
enter(start,'garden')
order(start,'plan','garden')
order(start,'reserve','garden')
enter(start,'house')
until(start,()=>!blocked(start,site(start,'creek')),500)
console.log('Three nests ready to expand at', (start.tick-origin)/30, 'seconds')
settle(start,'house','creek',1)
const arrived = start.tick
console.log('Settled creek', (arrived-origin)/30,'seconds after jumping to expansion')

function save(w,file){
  const s = site(w).sim
  const nodes = w.nodes.map(n => n.sim===s ? {...n,sim:undefined} : n)
  writeFileSync(file,JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
}
if(values.save)save(start,values.save)

// A single sister arriving during a flood used to erase the only shortcut
// to defend her old home. Reproduce through ordinary settlement and travel.
function incident(){
  const w=structuredClone(start)
  const creek=enter(w,'creek')
  command(creek,{type:'home'})
  until(w,()=>creek.ants.find(a=>a.id===creek.player).inside,30)
  dig(w,'creek')
  enter(w,'house')
  run(w,35)
  until(w,()=>!readiness(site(w),site(w,'creek'),1),10)
  order(w,'move1','creek')
  enter(w,'creek')
  order(w,'reserve','creek')
  assert.ok(ecologyOrder(creek,'levee'))
  run(w,5)
  assert.equal(creek.incoming,1)
  return w
}

// Respond to raids with a field party. Compare aid 20 seconds ahead of
// the first flood against orders during the flood. The two invitations
// always wait until age 132 to avoid changing supply and labor together.
// In the committed branch Pantry Lane also funds guards and two other nests.
function relief(base,plan,committed=false,orderAt=132){
  const w=structuredClone(base)
  const creek=site(w,'creek'), house=site(w,'house'), desert=site(w,'desert')
  let empty=0,invites=0,stock,departure,handled
  while(creek.sim.time<850 && desert.owner!=='us'){
    run(w,1)
    const t=Math.round(creek.sim.time)
    const raid=w.trips.find(a=>a.kind==='theft'&&a.progress>.75)
    if(raid&&raid!==handled){
      handled=raid
      const s=enter(w,raid.to)
      groupOrder(s,'size-4')
      groupOrder(s,'gate')
      enter(w,'creek')
    }
    if(t===orderAt){
      const s=enter(w,'house')
      if(committed){
        if(s.reserve===32)order(w,'reserve','house')
        for(let i=0;i<3;i++)order(w,'defend','house')
        order(w,'supply','home')
        order(w,'supply','garden')
      }
      stock=s.sugar
      if(plan==='pledge'){
        const jam=s.foods.find(f=>f.name==='Jam'&&f.seen&&f.amount)
        assert.ok(jam)
        pledgeOrder(w,'creek',jam.id)
      }else if(plan==='aid'||plan==='supply')order(w,plan,'creek')
      enter(w,'creek')
    }
    if(t>=132&&plan!=='solo'&&invites<2&&!readiness(house,creek,1)){
      enter(w,'house')
      order(w,'move1','creek')
      invites++
      enter(w,'creek')
    }
    if(!creek.sim.sugar)empty++
    if(!departure&&!blocked(w,desert)){
      launch(w,'desert',0)
      departure=t
    }
  }
  assert.equal(desert.owner,'us')
  return {orderAt,committed,stock,plan,invites,packed:house.sim.pledge?.sent||0,empty,departure,
    settled:Math.round(creek.sim.time),pantrySugar:house.sim.sugar,pantryWorkers:workers(house.sim)}
}

// maxGap measures seconds with no commands. A human could use that time
// elsewhere. This script deliberately leaves all other colonies on Auto.
function compare(digging,count,split=false){
  const w = structuredClone(start)
  const creek = enter(w,'creek')
  const pantry = site(w,'house')
  const age = () => (w.tick-arrived)/30
  let sent=0,last=0,maxGap=0,first,storeLow=Infinity
  const note = () => {
    maxGap=Math.max(maxGap,age()-last)
    last=age()
  }
  if(digging==='auto')order(w,'plan','creek')
  else {
    dig(w,'creek')
    note()
  }
  while(age()<850){
    if(sent<count){
      const donor = split && sent>=3 ? site(w,'garden') : pantry
      const size=count-sent>=3?3:1
      if(!readiness(donor,site(w,'creek'),size)){
        enter(w,donor.id)
        order(w,'move'+size,'creek')
        first??=age()
        sent+=size
        note()
      }
    }
    if(workers(creek)>=2 && creek.reserve!==32){
      enter(w,'creek')
      order(w,'reserve','creek')
      note()
    }
    if(!creek.ecology.secured && creek.ecology.age%150>=75 && creek.ecology.phase!=='Flood' && creek.sugar>=2){
      enter(w,'creek')
      assert.ok(ecologyOrder(creek,'levee'))
      note()
    }
    storeLow=Math.min(storeLow,pantry.sim.sugar)
    if(!blocked({...w,active:'creek'},site(w,'desert'))){
      note()
      const launchAge=age(),leftAtPantry=workers(pantry.sim),leftAtGarden=workers(site(w,'garden').sim)
      settle(w,'creek','desert',0)
      return {digging,requested:split?'3+1':count,sent,first:first??'-',launchAge,maxGap,leftAtPantry,leftAtGarden,storeLow,
        floodLoss:creek.ecology.loss,nests:ours(w).length}
    }
    run(w,1)
  }
  throw Error('No departure for '+count+' migrants')
}
// In the flood comparison, send four workers from one nest and change
// only the relief decision. The colony must still discover the cricket.
// The flood counter measures lost stores, distinct from hunger time.
function fourMigrants(){
  const w = structuredClone(start)
  const creek = enter(w,'creek')
  command(creek,{type:'home'})
  until(w,()=>creek.ants.find(a=>a.id===creek.player).inside,30)
  dig(w,'creek')
  enter(w,'house')
  for(const size of [3,1]){
    until(w,()=>!readiness(site(w),site(w,'creek'),size),40)
    order(w,'move'+size,'creek')
  }
  assert.equal(creek.incoming,4)
  return w
}

function cross(base,plan){
  const w=structuredClone(base)
  const donor=site(w,'house').sim
  if(plan==='early convoy')order(w,'supply','creek')
  const creek=enter(w,'creek')
  order(w,'reserve','creek')
  if(plan!=='porter')assert.ok(ecologyOrder(creek,'levee'))
  let hunger=0,protectedAt,firstFlood,donorMin=donor.sugar,launchAt
  const cricket=creek.foods[11]
  while(creek.ecology.age<360){
    const t=creek.ecology.age
    if(t===100){
      firstFlood=creek.sugar
      if(plan==='late convoy' && !creek.sugar){
        enter(w,'house')
        order(w,'supply','creek')
        enter(w,'creek')
      }
    }
    if(plan==='log route' && cricket.seen && cricket.amount && !cricket.planned){
      command(creek,{type:'trail',id:cricket.id,points:[{x:910,y:1230},{x:910,y:1590}]})
      command(creek,{type:'assign',id:cricket.id})
    }
    if(t>=135 && creek.focus!==-1)command(creek,{type:'assign',id:-1})
    if(!creek.sugar)hunger++
    if(creek.ecology.success)protectedAt??=t
    donorMin=Math.min(donorMin,donor.sugar)
    if(!blocked(w,site(w,'desert'))){
      launchAt=t
      settle(w,'creek','desert',0)
      break
    }
    run(w,1)
  }
  return {plan,firstFlood,donorMin,protectedAt,hunger,launchAt,logLoads:creek.ecology.harvest}
}

if(values.incident){
  save(incident(),values.incident)
}else if(values.relief){
  const base=incident()
  console.log('Pantry stock at decision, cargo sent by pledge, seconds empty at Creek, flight timing and final donor resources')
  console.table([
    ...['solo','invite','supply','aid','pledge'].map(plan=>relief(base,plan)),
    ...['aid','pledge'].map(plan=>relief(base,plan,true)),
    ...[false,true].flatMap(used=>['aid','pledge'].map(plan=>relief(base,plan,used,80)))
  ])
}else if(values.flood){
  const base=fourMigrants()
  console.log('First flood and minimum donor sugar, seconds, bonus deliveries')
  console.table(['levee','early convoy','late convoy','porter','log route'].map(plan=>cross(base,plan)))
}else{
  console.table([
    compare('auto',0),
    ...[0,1,2,3,4].map(count=>compare('manual',count)),
    compare('manual',4,true)
  ])
}
