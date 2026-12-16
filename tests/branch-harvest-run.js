// node tests/branch-harvest-run.js [existing output directory]
// An earned daughter, a named move and three forks from the same day.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {advance,campaign,launch,site,visit,order} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {mature} from '../src/mature.js'
import {harvestOrder,harvestHTML} from '../src/harvest.js'
import {available,readiness} from '../src/migration.js'
import {load,dump} from '../src/save.js'

function advanceTicks(w,count){
  for(let i=0;i<count;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function checkpoint(w,name){
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  const raw=dump({s,realm,muted:true,scents:true})
  if(name&&process.argv[2])writeFileSync(join(process.argv[2],name+'.json'),raw)
  const copy=load(raw)
  site(copy.realm).sim=copy.s
  return copy.realm
}
function compare(source,key,id,duration,send=true,dig=true){
  let w=structuredClone(source)
  const s=site(w).sim
  const distance=a=>Math.hypot(a.x-s.home.x,a.y-s.home.y)
  if(dig){
    const crew=s.ants.filter(a=>a.id!==0&&!a.rival&&!a.origin&&!a.load&&a.auto)
    const helper=crew.sort((a,b)=>distance(a)-distance(b))[0]
    command(s,{type:'switch',id:helper.id})
    command(s,{type:'dig'})
  }
  command(s,{type:'role',id:0,role:'carrier'})
  const tag=send?'share':'home'
  const offer=harvestHTML(w,site(w)).match(new RegExp('data-act="harvest:('+tag+'-\\d+-\\d+-'+id+')"'))
  assert.ok(offer,key+' needs a free pair and fruit '+(id+1))
  if(send&&dig)checkpoint(w,key)
  const result=harvestOrder(w,offer[1])
  assert.ok(s.harvestPair,result)
  let loaded=false
  for(let i=0;i<duration;i++){
    advanceTicks(w,30)
    if(!loaded&&site(w).sim.pledge?.packed===2){
      w=checkpoint(w)
      loaded=true
    }
  }
  const oak=site(w).sim,r=oak.harvestPair
  console.log(key,send?'send':'keep',dig?'dig':'no dig',JSON.stringify({
    source:id+1,host:r.host.number,guest:r.guest.number,loads:[r.host.loads,r.guest.loads],
    seeds:[r.host.seeds,r.guest.seeds],arrival:r.delivered??r.stopped,
    oak:oak.sugar,rose:site(w,'garden').sim.sugar
  }))
  return r
}

const w=campaign(mature(42).s,'seed')
const oak=site(w),garden=site(w,'garden'),s=oak.sim
launch(w,'garden',0)
for(let i=0;i<40*30&&!garden.sim;i++)advanceTicks(w,1)
assert.ok(visit(w,garden.id))
advanceTicks(w,270*30-garden.sim.tick)
assert.ok(visit(w,oak.id))
command(s,{type:'dig'})
let sent=false
for(let i=0;i<=560;i++){
  if(!sent&&!readiness(garden,oak,1)){
    const chosen=available(garden.sim)[0]
    assert.ok(visit(w,garden.id))
    command(garden.sim,{type:'role',id:chosen.id,role:'carrier'})
    order(w,'chooseMigrant',oak.id,chosen.id)
    assert.equal(w.trips.find(t=>t.kind==='move')?.party[0].number,chosen.number)
    assert.ok(visit(w,oak.id))
    sent=true
  }
  if(i===120){
    const paid=compare(w,'plum',3,180)
    const local=compare(w,'plum',3,180,false)
    assert.equal(paid.delivered,6)
    assert.equal(local.sentAt,undefined)
  }
  if(i===240){
    const peach=compare(w,'morning',12,105)
    const full=compare(w,'morning',12,105,true,false)
    assert.ok(peach.guest.seeds>peach.host.seeds)
    assert.equal(full.guest.seeds,0)
    assert.equal(peach.stopped,'Alarm on the trail')
  }
  if(i===560){
    const plum=compare(w,'evening',13,100)
    assert.ok(plum.host.seeds>plum.guest.seeds)
  }
  advanceTicks(w,30)
}
