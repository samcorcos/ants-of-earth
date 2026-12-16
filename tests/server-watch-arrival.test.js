import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot,migrate} from '../server/region.js'
import {workerField,forager} from '../src/shared-field.js'
import {watchCard} from '../src/frontier-harvest.js'

const site=(w,id)=>w.nodes[id-1]
const colony=(w,id)=>w.players[site(w,id).owner-1]
const view=(w,id)=>snapshot(w,colony(w,id),'home')
const order=(w,id,type,args)=>apply(w,colony(w,id),{type,from:id,...args})
const until=(w,t)=>advance(w,t-w.tick)
const restart=w=>migrate(JSON.parse(JSON.stringify(w)))
const watch=(w,id,action)=>order(w,id,'harvestWatch',{id:1,action})
function teach(w,id,action){
  const f=workerField(view(w,id),id)
  const {x,y}=f.crops[1+f.sites.indexOf(id)%2]
  order(w,id,'forage',{to:id,ground:f.id,action,x,y})
}
function partner(w,a,b){
  order(w,a,'offer',{to:site(w,b).owner})
  order(w,b,'accept',{to:site(w,a).owner})
}
function panel(s){
  return watchCard(s,null,{
    node:(s,id)=>s.nodes.find(n=>n.id===id),button:(_,label)=>label,card:(_,body)=>body,
    esc:String,elapsed:String,forager,ally:(s,id)=>s.deals.some(d=>d.accepted&&[d.to,d.from].includes(id))
  })
}
function opening(first=10){
  const scout=first===10?5:10
  const w=createRegion(42)
  for(const to of [5,6,10,9,11]){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    if([5,6,10].includes(to))teach(w,to,'move')
  }
  until(w,12)
  for(const id of [5,6,10])teach(w,id,'teach')
  partner(w,6,5)
  partner(w,6,10)
  order(w,6,'harvestWatch',{action:'offer',from:5,via:6,to:10,left:site(w,5).owner,right:site(w,10).owner})
  for(const id of [5,10])watch(w,id,'join')
  until(w,53)
  order(w,scout,'watch',{to:9})
  until(w,60)
  // Willow bend sends three raids. Root bridge races to take the weak site.
  for(const to of [scout,10,scout])order(w,9,'raid',{to})
  order(w,first,'claim',{to:9})
  until(w,65)
  const seen=view(w,scout)
  assert.equal(seen.me.watch.to,9)
  assert.ok(seen.routes.some(r=>r.from===first&&r.to===9&&r.type==='claim'&&r.arrival===(first===10?71:72)))
  until(w,66)
  return w
}
function ready(w,type,walk=true){
  order(w,5,type,{to:9})
  until(w,71)
  assert.equal(site(w,9).owner,site(w,10).owner)
  assert.throws(()=>order(w,5,type,{to:9}),/Stand down/)
  if(walk)teach(w,9,'move')
  until(w,75)
  order(w,11,'claim',{to:10})
  until(w,77)
  assert.deepEqual(w.harvests[0].dispatch,{to:10,arrival:83})
  if(walk)assert.ok(forager(view(w,10),9).load)
  return w
}

for(const type of ['claim','raid'])test('a later '+type+' can cost the whole watch when a partner settles first',()=>{
  const w=ready(opening(),type)
  const [dry,root,fern]=[5,10,11].map(id=>site(w,id).owner)
  assert.ok(panel(view(w,5)).includes('Your '+type+' at Willow bend in 1s'))
  assert.ok(panel(view(w,10)).includes('Incoming '+type+' at Willow bend in 1s'))
  for(const leave of [false,true]){
    const run=restart(w)
    const pantry=()=>[colony(run,5).stock,colony(run,10).stock]
    const [a,b]=pantry()
    const guards=site(run,5).guard
    if(leave)watch(run,5,'leave')
    const replay=restart(run)
    until(run,78)
    const took=leave&&type==='claim',stole=leave&&type==='raid'
    assert.deepEqual(pantry(),stole?[a+5,b-5]:[a,b])
    assert.equal(site(run,5).guard,guards)
    assert.equal(site(run,9).owner,took?dry:root)
    assert.equal(site(run,9).guard,took?2:3)
    assert.equal(!!forager(view(run,9),9),!took)
    if(!leave)for(const id of [5,10])assert.match(view(run,id).me.chronicle[0],/Harvest watch held/)
    if(leave)assert.match(view(run,6).watches.news[0].text,/stood down/)
    until(run,83)
    assert.equal(site(run,10).guard,leave?4:10)
    if(!took)assert.equal(forager(view(run,9),9).trips,1)
    until(run,87)
    assert.equal(site(run,10).owner,leave?fern:root)
    assert.equal(site(run,10).guard,leave?1:5)
    assert.equal(run.harvests.length,leave?0:1)
    assert.ok(!run.routes.some(r=>r.arrival<=run.tick))
    until(replay,87)
    assert.deepEqual(restart(run),restart(replay))
  }
})

test('a separate access pact still reinforces, and only a real hostile raid can start a siege',()=>{
  const base=opening()
  const allied=ready(restart(base),'claim')
  partner(allied,5,10)
  assert.doesNotMatch(panel(view(allied,5)),/turns back/)
  until(allied,78)
  assert.equal(site(allied,9).guard,8)
  assert.match(view(allied,10).me.chronicle[0],/Reinforcements arrived/)
  const w=ready(base,'raid',false)
  assert.equal(site(w,9).guard,4)
  for(const leave of [false,true]){
    const run=restart(w)
    if(leave)watch(run,5,'leave')
    until(run,78)
    assert.equal(site(run,9).guard,leave?2:4)
    assert.equal(site(run,9).siegeUntil,leave?153:0)
  }
})

// Reverse the wings. The claimant now needs the reserve at its own gate.
test('one visible rival order changes the cost of breaking faith from lost support to a lost home',()=>{
  const entry=opening(5)
  const [dry,root,fern]=[5,10,11].map(id=>site(entry,id).owner)
  until(entry,70)
  order(entry,10,'claim',{to:9})
  until(entry,72)
  teach(entry,9,'move')
  until(entry,73)
  for(const attack of [false,true]){
    const before=restart(entry)
    if(attack)order(before,11,'claim',{to:10})
    until(before,76)
    const screen=view(before,10)
    assert.equal(screen.routes.some(r=>r.from===11&&r.to===10&&r.arrival===84),attack)
    assert.ok(panel(screen).includes('Your claim at Willow bend in 5s'))
    assert.deepEqual(screen.me.harvest.dispatch,{to:10,arrival:83})
    assert.equal(forager(screen,10).auto,true)
    for(const exit of ['stay','break','late']){
      const run=restart(before)
      if(exit==='break')watch(run,10,'leave')
      until(run,81)
      if(exit==='late')watch(run,10,'leave')
      until(run,85)
      assert.equal(site(run,9).owner,exit==='break'?root:dry)
      const lost=attack&&exit!=='stay'
      assert.equal(site(run,10).owner,lost?fern:root)
      assert.equal(!!forager(view(run,10),10)?.auto,!lost)
      if(lost)assert.equal(site(run,10).guard,2)
      if(attack&&exit==='stay')assert.equal(site(run,10).guard,4)
    }
  }
})
