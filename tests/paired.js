// node tests/paired.js [output.json]
// Scout, lift or haul from Worker 02's first delivery in a fresh Oak campaign.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {command,step,createGame} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {openingChoice,openingOrder,pairedFind} from '../src/opening.js'

function tick(w){
  const s=site(w).sim
  step(s)
  advance(w,1/30)
  recordHistory(s)
}
function opening(seed){
  const s=createGame(seed),w=campaign(s)
  command(s,{type:'move',...s.foods[0]})
  while(s.tick<211*30){
    if(s.tick===150)command(s,{type:'food',id:0})
    tick(w)
  }
  return w
}
function compare(w,plan){
  const s=site(w).sim
  const {a,fruit}=openingChoice(s)
  openingOrder(s,(plan==='haul'?'carrier':'scout')+'-'+a.id+'-'+fruit.id,command)
  let join,meal,returned,atEight,third
  while(s.tick<720*30){
    const pair=pairedFind(s)
    if(plan==='pair'&&pair&&!join){
      join=Math.floor(s.time)
      command(s,{type:'joinScout',id:pair.food.id})
    }
    if(plan==='solo'&&!join){
      const f=s.foods.find(f=>f.seen&&!f.heavy&&f.kind==='protein'&&f.amount)
      if(f){
        join=Math.floor(s.time)
        command(s,{type:'food',id:f.id})
      }
    }
    if(s.protein&&!returned)returned=Math.floor(s.time)
    if(s.stats.fed&&!meal)meal=Math.floor(s.time)
    if(s.issued>=3&&!third)third=Math.floor(s.time)
    if(s.tick===480*30)atEight={sugar:s.sugar,protein:s.protein,fed:s.stats.fed,patches:s.foods.filter(f=>f.seen).length}
    tick(w)
  }
  if(plan==='pair')assert.equal(s.opening.lift.back.length,2)
  return {seed:s.seed,plan,join,returned,meal,...atEight,third,workers:s.ants.filter(a=>!a.rival).length}
}
const rows=[]
for(const seed of [42,17,73]){
  const w=opening(seed)
  if(process.argv[2]&&seed===42){
    const save=structuredClone(w),n=site(save),s=n.sim
    delete n.sim
    writeFileSync(process.argv[2],JSON.stringify({s,realm:save,muted:true,scents:true}))
  }
  for(const plan of ['pair','wait','solo','haul'])rows.push(compare(structuredClone(w),plan))
}
console.table(rows)
