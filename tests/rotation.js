// Serial forks of the same six-worker opening as tests/standing.js.
// Run node tests/policies.js --standing --rotation [--seed=77] [--yard=lean]
// [--until=1070] [--choices=auto,rotate,staffed,care,renew,mark] [--grow].
// In either Turning point --look=16 checks every 16 game seconds.
// --pantry uses elapsed seconds from the historical seven-worker campaign
// [--choices=staffed,care,crop,ahead] [--until=331].
// --trip=watch follows Worker 01 in Oak Hollow. --trip=once reorders her walk.
// --trip=retry regroups after a clash. --trip=send leaves the escorts to work.
// --response=pantry|reserve|oak|supply|late continues --pantry --trip=send.
// Add --divert=first|repeat to --response=supply for Oak's second warning.
// --prepare assigns the unladen General to the nursery before leaving.
// --raid replays Three plums before the raid for 120 seconds.
// [--choices=auto,rotate,watch,late,forecast].
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {raidResponse} from './raid-response.js'
import {raidFor} from '../src/raids.js'
import {heatPlan,sugarCarriers} from '../src/economy.js'
import {groupOrder} from '../src/groups.js'
import {lineageOrder} from '../src/lineage.js'
import {createGame,step,command} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {advance,order,site,visit} from '../src/campaign.js'
import {dist} from '../src/terrain.js'
import {learnedCircuit,planRoute} from '../src/trail.js'

const ours=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const food=(s,kind)=>s.foods.filter(f=>f.kind===kind&&f.seen&&f.amount)
  .sort((u,v)=>dist(s.home,u)-dist(s.home,v))
const options=['auto','rotate','staffed','care','renew','mark','ahead']
const flag=(name,fallback)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)??fallback

function second(s,w,r){
  for(let i=0;i<30&&!s.over;i++){
    const active=w?site(w).sim:s
    step(active)
    recordHistory(active)
    if(w){
      advance(w,1/30)
      r.minimum=Math.min(s.sugar,r.minimum)
    }
  }
}

// Only known food, alarms, the colony's own brood and loads. Keep an
// active choice until conditions change. Below three sugar accept risk.
function next(s,team,policy){
  if(policy==='auto'||policy==='care'||policy==='crop')return
  if(policy==='renew'||policy==='mark')return s.focus<0?food(s,'sugar')[0]?.id:undefined
  const incoming=team.filter(a=>a.load==='protein').length
  const mouths=s.larvae+(policy==='ahead'?s.brood.filter(b=>b.stage==='egg').length:0)
  const kind=s.sugar>=3&&mouths>s.protein+incoming?'protein':'sugar'
  const active=s.foods[s.focus],safe=f=>!(f.alarm>s.time)
  if(active?.kind===kind&&active.amount&&(safe(active)||s.sugar<3))return
  const sites=food(s,kind),alternative=sites.find(safe)
  if(alternative)return alternative.id
  // In heat, waiting for the pantry to hit two can lose the challenge.
  // Check the displayed estimate and actual returning sugar loads first.
  if(policy==='forecast'&&s.history.holding&&kind==='sugar'&&
    heatPlan(s,team.length).loads>sugarCarriers(s).length){
    return active?.kind===kind&&active.amount?active.id:sites[0]?.id??-1
  }
  return s.sugar<3?sites[0]?.id??-1:-1
}

