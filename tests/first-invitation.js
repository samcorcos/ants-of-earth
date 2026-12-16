// node tests/first-invitation.js DIR [early|late|menu|both] [sun-fruit-1,shade-dig-3]
// after clutch-cost.js DIR. Compare inviting sisters around Worker 01's
// first chamber with waiting for her first batch.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order,workers,blocked,launch} from '../src/campaign.js'
import {inviteSisters,welcomeHTML} from '../src/welcome.js'
import {pantryTime} from '../src/economy.js'
import {trailPermit} from '../src/border.js'
import {clutchHint} from '../src/founding.js'
import {readiness,freeSpaces} from '../src/migration.js'
import {batchHistory} from '../src/brood.js'
import {command} from '../src/sim.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,mode='early',selector]=process.argv
const at=s=>Math.round(s.time*10)/10
const show=s=>[at(s),workers(s),s.sugar,s.protein,s.rooms,freeSpaces(s),s.stats.delivered,s.stats.lost]
const read=key=>restore(readFileSync(join(dir,key+'.json')))
const save=(w,key)=>snapshot(w,key,dir)
const tick=w=>run(w,1/30)
function visits(s,r){
  return s.ants.filter(a=>a.origin).map(a=>{
    const before=r.team.find(([number])=>number===a.career.originNumber)
    assert.ok(before&&a.origin==='Oak Hollow'&&!batchHistory(s,a))
    return {oak:before[0],rose:a.number,localLoads:a.career.delivered-before[2]}
  })
}

function invite(w,amount){
 const n=site(w),s=n.sim,h=site(w,'home'),menu=welcomeHTML(w)
 const s1=s.ants.find(a=>a.id===s.player),places=freeSpaces(s),cash=h.sim.sugar
 const reason=readiness(h,n,amount)
 const result={at:at(s),amount,reason,places,pantrySeconds:pantryTime(s,workers(s))}
 if(reason){
   const before=structuredClone(w)
   assert.equal(inviteSisters(w,amount,'home'),reason)
   assert.deepEqual(w,before)
   return result
 }
 assert.ok(menu.includes('data-act="invite:'+amount+':home"'))
 if(!s.firstClutch.batch){
   assert.match(menu,/room for 3 eggs/)
   assert.match(menu,/Room left for 1 egg/)
 }
 const firstDelivery=s.stats.delivered
 assert.match(inviteSisters(w,amount,'home'),/Migration to Rose Garden/)
 assert.equal(n.id,w.active)
 assert.equal(s1.auto,false)
 assert.equal(h.sim.sugar,cash-amount)
 assert.equal(freeSpaces(s),places-amount)
 const t=w.trips.find(t=>t.kind==='move')
 assert.equal(t.party.length,amount)
 assert.equal(t.duration,40)
 result.team=t.party.map(a=>[a.number,a.role,a.career.delivered])
 result.sender=show(h.sim)
 result.hint=clutchHint(s,s1)?.[1]
 if(!s.firstClutch.batch){
   if(amount===1)assert.match(result.hint,/sugar.*third egg/)
   else assert.match(result.hint,/Arrivals hold 3 places. Room for 1 egg. (Fetch fruit|K now queues|Chamber underway)/)
 }
 const oak={...w,active:'home'}
 result.regularFlight=blocked(oak,site(w,'house'))||'ready'
 result.plum=!!h.sim.border?.view&&trailPermit(oak)
 assert.equal(s.stats.delivered,firstDelivery)
 return result
}

