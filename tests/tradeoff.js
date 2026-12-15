// node tests/tradeoff.js
// One decision at the instant the second worker emerges. All four runs share
// the same seed, exploration, brood, clock, rivals and worker positions.
import assert from 'node:assert/strict'
import { createGame, command, step } from '../src/sim.js'

const workers = s => s.ants.filter(a => !a.rival)

function opening(){
  const s=createGame(42)
  // Scout two scent cues, then return to the entrance between them.
  for(const id of [0,2]){
    const {x,y}=s.foods[id]
    command(s,{type:'move',x,y})
    for(let i=0;i<300;i++) step(s)
    command(s,{type:'move',...s.home})
    for(let i=0;i<300;i++) step(s)
  }
  while(workers(s).length<2 && s.time<190) step(s)
  assert.equal(workers(s).length,2)
  assert.equal(s.larvae,2)
  assert.ok(s.foods[0].seen && !s.foods[1].seen && s.foods[2].seen)
  return s
}

function play(start,reserve,paired){
  const s=structuredClone(start)
  // Controlled variation at the decision point, not a change to food yields.
  s.sugar=reserve
  const [leader,sister]=workers(s)
  if(paired){
    command(s,{type:'food',id:2})
    command(s,{type:'help'})
  }else{
    command(s,{type:'assign',id:0})
    const {x,y}=s.foods[1]
    command(s,{type:'move',x,y})
  }
  const rows=[]
  let empty=0, dispatched=false
  for(let tick=1; tick<=60*30; tick++){
    if(!paired && !dispatched && s.foods[1].seen){
      command(s,{type:'food',id:1})
      dispatched=true
    }
    // Both players tend hungry larvae after delivering protein. Avoid
    // duplicating an automatic nurse's reservation for the final meal.
    if(leader.task==='idle' && leader.inside && Math.min(s.larvae,s.protein)>0){
      const nursing=sister.task==='feed'||(sister.task==='tunnel'&&sister.job==='feed')
      if(!nursing||Math.min(s.larvae,s.protein)>1) command(s,{type:'feed'})
    }
    step(s)
    if(s.sugar===0)empty++
    if(tick%900===0){
      rows.push({policy:paired?'beetle pair':'peach + scout',reserve,seconds:tick/30,
        sugar:s.sugar,protein:s.protein,loads:s.stats.delivered,fed:s.stats.fed,
        lost:s.stats.lost,secondsWithoutSugar:Number((empty/30).toFixed(1)),
        newPatches:s.foods.filter(f=>f.seen&&!start.foods[f.id].seen).length})
    }
  }
  return rows
}

const start=opening()
for(const reserve of [1,5]){
  const split=play(start,reserve,false)
  const pair=play(start,reserve,true)
  console.table([split[0],pair[0],split[1],pair[1]])
  assert.ok(split[1].sugar>pair[1].sugar)
  assert.ok(pair[1].fed>split[1].fed)
  assert.equal(split[1].secondsWithoutSugar,0)
  assert.equal(pair[1].secondsWithoutSugar>0,reserve===1)
  assert.ok(split[1].newPatches>pair[1].newPatches)
}
