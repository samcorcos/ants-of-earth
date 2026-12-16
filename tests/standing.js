// Single-threaded paired openings, node tests/policies.js --standing [--details].
// Isolated yards, like the original Auto benchmark. No regional raids.
// One order when six adults begin competing for the last near fruit.
// Focus expires naturally when the source dries. Use --standing --renew
// separately to challenge Auto with a player who immediately picks a new
// fruit after depletion. These repeated orders are not one standing order.
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {order,workers} from '../src/campaign.js'
import {initHistory,recordHistory} from '../src/history.js'
import {dist} from '../src/terrain.js'
import {forageRace} from './forage-race.js'
import {rotation} from './rotation.js'

const renew=process.argv.includes('--renew')
const choices=renew?['auto','refocus']:['auto','focus','fixed32']
const fruit=s=>s.foods.filter(f=>f.kind==='sugar'&&f.seen&&f.amount)
const nearest=s=>fruit(s).sort((a,b)=>dist(s.home,a)-dist(s.home,b))[0]

function run(seed,mode,controller){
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
  return choices.map(policy=>{
    const s=structuredClone(start)
    // The Auto controller's opening is over. Continue the same chamber
    // decisions without repeating the first trip on this branch.
    let orders=0
    if(policy==='focus'||policy==='refocus'){
      command(s,{type:'assign',id:source.id})
      assert.equal(s.focus,source.id)
      orders++
    }
    if(policy==='fixed32'){
      // The reserve order uses just the active home. Keep these local
      // benchmarks free of Habitat, border and lineage side effects.
      order({active:'home',nodes:[{id:'home',sim:s}]},'reserve')
      assert.equal(s.reserve,32)
      orders++
    }
    const branch=controller(s,'auto')
    let empty=0,focus=0,soon=0,scouting=0,exposed=0
    for(let i=start.tick;i<30*1800&&!s.over;i++){
      if(i%30===0){
        branch(i/30)
        if(policy==='refocus'&&s.focus<0){
          const f=nearest(s)
          if(f){
            command(s,{type:'assign',id:f.id})
            assert.equal(s.focus,f.id)
            orders++
          }
        }
        if(!s.sugar)empty++
        if(s.focus!==-1)focus++
        if(i===start.tick+180*30)soon=s.sugar
        for(const a of s.ants)if(!a.rival){
          if(a.task==='scout')scouting++
          if(!a.inside)exposed++
        }
      }
      step(s)
      recordHistory(s)
    }
    return {seed,mode,policy,at:Math.round(start.time),source:source.id,focus,soon,orders,
      lived:+!s.over,heat:+s.history.won,sugar:s.sugar,lost:s.stats.lost,empty,
      protein:s.protein,fed:s.stats.fed,adults:workers(s),nearby:fruit(s).reduce((n,f)=>n+f.amount,0),
      delivered:s.stats.delivered,scouting,exposed}
  })
}

export function standing(modes,seeds,controller){
  if(process.argv.includes('--rotation'))return rotation(controller)
  if(process.argv.includes('--race'))return forageRace(controller,nearest)
  const rows=[],ratios=[]
  for(const seed of seeds)for(const mode of modes){
    const group=run(seed,mode,controller)
    rows.push(...group)
    const ratio=group[0].delivered/Math.max(...group.map(r=>r.delivered))
    ratios.push({mode,seed,ratio})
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
  for(const policy of choices){
    const losses=rows.filter(r=>r.policy===policy&&rows.some(other=>
      other.mode===r.mode&&other.seed===r.seed&&
      other.lived>=r.lived&&other.sugar>r.sugar))
    console.log(policy,'finished with less sugar than an equally viable or better alternative in',losses.length,'openings')
    if(!renew&&seeds.length>=6)assert.ok(losses.length,'No counterexample to '+policy+' in the matched openings')
  }
  if(!renew)assert.ok(worst.ratio>=.75,'Auto fell below 75% of the best single order in '+worst.mode+' '+worst.seed)
}
