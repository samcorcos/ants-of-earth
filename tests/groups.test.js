import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {groupHTML,groupOrder,stepGroup} from '../src/groups.js'
import {dist,point} from '../src/terrain.js'
import {campaign,advance,site} from '../src/campaign.js'
import {mature} from '../src/mature.js'

function run(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    stepGroup(s)
  }
}

function sisters(x=1120,y=1220){
  const s=createGame()
  const ant=s.ants[0]
  s.ants.push({...structuredClone(ant),x,y,id:s.next++,number:2,auto:true,role:'carrier'})
  return s
}

test('a lone worker cannot recruit herself or send orders to unseen places',()=>{
  const s=createGame()
  groupOrder(s,'follow')
  assert.equal(s.group,undefined)
  const a=sisters()
  groupOrder(a,'defend-0')
  groupOrder(a,'intercept-1')
  assert.equal(a.group,undefined)
  assert.ok(!groupHTML(a).includes('Peach'))
  assert.ok(!groupHTML(a).includes('Intercept carrier'))
})

test('support near a contested load changes a real encounter without a combat override',()=>{
  const s=sisters(1490,1300)
  const red=s.ants[1]
  Object.assign(red,{x:800,y:1300,auto:false,visible:true,load:'sugar'})
  Object.assign(s.ants[0],{x:1170,y:1300,load:'protein'})
  const solo=structuredClone(s)
  for(const game of [s,solo])command(game,{type:'move',x:800,y:1300})
  assert.ok(dist(s.ants.at(-1),red)>600)
  groupOrder(s,'intercept-'+red.id)
  run(s,7)
  run(solo,7)
  assert.equal(solo.ants[0].load,null)
  assert.equal(s.ants[0].load,'protein')
  assert.equal(red.load,null)
  assert.equal(red.task,'flee')
  assert.equal(s.group,null)
  assert.equal(s.ants.at(-1).role,'carrier')
})

test('standing escort follows the selected worker around rocks, survives saving and can retreat',()=>{
  const s=sisters(720,1150)
  const prior=s.player
  groupOrder(s,'follow')
  command(s,{type:'move',x:1510,y:1070})
  run(s,2)
  const copy=JSON.parse(JSON.stringify(s))
  for(const game of [s,copy]){
    run(game,8)
    const a=game.ants.at(-1)
    assert.equal(a.task,'escort')
    assert.equal(a.escortId,prior)
    assert.ok(dist(a,game.ants[0])<110)
    assert.equal(game.player,prior)
    groupOrder(game,'retreat')
    assert.equal(a.task,'flee')
    assert.equal(a.role,'carrier')
    assert.ok(a.auto)
    assert.equal(game.group,null)
    run(game,2)
  }
  assert.deepEqual(s,copy)
})

test('a rally frees a nurse and a loaded carrier for their normal tasks',()=>{
  const s=sisters()
  const worker=s.ants.at(-1)
  for(const role of ['nurse','carrier']){
    s.ants.push({...structuredClone(worker),role,id:s.next++,load:role==='carrier'?'sugar':null})
  }
  groupOrder(s,'size-4')
  groupOrder(s,'rally')
  assert.deepEqual(s.group.members.map(m=>m.id),[worker.id])
  const anchor=point(s.group.anchor)
  command(s,{type:'move',x:1450,y:1060})
  run(s,7)
  assert.ok(dist(worker,anchor)<110)
  assert.ok(dist(s.ants[0],anchor)>250)
  groupOrder(s,'dismiss')
  assert.equal(worker.task,'idle')
  assert.equal(worker.role,'carrier')
})

test('a route guard moves to a marked bend and leaves after the last load',()=>{
  const s=sisters()
  const a=s.ants.at(-1),f=s.foods[0]
  f.seen=true
  const marker={x:1450,y:500}
  command(s,{type:'trail',id:f.id,points:[marker]})
  groupOrder(s,'defend-0')
  assert.ok(a.target.y<f.y-40)
  run(s,3)
  f.amount=0
  s.ants[0].load='sugar'
  s.ants[0].source=0
  run(s,1)
  assert.equal(a.escortId,0)
  s.ants[0].load=null
  run(s,1)
  assert.equal(s.group,null)
  assert.equal(a.role,'carrier')
})

test('an individual order takes precedence over ongoing group work',()=>{
  const s=sisters()
  const a=s.ants.at(-1)
  groupOrder(s,'follow')
  command(s,{type:'switch',id:a.id})
  command(s,{type:'move',x:740,y:920})
  run(s,8)
  assert.equal(s.group,null)
  assert.equal(a.auto,false)
  assert.equal(a.role,'carrier')
  assert.ok(dist(a,s.foods[1])<2)
})