// Following a worker costs the time of her actual attempt. The player can
// return after a deposit, a changed destination, a retreat or a loss.
function followPlum(w,mode,r){
  assert.ok(visit(w,'home'))
  const yard=site(w).sim,a=yard.ants.find(b=>b.id===yard.player)
  const f=yard.foods[a.source],before=a.career.delivered
  assert.equal(f?.id,8)
  const length=()=>Math.round(a.path.reduce((n,p,i)=>n+dist(i?a.path[i-1]:a,p),0))
  const trip={mode,worker:a.number,source:f.id+1,left:length(),
    auto:learnedCircuit(yard,f)?.seconds,direct:planRoute(yard,f).seconds}
  r.trip=trip
  if(mode==='once'){
    command(yard,{type:'food',id:f.id})
    assert.equal(a.auto,false)
    trip.once=length()
    r.actions.push([0,'one plum at Oak Hollow',a.number])
  }
  return t=>{
    if(a.load==='sugar')trip.pickup??=t
    const delivered=a.career.delivered>before
    if((mode==='retry'||mode==='send')&&a.task==='flee'&&!trip.retry){
      const response=groupOrder(yard,'retry')
      if(!yard.group?.retry){trip.blocked=response}
      else{
        trip.retry=t
        trip.guardSeconds=0
        r.actions.push([t,'retry',...yard.group.members.map(m=>yard.ants.find(b=>b.id===m.id).number)])
        if(mode==='send'){
          assert.ok(visit(w,'house'))
          trip.back=t
        }
      }
    }
    if(yard.group?.retry){
      if(yard.group.retry.sent)trip.departure??=t
      trip.guardSeconds+=yard.group.members.length
      return false
    }
    if(!trip.retry&&yard.ants.includes(a)&&a.task!=='flee'&&!delivered&&(a.load||a.source===f.id))return false
    Object.assign(trip,{finish:t,delivered,task:a.task,sugar:yard.sugar})
    if(w.active==='home'){
      assert.ok(visit(w,'house'))
      trip.back=t
    }
    return true
  }
}

function branch(s,policy,controller,until,grow,w){
  const origin=s.tick/30,start=w?0:origin,place=w?.active
  const look=w?+flag('look',1):1
  const trip=flag('trip','')
  const prepare=process.argv.includes('--prepare')
  assert.ok(Number.isInteger(look)&&look>=1)
  assert.ok(!trip||place==='house'&&['watch','once','retry','send'].includes(trip))
  assert.ok(!prepare||place==='house')
  const decide=w?null:controller(s,'auto')
  const r={seed:s.seed,mode:s.mode,start,policy,actions:[],hungry:0,nurse:0,empty:0,adultSeconds:0,
    births:[],meals:[],losses:[]}
  if(w)Object.assign(r,{minimum:s.sugar,look})
  if(w&&policy==='crop'){
    lineageOrder(s,'wood-crop')
    assert.ok(s.crop)
    r.actions.push([0,'full crops'])
  }else if(w&&s.focus>=0&&(policy==='auto'||policy==='care')){
    command(s,{type:'assign',id:-1})
    assert.equal(s.focus,-1)
    r.actions.push([0,'release'])
  }
  const mode=flag('response',''),divert=flag('divert','')
  assert.ok(!mode||trip==='send')
  assert.ok(!divert||mode)
  const response=mode?raidResponse(w,r,mode,divert):null
  let nurse,watching
  for(let t=start;t<until&&!s.over;t++){
    decide?.(t)
    if(watching?.(t))watching=null
    const review=(!w||w.active===place)&&(t-start)%look===0
    if(review)response?.review(t)
    const team=ours(s)
    const gate=policy==='watch'||policy==='late'&&s.foods[s.focus]?.alarm>s.time
    if(review&&gate&&r.gate==null&&raidFor(w)){
      groupOrder(s,'gate',raidFor(w))
      assert.equal(s.group?.mode,'gate')
      r.actions.push([t,'gate',...s.group.members.map(m=>team.find(a=>a.id===m.id).number)])
      r.gate=0
    }
    if(grow&&s.rooms<4&&!s.buildTo){
      order({active:'home',nodes:[{id:'home',sim:s}]},'plan')
      r.actions.push([t,'plan',s.buildTo])
    }
    if(review&&['staffed','care','crop','ahead'].includes(policy)){
      // Time spent walking back, waiting and serving is charged normally.
      if(nurse&&!team.includes(nurse))nurse=null
      // Use the same whole seconds to hatch that Brood shows.
      const now=prepare&&t===0
      if(!nurse&&(now||s.larvae||s.brood.some(b=>b.stage==='egg'&&Math.ceil((1-b.progress)*55)<=28))){
        nurse=team.filter(a=>a.role==='general'&&!a.load&&(now||['scout','forage','idle'].includes(a.task)))
          .sort((a,b)=>dist(s.home,a)-dist(s.home,b))[0]
        if(nurse){
          command(s,{type:'role',id:nurse.id,role:'nurse'})
          assert.equal(nurse.role,'nurse')
          r.actions.push([t,'nurse',nurse.number])
        }
      }else if(nurse&&!s.larvae&&!s.brood.some(b=>b.stage==='egg')){
        command(s,{type:'role',id:nurse.id,role:'general'})
        assert.equal(nurse.role,'general')
        r.actions.push([t,'general',nurse.number])
        nurse=null
      }
    }
    const id=review?next(s,team,policy):undefined
    if(policy==='forecast'&&s.foods[id]?.alarm>s.time){
      r.risk??=[t,id+1,heatPlan(s,team.length).loads,sugarCarriers(s).length]
    }
    if(id!=null&&id!==s.focus){
      response?.focus(t,s.foods[id])
      command(s,{type:'assign',id})
      assert.equal(s.focus,id)
      r.actions.push([t,id<0?'release':'focus',id+1])
    }
    if(review&&policy==='mark'){
      const f=s.foods[s.focus]
      if(f?.alarm>s.time&&!f.planned){
        const direct=planRoute(s,f),learned=learnedCircuit(s,f)
        if(learned&&direct.path.length&&!direct.risk&&learned.seconds-direct.seconds>=Math.max(8,direct.seconds/4)){
          command(s,{type:'trail',id:f.id,points:[]})
          assert.ok(f.planned)
          r.actions.push([t,'direct',f.id+1,learned.seconds,direct.seconds])
        }
      }
    }
    r.hungry+=s.larvae
    if(!s.sugar)r.empty++
    if(r.gate!=null)r.gate+=s.group?.members.length??0
    r.nurse+=team.filter(a=>a.role==='nurse').length
    r.adultSeconds+=team.length
    const before=s.stats.fed,issued=s.issued,lost=s.stats.lost
    if(t===0&&trip)watching=followPlum(w,trip,r)
    second(s,w,r)
    if(place==='home'&&t===35)r.sugar36=s.sugar
    if(place==='home'&&r.minimum<3)r.short??=t+1
    if(place==='house'&&s.protein)r.firstProtein??=t+1
    if(place==='house'&&t===89)r.pantry90=[s.sugar,s.protein]
    if(place==='house'&&t===149)r.pantry150=[s.sugar,s.protein]
    if(s.stats.fed>before)r.meals.push(t+1)
    if(s.issued>issued)r.births.push([t+1,ours(s).length])
    if(s.stats.lost>lost)r.losses.push([t+1,...team.filter(a=>!s.ants.includes(a)).map(a=>a.number)])
  }
  if(place==='home'){
    r.raid=w.log.filter(e=>e.id==='home'&&e.time>w.time-(s.tick/30-origin)).map(e=>e.text)
  }
  response?.finish()
  if(r.trip)r.trip.endSugar=site(w,'home').sim.sugar
  return {...r,end:start+(s.tick/30-origin),adults:ours(s).length,rooms:s.rooms,sugar:s.sugar,protein:s.protein,
    delivered:s.stats.delivered,heat:s.history.won,contacts:s.crop?.contacts}
}

