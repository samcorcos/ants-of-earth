import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'
import {chooseTrip,firstTripHTML} from '../src/first-trip.js'

// Earn both trails and the first chamber. Fork the same save at each choice.
function opening(mode,spare=false){
  const s=createGame(42,mode),w=campaign(s)
  const until=t=>{while(s.time<t){step(s);advance(w,1/30)}}
  function gather(id){
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y})
    while(!f.seen&&s.time<155)until(s.time+.1)
    command(s,{type:'food',id})
  }
  gather(0)
  until(30)
  gather(1)
  until(68)
  command(s,{type:'feed'})
  until(85)
  command(s,{type:'dig'})
  until(124)
  if(mode==='oak')assert.match(firstTripHTML(s),/egg hatches in 3\ds/)
  if(spare)gather(1)
  until(167)
  assert.equal(s.larvae,1)
  return w
}

function fork(w,id){
  const realm=structuredClone(w),s=realm.nodes[0].sim
  chooseTrip(s,id)
  let fed,empty=0
  while(s.time<245){
    step(s)
    advance(realm,1/30)
    if(s.stats.fed===2&&!fed)fed=s.time
    if(!s.sugar)empty++
  }
  assert.ok(fed)
  return {fed,empty:empty/30}
}

test('one extra delivery shifts the first choice from fetching protein to nursing',()=>{
  const hungry=opening('oak')
  const html=firstTripHTML(hungry.nodes[0].sim)
  assert.match(html,/A larva needs protein/)
  assert.match(html,/Let her choose/)
  assert.ok(fork(hungry,1).fed<fork(hungry,0).fed)
  const stocked=opening('oak',true)
  assert.match(firstTripHTML(stocked.nodes[0].sim),/Protein stored.*nurse first/)
  const auto=fork(stocked,-1)
  assert.ok(auto.fed<fork(stocked,0).fed&&auto.fed<fork(stocked,1).fed)
})

test('Lean warns when the earlier meal would leave both workers without sugar',()=>{
  const w=opening('lean')
  assert.match(firstTripHTML(w.nodes[0].sim),/Sugar is tight/)
  const peach=fork(w,0),moth=fork(w,1)
  assert.ok(moth.fed<peach.fed&&peach.empty===0&&moth.empty>20)
})
