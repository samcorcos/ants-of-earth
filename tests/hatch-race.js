// node tests/hatch-race.js [--look] [--offset=10] [--pause=3] [rest harvest rest-carrier harvest-carrier direct focus]
// Controlled late prey competition. The orchard and starting stores are
// synthetic. Placement, reports, demand, walking and pickups use the sim.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {command,createGame,worker,step} from '../src/sim.js'
import {preyFall} from '../src/windfall.js'
import {initRival} from '../src/rival.js'
import {recruitOrder} from '../src/recruit.js'
import {huntOrder,huntHTML} from '../src/prey.js'
import {dist} from '../src/terrain.js'

const {values:{look,offset,pause},positionals:choices}=parseArgs({allowPositionals:true,
  options:{look:{type:'boolean',default:false},offset:{type:'string',default:'0'},pause:{type:'string',default:'0'}}})
const start=4800,target=7
const time=s=>Math.round((s.time-start)*10)/10
function prepare(reserve){
  const s=createGame(2),a=s.ants[0],f=s.foods[target]
  Object.assign(s,{time:start,tick:start*30,larvae:0,pupae:0,brood:[],sugar:32,protein:3})
  Object.assign(s.rival,{sugar:32,protein:reserve})
  for(const b of s.ants)b.career.born=start
  for(const patch of s.foods)patch.amount=0
  s.foods[6].amount=8
  // Red starts with its usual two nearby addresses. The older board
  // remembers one possible load even before the insect pulse.
  initRival(s)
  preyFall(s)
  assert.equal(f.clutch?.host,6)
  assert.equal(f.amount,1)
  recruitOrder(s,'gate')
  command(s,{type:'role',role:'nurse',id:worker(s).id})
  command(s,{type:'move',x:look?2490:2450,y:655})
  for(let i=0;i<3000&&(!s.recruit.memory[a.id]?.[target]||look&&!s.rival.seen);i++)step(s)
  assert.equal(s.recruit.memory[a.id]?.[target].amount,1)
  command(s,{type:'retreat'})
  for(let i=0;i<3000&&!s.recruit.reports[target];i++)step(s)
  const report=s.recruit.reports[target],cue=huntHTML(s)
  assert.equal(report?.restUntil,5010)
  assert.ok(dist(a,f)>530)
  assert.match(cue,/One insect reported at #8/)
  assert.equal(s.rival.seen,look)
  assert.equal(cue.includes('entrance is closer'),look)
  console.log('Gate report',JSON.stringify({reserve,look,at:time(s),report,offset:Number(offset),pause:Number(pause)}))
  return s
}

function play(original,choice){
  const s=structuredClone(original),a=s.ants[0],f=s.foods[target]
  const b=s.ants.find(x=>!x.rival&&x.number===2)
  // Remember the potential hatch before a later visit changes the report.
  const appointment=s.recruit.reports[target].restUntil+Number(offset)
  for(let i=0;i<30*Number(pause);i++)step(s)
  if(choice.startsWith('harvest'))huntOrder(s,'harvest')
  if(choice==='direct')command(s,{type:'food',id:target})
  if(choice==='focus')command(s,{type:'assign',id:target})
  command(s,{type:'role',role:'carrier',id:b.id})
  const events=[],before=[s.protein,s.rival.protein],fed=[s.stats.fed,s.rival.stats.fed]
  const stored=[0,0],picked=[0,0]
  let assigned,first,hatched=0
  while(s.tick<(start+360)*30&&!s.over){
    if(!assigned&&choice.endsWith('-carrier')&&s.time>=appointment){
      if(choice==='rest-carrier'&&Number(offset)===0)
        assert.match(huntHTML(s),/A hatch may be due/)
      command(s,{type:'role',role:'carrier',id:a.id})
      assigned=time(s)
      events.push([assigned,'Worker 01 → Carrier'])
    }
    const old=f.amount
    // A successful deposit clears the source. Record it before the step.
    const notes=s.ants.map(x=>[x,x.load,x.career.delivered,x.source])
    step(s)
    if(assigned&&!first&&a.task==='forage'){
      first=a.source+1
      events.push([time(s),'Worker 01 checks',first])
    }
    if(f.amount>old){
      hatched+=f.amount-old
      events.push([time(s),'hatched',f.amount-old])
    }
    for(const [x,was,delivered,source] of notes){
      if(!was&&x.load&&x.source===target){
        picked[+x.rival]++
        events.push([time(s),x.rival?'Red':'Worker',x.number,'picked'])
      }
      if(was&&!x.load&&source===target&&x.career.delivered>delivered){
        stored[+x.rival]++
        events.push([time(s),x.rival?'Red':'Worker',x.number,'stored'])
      }
    }
  }
  assert.equal(f.amount+picked[0]+picked[1],1+hatched)
  for(const [i,c] of [s,s.rival].entries())
    assert.equal(c.protein-before[i]+c.stats.fed-fed[i],stored[i])
  console.log(JSON.stringify({choice,hatched,picked,stored,left:f.amount,host:s.foods[6].amount,events}))
}

assert.ok(Number.isInteger(Number(pause))&&Number(pause)>=0&&Number(pause)<=30)
assert.ok(Number.isFinite(Number(offset))&&Math.abs(Number(offset))<=90)
if(!choices.length)choices.push('rest','harvest','rest-carrier','harvest-carrier')
const early=prepare(7),late=prepare(8)
assert.deepEqual(early.recruit,late.recruit)
assert.equal(huntHTML(early),huntHTML(late))
for(const [reserve,s] of [[7,early],[8,late]]){
  console.log('Initial Red protein',reserve)
  for(const choice of choices){
    assert.ok(['rest','harvest','rest-carrier','harvest-carrier','direct','focus'].includes(choice))
    play(s,choice)
  }
}
