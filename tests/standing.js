// Single-threaded paired openings, node tests/policies.js --standing [--details].
// Isolated yards, like the original Auto benchmark. No regional raids.
// One order when six adults begin competing for the last near fruit.
// Focus expires naturally when the source dries. Use --standing --renew
// separately to challenge Auto with a player who immediately picks a new
// fruit after depletion. These repeated orders are not one standing order.
// --all-sources tries each visible food as a single Focus, including prey.
// --reserves adds Fixed 12. Its two clicks are on the same stopped
// tick, so 32 never influences a worker in that branch.
// --reserve-late compares 45 minutes on Auto or Fixed 12 with a switch
// from Fixed 12 back to Auto at minute 30.
// Add --seed=42 --yard=oak to inspect one pair of seed and opening.
// --lift compares calling off a pair with waiting and marking a route.
// --lift-save writes this same opening as JSON for tests/focus-pair.py.
import {learnedCircuit,planRoute} from '../src/trail.js'
import {inboundLift} from '../src/lift-call.js'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {order,workers,campaign,site} from '../src/campaign.js'
import {dump} from '../src/save.js'
import {initHistory,recordHistory} from '../src/history.js'
import {dist} from '../src/terrain.js'
import {forageRace} from './forage-race.js'
import {reserveLate} from './reserve-late.js'
import {rotation} from './rotation.js'

const renew=process.argv.includes('--renew')
const lift=process.argv.includes('--lift')
const all=lift||process.argv.includes('--all-sources')
const choices=renew?['auto','refocus']:['auto','focus','fixed32']
if(process.argv.includes('--reserves')&&!renew&&!lift)choices.push('fixed12')
const fruit=s=>s.foods.filter(f=>f.kind==='sugar'&&f.seen&&f.amount)
const nearest=s=>fruit(s).sort((a,b)=>dist(s.home,a)-dist(s.home,b))[0]

function opening(seed,mode,controller){
  const start=createGame(seed,mode)
  initHistory(start)
  const decide=controller(start,'auto')
  function second(s){
    decide(Math.round(s.tick/30))
    for(let i=0;i<30&&!s.over;i++){
      step(s)
      recordHistory(s)
    }
  }
  while(start.tick<30*1800&&!start.over&&(workers(start)<6||!nearest(start)))second(start)
  const source=nearest(start)
  assert.ok(source&&workers(start)>=6&&!start.over&&start.tick<30*1620,mode+' '+seed+' never reached the decision in time')
  return {start,source}
}