function early(key,plan,amount){
 const w=read('clutch-garden-'+key+'-room'),s=site(w).sim,a=s.ants[0]
 const id='invited-'+key+'-'+plan+'-'+amount
 const delayed=plan==='later'
 const r=delayed?{}:invite(w,amount)
 const retry=mode==='both'&&r.reason
 if(retry){
   r.wait=r.reason
   delete r.reason
 }
 if(mode==='menu'){console.log(id,JSON.stringify(r));return}
 if(r.reason){
   assert.ok(key.endsWith('-light')&&plan==='dig'&&amount===3)
   assert.match(r.reason,/healthy free sisters/)
   console.log(id,JSON.stringify(r))
   return
 }
 if(!delayed&&!retry)save(w,id+'-decision')
 const light=key.endsWith('-light')
 assert.equal(a.career.frame.size,light?-1:0)
 r.frame=a.career.frame.size
 command(s,{type:plan==='dig'?'dig':'exit'})
 for(;s.tick<140*30+1;){
   tick(w)
   if(s.rooms===2)r.room??=at(s)
   if(!s.sugar)r.empty??=at(s)
   if(!r.surfaced&&!a.inside&&plan!=='dig'){
      r.surfaced=at(s)
      const peach=s.foods[0]
      if(peach.amount&&peach.seen)command(s,{type:'food',id:peach.id})
   }
   if(!r.queued&&a.load==='sugar'&&(plan==='both'||delayed)){
     if(s.incoming)assert.match(clutchHint(s,a)[1],/K now queues a dig/)
     command(s,{type:'dig',queue:true})
     r.queued=at(s)
     assert.equal(a.afterDrop?.type,'dig')
   }
   if(!r.ready&&s.firstClutch.sugar)r.ready=at(s)
   if((delayed||retry)&&!r.team&&(!delayed||s.tick>=90*30)&&s.tick<100*30&&s.tick%30===0){
     const offer=invite(w,amount)
     if(offer.reason)r.wait??=offer.reason
     else{
       Object.assign(r,offer)
       save(w,id+'-decision')
     }
   }
   if(r.team&&!r.landed&&!s.incoming){
      const family=s.ants.filter(a=>a.origin)
      assert.equal(family.length,amount)
      assert.ok(family.every(b=>b.origin==='Oak Hollow'&&!batchHistory(s,b)))
      r.landed=at(s)
   }
 }
 const c=s.firstClutch
 r.atDue=show(s)
 r.eggs=c.batch||0
 r.report=clutchHint(s,a)?.[1]
 r.personal=a.career.delivered
 assert.ok(r.landed,'Three Auto sisters did not arrive before laying')
 r.imported=visits(s,r)
 assert.equal(r.imported.length,amount)
 assert.equal(r.imported.reduce((n,b)=>n+b.localLoads,0)+r.personal,s.stats.delivered)
 assert.equal(r.eggs,s.brood.filter(b=>b.stage==='egg').length)
 if(plan==='fruit')assert.equal(r.eggs,amount===1?3:1)
 else if(plan==='dig')assert.equal(r.eggs,amount===1?1:0)
 else{
   assert.ok(r.queued<r.ready&&r.ready<r.landed)
   assert.equal(r.personal,2)
   assert.equal(s.rooms,2)
   assert.equal(r.eggs,delayed||key==='shade-light'?3:2)
   assert.equal(s.protein,delayed?0:3)
 }
 save(w,id)
 if(!c.batch){
   assert.equal(s.sugar,0)
   assert.match(r.report,/Bring sugar/)
   for(;s.tick<230*30&&!c.batch;)tick(w)
   r.delayed=show(s)
   r.after=c.batch||0
   assert.equal(r.after,1)
   save(w,id+'-delay')
 }
 console.log(id,JSON.stringify(r))
}
function later(key,plan,amount){
 const w=read('clutch-garden-'+key+'-'+plan),n=site(w),s=n.sim,h=site(w,'home')
 const id='after-'+key+'-'+plan+'-'+amount
 const r=invite(w,amount)
 if(r.reason||mode==='menu'){console.log(id,JSON.stringify(r));return}
 save(w,id+'-decision')
 assert.match(order(w,'delegate',n.id),/care stays on/)
 assert.ok(!s.ants[0].auto)
 command(s,{type:'auto'})
 assert.ok(s.ants[0].auto)
 const stop=w.tick+30*306
 for(;w.tick<stop;){
   tick(w)
   if(!s.sugar)r.empty??=at(s)
   if(r.empty&&s.sugar)r.recovered??=at(s)
   if(!s.incoming&&!r.landed){
     const sisters=s.ants.filter(a=>a.origin)
     assert.equal(sisters.length,amount)
     r.landed=show(s)
     r.visitors=sisters.map(a=>[a.career.originNumber,a.number])
   }
   if(!r.six&&workers(s)>=6)r.six=at(s)
   if(!r.gardenReady&&!blocked(w,site(w,'creek'))){
      const immediate=structuredClone(w)
      assert.match(launch(immediate,'creek',1),/Queen in flight/)
      r.gardenReady=show(s)
      r.queenRemainder=site(immediate).sim.sugar
      assert.equal(r.queenRemainder,s.sugar-10)
   }
   if(!r.oakReady&&workers(h.sim)>=6&&!blocked({...w,active:'home'},site(w,'house')))r.oakReady=at(s)
 }
 r.garden=show(s)
 r.home=show(h.sim)
 r.born=s.ants.filter(a=>batchHistory(s,a)).map(a=>a.number)
 r.personal=visits(s,r)
 if(amount===3){
   assert.ok(r.plum&&r.gardenReady&&r.oakReady>r.gardenReady[0])
   assert.equal(r.queenRemainder,0)
   assert.deepEqual(r.personal.map(b=>b.rose),[3,4,5])
 }
 console.log(id,JSON.stringify(r))
 save(w,id)
}

for(const key of ['sun','shade'])for(const plan of ['fruit','dig'])for(const amount of [1,3]){
 if(selector&&!selector.split(',').includes([key,plan,amount].join('-')))continue
 if(mode==='menu'||mode==='early')early(key,plan,amount)
 if(mode==='menu'||mode==='late')later(key,plan,amount)
}
// Paying for Light sires is the only change to each founder before flight.
if(mode==='early')for(const key of ['sun-light','shade-light']){
 if(!selector||selector.split(',').includes(key+'-dig-3'))early(key,'dig',3)
}
if(mode==='both')for(const key of ['sun','shade','sun-light','shade-light']){
 if(!selector||selector.split(',').includes(key+'-both-3'))early(key,'both',3)
}
if(mode==='both')for(const key of ['sun','shade']){
 if(!selector||selector.split(',').includes(key+'-later-3'))early(key,'later',3)
}
