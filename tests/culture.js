// node tests/campaign-run.js fungus --seed 42 --qualified --save /tmp/leaves.json
// node tests/culture.js /tmp/leaves.json
// From one earned seven-nest save, compare the same workers and active nest.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {advance,site,visit} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {endingOrder} from '../src/endings.js'
import {recordHistory} from '../src/history.js'

const data=JSON.parse(readFileSync(process.argv[2])),world=data.realm
site(world).sim=data.s
const habitats=['desert','forest']
const economy=(w,id)=>site(w,id).sim.lineage.economy
const staffing=(s,count)=>{
  const team=s.ants.filter(a=>!a.rival).sort((a,b)=>Number(b.role==='nurse')-Number(a.role==='nurse'))
  for(const a of team){
    if(count-->0)command(s,{type:'role',id:a.id,role:'nurse'})
    else if(a.role==='nurse')command(s,{type:'role',id:a.id,role:'general'})
  }
}
function play(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}
function summary(w,base){
  return habitats.map(id=>{
    const s=site(w,id).sim
    return [economy(w,id).harvest-economy(base,id).harvest,s.stats.delivered-site(base,id).sim.stats.delivered,s.sugar,economy(w,id).garden].join('/')
  }).join(' ')
}
console.log(world.seed,'variety extra-nurse outcome · Mojave Sierra · crops/deliveries/sugar/leaves')
for(const line of ['dry','wet']){
  const mismatch=line==='dry'?'forest':'desert'
  for(const staff of ['none',...habitats]){
    const w=structuredClone(world)
    endingOrder(w,line==='wet'?'garden-wet':'garden')
    assert.equal(w.finale?.status,'running')
    for(const id of habitats){
      visit(w,id)
      const s=site(w,id).sim
      lineageOrder(s,'energy')
      staffing(s,staff===id?2:1)
    }
    play(w,120)
    console.log(line,staff,w.won?w.finale.elapsed+'s':'failed',summary(w,world))
    assert.equal(w.won,staff===mismatch)
    if(!w.won)continue
    // After victory, can a grower return to the trail? Keep the same active site.
    for(const policy of ['stay','release','replant']){
      const trial=structuredClone(w)
      visit(trial,mismatch)
      const s=site(trial).sim
      if(policy==='replant')assert.equal(lineageOrder(s,'bed-line-'+(line==='wet'?'dry':'wet')),'Bed replanted')
      if(policy!=='stay')staffing(s,1)
      play(trial,180)
      console.log('  next 180s',policy,summary(trial,w))
      const gain=economy(trial,mismatch).harvest-economy(w,mismatch).harvest
      if(policy==='release')assert.equal(gain,0)
      else assert.ok(gain>0)
    }
  }
}