function run(seed,mode,controller){
  const {start,source}=opening(seed,mode,controller)
  const plans=choices.map(policy=>({policy,source}))
  if(all)for(const f of start.foods){
    if(f.seen&&f.amount&&f!==source)plans.push({policy:'focus',source:f})
  }
  if(lift){
    const learned=learnedCircuit(start,source),direct=planRoute(start,source)
    assert.ok(learned&&direct.path.length&&source.alarm>start.time,'Expected two route estimates and an alarm')
    console.log('Known fruit #'+(source.id+1),'Auto',learned.seconds,'Direct',direct.seconds)
    for(const policy of ['afterLift','direct','focusDirect'])plans.push({policy,source})
  }
  return plans.map(({policy,source})=>{
    const s=structuredClone(start)
    // The Auto controller's opening is over. Continue the same chamber
    // decisions without repeating the first trip on this branch.
    let orders=0,when
    const rush=(f=source)=>{
      command(s,{type:'assign',id:f.id})
      assert.equal(s.focus,f.id)
      when??=s.tick/30
      orders++
    }
    if(policy==='direct'||policy==='focusDirect'){
      command(s,{type:'trail',id:source.id,points:[]})
      assert.ok(s.foods[source.id].planned)
      orders++
    }
    if(policy==='focus'||policy==='refocus'||policy==='focusDirect')rush()
    let lifted
    if(policy==='afterLift'){
      const a=s.ants.find(a=>a.id===s.player),b=inboundLift(s,a)
      assert.ok(a.task==='waiting'&&b,'Expected a real beetle approach')
      const beetle=a.source
      lifted=()=>a.source===beetle&&b.source===beetle&&a.load==='protein'&&b.load==='protein'
    }
    if(policy==='fixed32'||policy==='fixed12'){
      // The reserve order uses just the active home. Keep these local
      // benchmarks free of Habitat, border and lineage side effects.
      const w={active:'home',nodes:[{id:'home',sim:s}]}
      order(w,'reserve')
      assert.equal(s.reserve,32)
      orders++
      if(policy==='fixed12'){
        order(w,'reserve')
        assert.equal(s.reserve,12)
        orders++
      }
    }
    const branch=controller(s,'auto')
    let empty=0,focus=0,soon=0,scouting=0,exposed=0,first180
    for(let i=start.tick;i<30*1800&&!s.over;i++){
      if(i%30===0){
        branch(i/30)
        if(lifted&&!orders&&lifted())rush()
        if(policy==='refocus'&&s.focus<0){
          const f=nearest(s)
          if(f)rush(f)
        }
        if(!s.sugar)empty++
        if(s.focus!==-1)focus++
        if(i===start.tick+180*30){
          soon=s.sugar
          first180=s.stats.delivered-start.stats.delivered
        }
        for(const a of s.ants)if(!a.rival){
          if(a.task==='scout')scouting++
          if(!a.inside)exposed++
        }
      }
      step(s)
      recordHistory(s)
    }
    if(lifted)assert.equal(orders,1,'The pair did not lift in time')
    return {seed,mode,policy,at:Math.round(start.time),source:source.id,focus,soon,orders,
      lived:+!s.over,heat:+s.history.won,sugar:s.sugar,lost:s.stats.lost,empty,
      protein:s.protein,fed:s.stats.fed,adults:workers(s),nearby:fruit(s).reduce((n,f)=>n+f.amount,0),
      delivered:s.stats.delivered,scouting,exposed,
      ...(lift?{when}:{}),
      ...(all?{before:start.stats.delivered,first180:first180??s.stats.delivered-start.stats.delivered,
        kind:source.kind,name:source.name,amount:source.amount,
        distance:Math.round(dist(start.home,source)),alarmed:source.alarm>start.time}:{})}
  })
}

// Check the other outcomes alongside final sugar.
// Keep this comparison within the common policies, one row per yard.
function tradeoffs(rows){
  const better=(a,b)=>a.seed===b.seed&&a.mode===b.mode&&a.sugar>b.sugar&&
    a.lived>=b.lived&&a.heat>=b.heat&&a.protein>=b.protein&&a.adults>=b.adults&&
    a.lost<=b.lost&&a.delivered>=b.delivered&&a.empty<=b.empty&&a.fed>=b.fed&&a.soon>=b.soon
  console.log('Where another standard policy ended with more sugar')
  console.log('Equal or better survival, heat result, protein, workforce, losses, deliveries, pantry time, meals and sugar at +180')
  console.table(choices.map(policy=>{
    const beaten=rows.filter(r=>r.policy===policy&&rows.some(other=>better(other,r)))
    const first=beaten[0],other=first&&rows.find(o=>better(o,first))
    return {policy,beaten:beaten.length,example:first?first.mode+' '+first.seed:'',
      alternative:other?.policy??'',sugar:first?first.sugar+' → '+other.sugar:''}
  }))
}

