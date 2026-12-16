import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,launch,site,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {plumAfterMove} from '../src/migrant-plum.js'
import {inviteSisters,welcomeHTML} from '../src/welcome.js'
import {expeditionHTML} from '../src/expedition.js'
import {trailPermit} from '../src/border.js'

function ready(count=7){
  const w=campaign(createGame(42)),h=site(w),s=h.sim,g=site(w,'garden')
  const b=site(campaign(createGame(43))).sim
  Object.assign(g,{sim:b,owner:'us',parent:h.id})
  Object.assign(b,{habitat:g.id,rooms:1,capacity:7})
  w.unlocked=true
  for(let i=1;i<count;i++)worker(s)
  Object.assign(s,{sugar:13,protein:2,rooms:2,capacity:10})
  s.border={food:17,view:{marks:1,at:0},ours:{strength:3,at:0},marks:-3}
  assert.ok(visit(w,g.id))
  return {w,h,s}
}

function see(w,h,num){
  const before=structuredClone(w)
  const plum=plumAfterMove(w,h,num)
  const here=welcomeHTML(w),there=expeditionHTML({...w,active:h.id},'garden')
  assert.ok(here.includes('data-act="invite:'+num+':home"'))
  assert.ok(there.includes('data-act="move'+num+':garden"'))
  if(plum){
    assert.ok(here.includes(plum.detail))
    assert.ok(there.includes(plum.brief))
    assert.doesNotMatch(there,/Flights stop/)
    assert.doesNotMatch(here,/Founding needs 6 workers/)
  }
  assert.deepEqual(w,before)
  return plum
}
function move(w,h,num){
  assert.match(inviteSisters(w,num),/Migration to Rose Garden/)
  assert.ok(visit(w,h.id))
  const html=expeditionHTML(w,'house')
  assert.equal(html.includes('data-act="flyPass"'),trailPermit(w))
  return launch(w,'house',2,true)
}

test('both views keep the reported plum route open with four workers and exactly enough food',()=>{
  for(const [count,num] of [[5,1],[7,3]]){
    const {w,h,s}=ready(count)
    s.sugar=10+num
    const offer=see(w,h,num)
    assert.ok(offer.open)
    assert.match(offer.detail,/Plum 3\/3 still opens Pantry Lane/)
    assert.match(move(w,h,num),/Queen in flight/)
    assert.equal(w.trips.at(-1).duration,26)
    assert.deepEqual([s.sugar,s.protein],[0,0])
  }
})

test('a three-mark report cannot spend a migrant ration or ignore the queen clock',()=>{
  for(const [count,sugar,protein,delay,text] of [
    [7,12,2,0,/Needs 10 sugar/],
    [7,13,1,0,/Needs 2 protein/],
    [6,13,2,0,/Needs 4 workers/],
    [7,13,2,30,/Queen in 30s/],
    [7,11,0,1,/Needs 10 sugar and 2 protein. Queen in 1s/],
    [9,12,2,0,/Needs 10 sugar/],
  ]){
    const {w,h,s}=ready(count)
    Object.assign(s,{sugar,protein})
    h.ready=w.time+delay
    const offer=see(w,h,3)
    assert.equal(offer.open,false)
    assert.match(offer.detail,text)
    assert.match(move(w,h,3),/unavailable/)
    assert.equal(s.sugar,sugar-3)
  }
})

test('no private marks, stale route or already claimed Pantry shortcut',()=>{
  for(const change of [
    ({s})=>delete s.border.view,
    ({s})=>{s.border.view.marks=s.border.marks=3;s.border.ours.strength=2},
    ({s})=>s.border.done=true,
    ({w})=>site(w,'house').owner='red',
    ({w})=>w.trips.push({kind:'found',to:'house'}),
    ({w})=>w.trips.push({kind:'red',to:'house'}),
  ]){
    const scene=ready()
    change(scene)
    assert.equal(plumAfterMove(scene.w,scene.h,3),undefined)
    assert.doesNotMatch(welcomeHTML(scene.w),/Plum 3\/3/)
  }
})
