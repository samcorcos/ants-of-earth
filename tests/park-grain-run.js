// A park start with the founding carrier fetching sugar for Harvester sisters.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {campaign,site} from '../src/campaign.js'
import {carryPace} from '../src/descent.js'
import {pantry,rate,stored,walk} from '../src/first-duration.js'
import {lineageOrder} from '../src/lineage.js'
import view from '../src/mechanics/park.view.js'
import {patchPlan,patchRoutes} from '../src/patch-routes.js'
import {dump,load} from '../src/save.js'
import {createGame,command} from '../src/sim.js'
import {firstTrip,play} from './shoreline-run.js'
import {sites} from './shaft-window-run.js'

const starts={
  morning:['north',232],evening:['north',585],south:['south',585],canal:['canal',570],
  lean:['canal',570,true],last:['north',585,true]
}
function pack(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
}
export function restore(save){
  const {s,realm}=load(save)
  site(realm).sim=s
  return realm
}

function ready(name){
  const [bank,departure,moth]=starts[name]
  const s=createGame(sites[bank][0],'park'),w=campaign(s,'seed'),a=s.ants[0]
  const p=patchRoutes(s.seed)
  command(s,{type:'trail',id:0,points:p.direct<p.detour?[]:p.way})
  firstTrip(w,0)
  if(moth)firstTrip(w,1)
  command(s,{type:'dig'})
  assert.ok(play(w,48,()=>s.rooms===1))
  // Leave Worker 01 idle after digging. Her sisters forage normally.
  play(w,departure-s.time)
  assert.equal(a.task,'idle')
  assert.equal(a.auto,false)
  return w
}

// Hold the worker, time, both paths and the pantry constant. Substitute
// only the public pace surface. No cloned worker earns a deposit here.
export function priceBanks(){
  const w=ready('evening'),s=site(w).sim,a=s.ants[0]
  command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'repeat',id:0})
  assert.ok(play(w,20,()=>!a.inside&&a.task==='forage'))
  const path=patchPlan(s,s.player).direct.path,back=path.slice().reverse()
  assert.equal(a.x,path[0].x)
  assert.equal(a.y,path[0].y)
  return [sites.north[0],sites.south[0],sites.canal[0],1800001611].map(seed=>{
    const patch={...s,seed}
    const travel=start=>{
      const pickup=walk(patch,path,70,start)+1
      return stored(patch,walk(patch,back,53*carryPace(a),pickup))
    }
    const first=travel(0),second=travel(first+1+pantry)
    return {seed,exit:s.time,first:s.time+first/rate,second:s.time+second/rate}
  })
}

export function start(name,folder){
  const w=ready(name),s=site(w).sim,a=s.ants[0]
  if(folder)writeFileSync(join(folder,name+'-departure.json'),pack(w))
  command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'repeat',id:0})
  assert.ok(play(w,70,()=>a.load&&a.task==='home'))
  const save=pack(w)
  if(folder)writeFileSync(join(folder,name+'.json'),save)
  return save
}

export function follow(save,rim,delay=5,call){
  const w=restore(save),s=site(w).sim,a=s.ants[0],e=s.lineage.economy,f=s.foods[0]
  const morning=s.time<300
  if(call!=null){
    play(w,call)
    command(s,{type:'help'})
    assert.ok(s.ants.some(b=>!b.rival&&b.number===2&&b.task==='assist'))
  }
  play(w,delay-(call||0))
  const p=patchPlan(s,s.player),original=structuredClone(a.path),at=s.time
  const plan=rim?p.bridge:p.direct,eta=rim?p.next.bridge:p.next.direct
  const forecast=view.forecast(s,f,plan,false,false)
  const goal=view.goal(s,a)
  assert.equal(forecast.duration(plan),eta)
  command(s,{type:'trail',id:0,points:plan.waypoints})
  assert.deepEqual(a.path,original)
  const log=[],delivered=new Map(s.ants.map(b=>[b.id,b.career?.delivered||0]))
  play(w,(morning?310:675)-at,()=>{
    for(const b of s.ants)if(!b.rival&&b.career?.delivered>(delivered.get(b.id)??0)){
      delivered.set(b.id,b.career.delivered)
      log.push({worker:b.number,at:s.time,grain:e.grain})
    }
    return false
  })
  const mine=log.filter(x=>x.worker===a.number)
  if(mine[1])assert.ok(Math.abs(mine[1].at-at-eta)<.6,'ETA for '+a.number)
  const sugar=s.sugar,reserve=e.reserve
  const batch=lineageOrder(s,'shelf-6')
  if(e.tray){
    assert.equal(e.tray.n,6)
    assert.equal(e.reserve,reserve-6)
    assert.equal(s.sugar,sugar-2)
  }
  const result={log,mine,eta,sugar,reserve,batch,goal,fed:s.stats.fed,protein:s.protein,
    hint:p.next.hint,tip:forecast.tip,detail:forecast.detail}
  if(!morning&&reserve===5&&play(w,45,()=>e.reserve>=6))result.later=s.time
  return result
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const folder=process.argv[2]
  if(folder)mkdirSync(folder,{recursive:true})
  console.table(priceBanks())
  for(const name of Object.keys(starts)){
    const save=start(name,folder)
    const s=site(restore(save)).sim,p=patchPlan(s,s.player)
    console.log(name,s.time.toFixed(2),'sugar',s.sugar,'seeds',s.lineage.economy.reserve,
      'fruit',s.foods[0].amount,'ETA',p.next.direct,p.next.bridge,p.next.hint)
    for(const call of name==='evening'?[null,0,1,3]:[null])for(const rim of [false,true]){
      const r=follow(save,rim,5,call)
      console.log(call==null?'No call':'Call +'+call,rim?p.label:'Direct',
        r.log.map(d=>d.worker+'@'+d.at.toFixed(2)).join(' '),
        'sugar',r.sugar,'seeds',r.reserve,'fed',r.fed,'protein',r.protein,r.batch,r.later?'six at '+r.later.toFixed(2):'')
    }
  }
}