export function standing(modes,seeds,controller){
  if(process.argv.includes('--lift-save')){
    // Attach an isolated yard to a fresh realm for the client. It starts
    // paused at the decision. No regional time passed in this benchmark.
    const {start:s}=opening(73,'lean',controller)
    const realm=campaign(s)
    site(realm).sim=undefined
    return process.stdout.write(dump({s,realm}))
  }
  if(process.argv.includes('--rotation'))return rotation(controller)
  if(process.argv.includes('--race'))return forageRace(controller,nearest)
  assert.ok(!(all&&renew),'Choose one order or renew Focus on depletion')
  if(lift){
    const rows=run(73,'lean',controller)
    console.table(rows.map(r=>({policy:r.policy,patch:r.orders&&r.policy!=='fixed32'?r.source+1:'',orders:r.orders,rush:r.when,
      loads180:r.first180,sugar180:r.soon,empty:r.empty,loads:r.delivered,sugar:r.sugar,
      protein:r.protein,adults:r.adults,lost:r.lost,heat:r.heat})))
    if(process.argv.includes('--details'))console.log(JSON.stringify(rows))
    return
  }
  function selected(values,key){
    const option=process.argv.find(a=>a.startsWith('--'+key+'='))
    return option?values.filter(x=>String(x)===option.split('=')[1]):values
  }
  modes=selected(modes,'yard')
  seeds=selected(seeds,'seed')
  assert.ok(modes.length&&seeds.length,'Unknown opening or seed')
  if(process.argv.includes('--reserve-late')){
    for(const seed of seeds)for(const mode of modes){
      const {start}=opening(seed,mode,controller)
      console.log(JSON.stringify(reserveLate(start,controller)))
    }
    return
  }
  const rows=[],ratios=[]
  for(const seed of seeds)for(const mode of modes){
    const group=run(seed,mode,controller)
    // Keep the standard means paired. Extra assignments enter
    // the best-order comparison without overweighting well-scouted yards.
    rows.push(...group.slice(0,choices.length))
    const best=Math.max(...group.map(r=>r.delivered))
    const ratio=group[0].delivered/best
    const before=group[0].before??0
    const early=all?Math.max(...group.map(r=>r.first180)):0
    ratios.push({mode,seed,ratio,early:early?group[0].first180/early:1,
      after:best===before?1:(group[0].delivered-before)/(best-before)})
    if(process.argv.includes('--details'))console.log(JSON.stringify(group))
  }
  const summary=[]
  for(const mode of [...modes,'all'])for(const policy of choices){
    const cases=rows.filter(r=>r.policy===policy&&(mode==='all'||mode===r.mode))
    const sum=k=>cases.reduce((a,r)=>a+r[k],0)
    const mean=k=>+(sum(k)/cases.length).toFixed(1)
    summary.push({mode,policy,n:cases.length,lived:sum('lived'),heat:sum('heat'),
      sugar:mean('sugar'),after180:mean('soon'),loads:mean('delivered'),empty:mean('empty'),
      scouting:mean('scouting'),outside:mean('exposed'),
      ...(renew?{orders:mean('orders'),protein:mean('protein'),fed:mean('fed'),adults:mean('adults'),knownFruit:mean('nearby')}:{})})
  }
  console.table(summary)
  const worst=ratios.sort((a,b)=>a.ratio-b.ratio)[0]
  console.log('Lowest Auto deliveries relative to best in the same opening',
    worst.mode,worst.seed,(worst.ratio*100).toFixed(1)+'%')
  if(all){
    tradeoffs(rows)
    const tail=ratios.sort((a,b)=>a.after-b.after)[0]
    console.log('Lowest share after subtracting the common opening',
      tail.mode,tail.seed,(tail.after*100).toFixed(1)+'%')
    const early=ratios.sort((a,b)=>a.early-b.early)[0]
    console.log('Lowest share in the first three minutes after the order',
      early.mode,early.seed,(early.early*100).toFixed(1)+'%')
  }
  for(const policy of choices){
    const losses=rows.filter(r=>r.policy===policy&&rows.some(other=>
      other.mode===r.mode&&other.seed===r.seed&&
      other.lived>=r.lived&&other.sugar>r.sugar))
    console.log(policy,'finished with less sugar than an equally viable or better alternative in',losses.length,'openings')
    if(!renew&&seeds.length>=6)assert.ok(losses.length,'No counterexample to '+policy+' in the matched openings')
  }
  if(!renew)assert.ok(worst.ratio>=.75,'Auto fell below 75% of the best single order in '+worst.mode+' '+worst.seed)
}