export function rotation(controller){
  const raid=process.argv.includes('--raid')
  if(raid||process.argv.includes('--pantry')){
    const source=raid?'heat':'crop'
    const raw=gunzipSync(readFileSync(new URL('../src/turns/'+source+'.json.gz',import.meta.url))).toString()
    for(const p of flag('choices',raid?'auto,rotate,watch,late,forecast':'staffed,care,crop,ahead').split(',')){
      assert.ok(options.includes(p)||(raid?['watch','late','forecast'].includes(p):p==='crop'))
      // Turning points uses the archived data directly and attaches its
      // active sim before advancing all the neighboring nests and traffic.
      const {s,realm:w}=JSON.parse(raw)
      site(w).sim=s
      initHistory(s)
      console.log(JSON.stringify(branch(s,p,controller,+flag('until',raid?120:331),false,w)))
    }
    return
  }
  const seed=+flag('seed',77),mode=flag('yard','lean'),until=+flag('until',1070)
  const choices=flag('choices','auto,rotate,staffed').split(',')
  assert.ok(['oak','lean','crossing'].includes(mode)&&choices.every(p=>options.includes(p)))
  const s=createGame(seed,mode),decide=controller(s,'auto')
  initHistory(s)
  while(!s.over&&s.tick<30*until&&(ours(s).length<6||!food(s,'sugar').length)){
    decide(s.tick/30)
    second(s)
  }
  assert.ok(!s.over&&s.tick<30*until,'No decision before the selected end time')
  for(const p of choices)console.log(JSON.stringify(branch(structuredClone(s),p,controller,until,process.argv.includes('--grow'))))
}
