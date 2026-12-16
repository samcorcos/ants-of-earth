// node tests/relay-watch.js [--save Wood-860.json]
// Red wood ants, seed 42. Hold the learned path fixed and compare a named
// watch on departure, at each escorted return and after a short detour.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {command} from '../src/sim.js'
import {site,order,launch} from '../src/campaign.js'
import {dist} from '../src/terrain.js'
import {satelliteOrder} from '../src/satellite.js'
import {cacheCount} from '../src/cache-news.js'
import {opening,restore,tick} from './relay-yard.js'

const raw=opening(860,'guard')
if(process.argv[2]==='--save'){
  writeFileSync(process.argv[3],raw)
  process.exit(0)
}
const marks={bend:{x:1750,y:1062},short:{x:1690,y:1072},near:{x:1786,y:1054}}
function run(when,turn='bend',supply=false){
  const w=restore(raw),s=site(w).sim,start=w.tick,garden=site(w,'garden')
  const now=()=>+((w.tick-start)/30).toFixed(2)
  const row={when,turn,supply,worker:supply?1:6,drops:[],passes:[],paid:[],escorts:[],scouts:[],thefts:[]}
  const a=s.ants.find(b=>!b.rival&&b.number===row.worker),job=a.role
  if(supply){
    for(let i=0;i<3;i++)assert.match(order(w,'defend','home'),/posted a defense/)
    assert.match(launch(w,'garden',0),/Queen/)
    assert.equal(s.sugar,3)
  }
  command(s,{type:'trail',id:17,points:[marks[turn]]})
  if(when!=='ordinary')assert.match(satelliteOrder(s,'17-at-1'),/#04 picks fruit · #03 hauls/)
  command(s,{type:'role',id:a.id,role:'guard'})
  const r=s.satellite,e=s.lineage.economy
  const porter=s.ants.find(b=>!b.rival&&b.number===3)
  let left=0,passing=false,dry=0
  for(let i=0;i<(supply?95:80)*30;i++){
    const posted=when==='immediate'||when==='short watch'||
      r?.closing&&cacheCount(r)&&(when==='first'&&row.escorts.length===1||when==='second'&&row.escorts.length===2)
    if(posted&&row.assigned==null){
      assert.match(satelliteOrder(s,'guard-'+a.id),/will watch/)
      row.assigned=now()
    }
    if(when==='short watch'&&i===18*30)assert.match(satelliteOrder(s,'release-'+a.id),/roaming/)
    if(supply){
      if(i===39*30)command(s,{type:'role',id:a.id,role:job})
      if(!row.sent&&garden.owner==='us'&&s.sugar>=7){
        assert.match(order(w,'supply','garden'),/Six sugar traveling/)
        row.sent=now()
      }
    }
    const passed=r?.passed,stolen=r?.stolen,carried=porter.career.delivered,escorts=e.escorts
    tick(w)
    if(!s.sugar)dry++
    if(row.sent&&!row.arrived&&!w.trips.some(t=>t.kind==='supply'&&t.to==='garden'))row.arrived=now()
    if(supply&&i===65*30-1)row.gardenAt65=garden.sim.sugar
    if(e.escorts>escorts)row.escorts.push(now())
    if(!r)continue
    if(!a.inside&&s.satellite?.guard===a.id&&dist(a,r.cache)<110&&!row.arrivedAtCache)row.arrivedAtCache=now()
    const total=r.loads.length+r.passed+r.stolen
    if(total>left){row.drops.push(now());left=total}
    if(r.passed>passed){row.passes.push(now());passing=true}
    if(passing&&porter.career.delivered>carried)row.paid.push(now())
    if(!porter.load)passing=false
    if(r.stolen>stolen)row.thefts.push([now(),Math.round(dist(a,r.cache))])
    const scout=s.ants.find(b=>b.rival&&b.reason==='Checking a fruit cache')
    if(scout&&!row.scouts.some(([t,n])=>n===scout.number))row.scouts.push([now(),scout.number])
  }
  Object.assign(row,{sugar:s.sugar,redSugar:s.rival.sugar,dry:+(dry/30).toFixed(2)})
  console.log(JSON.stringify(row))
  if(r)assert.equal(row.paid.length+row.thefts.length,row.drops.length)
  return row
}
const roaming=run('roam'),posted=run('immediate'),timed=run('first'),late=run('second'),brief=run('short watch')
for(const branch of [posted,timed,late,brief])assert.deepEqual(branch.drops,roaming.drops)
for(const b of [roaming,brief,late]){
  assert.equal(b.paid.length,1)
  assert.equal(b.scouts[0][1],7)
  assert.ok(b.thefts[0][0]>b.scouts[0][0])
}
assert.ok(timed.assigned<late.assigned)
for(const b of [posted,timed]){
  assert.equal(b.paid.length,2)
  assert.ok(b.sugar>roaming.sugar&&b.redSugar<roaming.redSugar)
}
assert.ok(timed.escorts.length>posted.escorts.length&&timed.sugar>posted.sugar)
const short=run('roam','short'),extra=run('immediate','short')
assert.equal(short.paid.length,2)
assert.ok(short.sugar>extra.sugar)
const passing=run('immediate','near')
assert.ok(!passing.scouts.length&&passing.thefts[0][1]<110)
const early=run('roam','bend',true),hold=run('immediate','bend',true),direct=run('ordinary','bend',true)
assert.equal(early.thefts.length,1)
assert.equal(hold.thefts.length,0)
assert.ok(early.arrived<hold.arrived&&early.gardenAt65>hold.gardenAt65)
assert.ok(early.dry>hold.dry&&direct.arrived<=early.arrived&&!direct.dry)