test('a worker leaving the pantry stays on duty even when holding the entrance',()=>{
  const s=sisters()
  const a=s.ants.at(-1)
  Object.assign(a,point(s.home))
  const id=s.player
  command(s,{type:'switch',id:a.id})
  command(s,{type:'enter'})
  run(s,5)
  assert.ok(a.inside)
  command(s,{type:'switch',id})
  groupOrder(s,'rally')
  run(s,10)
  assert.equal(a.inside,false)
  assert.equal(a.task,'escort')
  assert.equal(s.group.members[0].id,a.id)
  assert.equal(s.player,id)
})

test('guards withdraw from a stronger party before contact',()=>{
  const s=sisters(1490,1300)
  for(const a of s.ants.filter(b=>b.rival))Object.assign(a,{x:1580,y:1300,visible:true})
  assert.match(groupOrder(s,'rally'),/withdrew/)
  assert.equal(s.group,null)
  assert.equal(s.ants.at(-1).task,'flee')
})

test('a stale raid alert cannot interrupt a current assignment',()=>{
  const s=sisters()
  groupOrder(s,'follow')
  const prior=structuredClone(s.group)
  for(const raid of [undefined,{entry:point(s.home),ends:s.time}]){
    s.incursion=raid
    assert.match(groupOrder(s,'gate'),/No entrance/)
    assert.deepEqual(s.group,prior)
    assert.doesNotMatch(groupHTML(s),/group:gate/)
  }
  s.incursion={entry:point(s.home),ends:s.time+20}
  assert.match(groupOrder(s,'gate'),/1 assigned · main entrance · .* at gate/)
  assert.deepEqual(s.group.anchor,s.home)
  delete s.incursion
  stepGroup(s)
  assert.equal(s.group,null)
  assert.equal(s.ants.at(-1).role,'carrier')
})

test('a distant leader can send the same four workers through the east entrance to stop a field raid',()=>{
  function play(w,seconds){
    for(let i=0;i<seconds*30;i++){
      step(site(w).sim)
      advance(w,1/30)
    }
  }
  const w=campaign(mature().s),s=site(w).sim
  // An automatic scout can be anywhere when the heat ends. Bring the
  // builder in first and use idle carriers for the gate drill.
  for(const a of s.ants)if(!a.rival&&a.id!==s.player)command(s,{type:'role',id:a.id,role:'carrier'})
  command(s,{type:'home'})
  for(let i=0;i<30&&!s.ants[0].inside;i++)play(w,1)
  assert.ok(s.ants[0].inside)
  command(s,{type:'shaft'})
  play(w,38)
  assert.ok(s.shaft)
  command(s,{type:'move',x:760,y:920})
  Object.assign(site(w,'garden'),{owner:'red',stores:0,defense:2})
  w.trips.push({kind:'theft',field:true,from:'garden',to:'home',start:w.time,duration:45,progress:0})
  play(w,26)
  assert.deepEqual(s.incursion.entry,s.shaft)
  assert.equal(s.ants.filter(a=>a.visiting).length,3)
  assert.ok(dist(s.ants[0],s.shaft)>700)
  assert.match(groupHTML(s),/EAST ENTRANCE/)
  assert.match(groupHTML(s),/class="primary" data-act="group:gate"/)
  // Gate and rally recruit by distance from different anchors. Keep only
  // four idle sisters on call so the same individuals answer either order.
  const reserves=s.ants.filter(a=>!a.rival&&a.id!==s.player)
  const crew=reserves.filter(a=>a.inside&&a.task==='idle').slice(0,4)
  assert.equal(crew.length,4)
  for(const a of reserves)if(!crew.includes(a))command(s,{type:'role',id:a.id,role:'nurse'})
  groupOrder(s,'size-4')
  const control=structuredClone(w)
  assert.match(groupOrder(site(control).sim,'rally'),/4 assigned/)
  assert.match(groupOrder(s,'gate'),/4 assigned · east entrance · 0 at gate · 4 coming/)
  assert.deepEqual(s.group.anchor,s.shaft)
  const team=s.group.members
  assert.deepEqual(new Set(team),new Set(site(control).sim.group.members))
  const guards=team.map(m=>s.ants.find(a=>a.id===m.id))
  assert.ok(guards.every(a=>a.inside&&a.job==='exit'))
  play(w,3)
  assert.ok(guards.every(a=>!a.inside&&dist(a,s.shaft)<65))
  const copy=JSON.parse(JSON.stringify(w))
  play(w,17)
  play(copy,17)
  play(control,20)
  assert.match(control.log.at(-1).text,/took 12 sugar/)
  assert.match(w.log.at(-1).text,/scattered Red/)
  assert.equal(s.sugar,site(control).sim.sugar+12)
  assert.equal(s.incursion,undefined)
  assert.equal(s.group,null)
  assert.ok(guards.every((a,i)=>a.role===team[i].role))
  assert.deepEqual(w.log,copy.log)
  assert.equal(site(copy).sim.sugar,s.sugar)
})
