import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {dump} from '../src/save.js'
import {rivalNote} from '../src/rival.js'
import {dist} from '../src/terrain.js'
import {patchPlan} from '../src/patch-routes.js'
import {learnedWalk} from '../src/trail-origin.js'
import {play} from './shoreline-run.js'
import {approach} from './shaft-window-run.js'

export function opened(name,policy='trunk'){
  const w=approach(name,policy),s=site(w).sim,a=s.ants[0]
  const p=patchPlan(s,a.id),plan=name==='canal'?p.direct:p.bridge
  command(s,{type:'trail',id:0,points:plan.waypoints})
  assert.ok(play(w,80,()=>s.stats.delivered===1&&a.load&&a.x<1450))
  command(s,{type:'shaft'})
  assert.ok(play(w,90,()=>s.shaft))
  assert.ok(a.task==='idle'&&!a.auto&&a.inside)
  assert.equal(s.foods[0].amount,16)
  return w
}

// From the same opening, hold the remaining roster and priority fixed.
// The optional foot trip surfaces Worker 1 before assigning Repeat.
// Only the visible scout warning can trigger a further order.
export function collect(before,order,end=420){
  const w=structuredClone(before),s=site(w).sim,a=s.ants[0],f=s.foods[0]
  const p=patchPlan(s,a.id)
  const start=s.time,baseline=s.lineage.economy.bonus
  const east=order==='east',foot=order==='foot'
  const eta=foot?null:east?p.east.seconds:order==='rim'?p.east.bridge:p.east.direct
  const points=east?null:order==='rim'?p.bridge.waypoints:[]
  command(s,{type:'trail',id:0,points})
  if(foot){
    command(s,{type:'east'})
    assert.ok(play(w,8,()=>!a.inside))
  }
  command(s,{type:'repeat',id:0})
  command(s,{type:'assign',id:0})
  const r={order,eta,from:+start.toFixed(2),pickedByRed:[],sugar:{}}
  let empty=0,stock=f.amount
  assert.ok(play(w,end-start+2,()=>{
    const t=+s.time.toFixed(2)
    if(!a.inside)r.exit??=Math.round(a.x)
    if(!r.walk&&a.load&&a.source===0){
      r.walk=[a.crumbs[0].x,a.path.at(-1).x]
      if(east){
        const stored=JSON.stringify(f.line),shown=learnedWalk(s,f)
        assert.deepEqual(shown.slice(0,a.crumbs.length),a.crumbs)
        assert.equal(JSON.stringify(f.line),stored)
      }
    }
    if(r.first==null&&s.stats.delivered===3){
      r.first=+(s.time-start).toFixed(2)
      r.extra=s.lineage.economy.bonus-baseline
      if(eta!=null)assert.ok(Math.abs(r.first-eta)<.6)
    }
    if(s.redScout?.patch===0&&!r.warning){
      r.warning=[t,rivalNote(s)]
      if(order==='call')command(s,{type:'help'})
    }
    if(s.rival.intel?.board?.[0])r.report??=t
    if(s.rival.intel?.pairs)r.pair??=t
    if(stock>f.amount){
      stock=f.amount
      for(const b of s.ants)if(b.rival&&b.load&&b.source===0&&dist(b,f)<1)r.pickedByRed.push(t)
      if(!stock)r.depleted=t
    }
    if(s.tick%900===0)r.sugar[t]=s.sugar
    if(s.tick>=end*30)return true
    if(!s.sugar)empty++
    return false
  }))
  return {...r,empty:+(empty/30).toFixed(2),deliveries:s.stats.delivered,
    extraSugar:s.lineage.economy.bonus-baseline}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2)
  const option=(key,otherwise)=>args.includes(key)?args[args.indexOf(key)+1]:otherwise
  const name=option('--site','north'),policy=option('--policy','trunk')
  const w=opened(name,policy)
  if(args.includes('--fixture')){
    const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
    process.stdout.write(dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}))
  }else for(const order of ['east','direct','rim','foot','call'])
    console.log(name,policy,JSON.stringify(collect(w,order)))
}
