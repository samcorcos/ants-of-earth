// node tests/caretaker-compare.js [seed ...]
// Earn the same new branch twice. After separation, both versions run the
// local worker, habitat and queen simulations. Only keeper decisions vary.
import {mature} from '../src/mature.js'
import {campaign,site,launch,order,advance,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {traits} from '../src/lineage.js'
import {tickHabitat} from '../src/ecology.js'
import {successionStep} from '../src/queens.js'
import {caretakerStep} from '../src/caretaker.js'
import {recordHistory} from '../src/history.js'
import {seasonStep} from '../src/seasons-long.js'
import {stepGroup} from '../src/groups.js'
import assert from 'node:assert/strict'

function found(start,id){
  const w=structuredClone(start)
  launch(w,id,1)
  assert.ok(w.trips.some(t=>t.kind==='found'),id)
  for(let i=0;i<60*30&&site(w,id).owner!=='us';i++){
    step(site(w).sim)
    recordHistory(site(w).sim)
    advance(w,1/30)
  }
  order(w,'split',id)
  assert.equal(site(w,id).owner,'kin')
  return w
}

function measure(start,id,enabled){
  const w=structuredClone(start)
  const n=site(w,id),s=n.sim
  // Kin has no trade or contact with neighbors for the entire comparison.
  w.nodes=[n]
  const log=()=>{}
  let empty=0,firstRoom
  for(let t=1;t<=1800*30&&!s.over;t++){
    step(s)
    stepGroup(s,1/30)
    traits(s,1/30)
    tickHabitat(s)
    recordHistory(s)
    w.time+=1/30
    if(++w.tick%30===0){
      seasonStep(w,log)
      successionStep(w,n,log)
      if(enabled)caretakerStep(w,n,log)
    }
    if(!s.sugar)empty++
    if(!firstRoom&&s.rooms)firstRoom=Math.round(t/30)
  }
  return {seed:w.seed,id,keeper:enabled,workers:workers(s),sugar:s.sugar,protein:s.protein,
    loads:s.stats.delivered,fed:s.stats.fed,rooms:s.rooms,firstRoom,empty:Math.round(empty/30),
    discoveries:s.foods.filter(f=>f.seen).length,deaths:s.stats.lost}
}
const rows=[]
for(const seed of (process.argv.length>2?process.argv.slice(2).map(Number):[42,73,1234])){
  const start=campaign(mature(seed).s)
  for(const id of ['house','garden']){
    const w=found(start,id)
    rows.push(measure(w,id,false),measure(w,id,true))
  }
}
console.table(rows)
