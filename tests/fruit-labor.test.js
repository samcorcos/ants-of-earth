import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,worker,harvest,step} from '../src/sim.js'
import {ordersHTML} from '../src/orders.js'
import {nurseryHTML} from '../src/brood.js'
import {campaign,site} from '../src/campaign.js'

// Short form of Oak 73 at 10:53. Two workers are leaving the nest,
// one is already outside and three Generals can stay to feed the hatchling.
function approach(){
  const s=createGame(73),f=s.foods[17]
  command(s,{type:'auto'})
  const crew=[s.ants[0],...Array.from({length:5},()=>worker(s))]
  const egg={stage:'egg',progress:.96}
  Object.assign(s,{protein:6,sugar:12,rooms:2,capacity:10,brood:[egg],larvae:0,pupae:0})
  Object.assign(f,{seen:true,amount:3})
  for(const a of crew.slice(0,5))a.inside=true
  for(const i of [0,3,5])harvest(s,crew[i],f)
  const render=w=>ordersHTML(s,(key,text)=>text,undefined,w)
  return {s,f,egg,crew,render}
}

test('a rush can send more hands than there are loads while a hatchling needs a meal',()=>{
  const {s,f,crew,render}=approach()
  const before=structuredClone(s)
  assert.match(nurseryHTML(s,(stage,label)=>stage+' '+label),/Egg 3s to hatch/)
  const html=render()
  assert.match(html,/Up to 4 workers can switch now. 3 heading to #18, 3 loads left. Egg hatches in 3s. A rush can delay feeding/)
  assert.match(html,/Send colony<span>Ignores alarms/)
  assert.deepEqual(s,before)
  command(s,{type:'assign',id:f.id})
  step(s)
  assert.equal(s.focus,f.id)
  assert.ok(crew.every(a=>a.source===f.id))
  assert.doesNotMatch(render(),/Egg hatches/)
})

test('no warning without visible fruit, real outward trips, a free General and a meal due',()=>{
  for(const change of [
    ({f})=>{f.seen=false},
    ({f})=>{f.amount=4},
    ({crew})=>{crew[0].outbound.job='move'},
    ({crew})=>{crew[5].load='sugar'},
    ({crew})=>{crew[5].visiting='house'},
    ({crew})=>{crew[5].rival=true},
    ({crew})=>{for(const a of crew)if(a.task==='idle')a.role='carrier'},
    ({s,crew})=>{crew[1].role='carrier';s.satellite={inner:crew[2].id,outer:crew[4].id,source:17,loads:[],ends:90,passed:0,stolen:0}},
    ({crew})=>{crew[1].role='nurse'},
    ({s})=>{s.protein=0},
    ({s})=>{s.sugar=2},
    ({egg})=>{egg.progress=.7},
    ({egg})=>{egg.stage='pupa'}
  ]){
    const trial=approach()
    change(trial)
    assert.doesNotMatch(trial.render(),/Egg hatches/,String(change))
  }
})

test('a visible unguarded raid takes precedence over the fruit cost',()=>{
  const {s,render}=approach(),w=campaign(s)
  site(w,'garden').owner='red'
  w.trips.push({kind:'theft',field:true,from:'garden',to:'home',duration:45,progress:0})
  assert.match(render(w),/gate open.*Field party/)
  assert.doesNotMatch(render(w),/Egg hatches/)
})
