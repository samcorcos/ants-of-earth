// node tests/relay-defense.js [OAK-820.json] or --start OAK-820.json
// One marked turn and the same two workers. Is a third sister worth the time?
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {dist} from '../src/terrain.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {satelliteOrder,relayOffer} from '../src/satellite.js'
import {opening,pack,restore,tick} from './relay-yard.js'

if(process.argv[2]==='--start'){
  writeFileSync(process.argv[3],opening(820))
  process.exit(0)
}
const raw=process.argv[2]?readFileSync(process.argv[2]):opening(820)
function defend(choice,post){
  let w=restore(raw),s=site(w).sim
  const id=17,start=w.tick,paid=s.stats.delivered
  const elapsed=()=>+((w.tick-start)/30).toFixed(2)
  command(s,{type:'trail',id,points:[{x:1786,y:1054}]})
  const {picker,porter,sites}=relayOffer(s,s.foods[id])
  assert.equal(sites[1].warning,'Red near cache')
  assert.equal(sites[0].warning,'')
  const row={choice,post,actors:[picker.number,porter.number],risk:sites[1].warning,handoffs:[],stored:[],thefts:[]}
  assert.match(satelliteOrder(s,'17-at-1'),/picks fruit/)
  if(post){
    // A click on a worker or the fruit gives a different order.
    assert.ok(s.ants.every(a=>a.inside||a.rival&&!a.visible||dist(a,post)>22))
    assert.ok(s.foods.every(f=>!f.seen||!f.amount||dist(f,post)>50))
    command(s,{type:'move',...post})
  }
  let carrying=false
  for(let i=0;i<63*30;i++){
    if(i===4*30){w=restore(pack(w));s=site(w).sim}
    if(post&&i===7*30)command(s,{type:'auto'})
    const r=s.satellite,b=s.ants.find(a=>a.id===porter.id)
    const passed=r?.passed,stolen=r?.stolen,before=b?.career.delivered
    tick(w)
    if(r&&r.stolen>stolen)row.thefts.push(elapsed())
    if(r&&r.passed>passed){row.handoffs.push(elapsed());carrying=true}
    if(r&&!s.satellite)row.end=[elapsed(),s.lastRelay.text]
    if(carrying&&b?.career.delivered>before)row.stored.push(elapsed())
    if(!b?.load)carrying=false
    assert.ok(!s.over)
  }
  const end=s.satellite||s.lastRelay
  Object.assign(row,{stolen:end.stolen,lost:end.lost||0,passes:end.passed,
    delivered:s.stats.delivered-paid,sugar:s.sugar,protein:s.protein,redSugar:s.rival.sugar,left:s.foods[id].amount})
  console.log(JSON.stringify(row))
  return row
}
const alone=defend('leave')
const far=defend('fruit side',{x:1858,y:1020})
const near=defend('approach',{x:1752,y:1088})
assert.deepEqual(near.actors,alone.actors)
assert.equal(alone.lost,1)
assert.equal(alone.stolen,1)
assert.equal(far.thefts[0],alone.thefts[0])
assert.ok(far.thefts[1]<near.thefts[0])
assert.ok(near.thefts[0]>near.stored[1])
assert.deepEqual([alone,far,near].map(branch=>branch.stored.length),[0,1,2])
assert.ok(near.sugar>far.sugar&&far.sugar>alone.sugar)
