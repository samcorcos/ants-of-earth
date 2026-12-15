import test from 'node:test'
import assert from 'node:assert/strict'
import {mature} from '../src/mature.js'
import {reserveTarget} from '../src/economy.js'
import {campaign,order} from '../src/campaign.js'
import {createGame,worker,step,command} from '../src/sim.js'

const fruit=f=>f.kind==='sugar'&&f.amount
const observation=f=>f.id+':'+(f.fell||0)
for(const seed of [42,7,17,73,101])test('unattended Oak keeps a reserve, discovers fruit and uses its free workers · '+seed,()=>{
  const s=mature(seed).s
  if(!s.ants.find(a=>a.id===s.player).auto)command(s,{type:'auto'})
  const first=s.stats.lost
  const known=new Set(s.foods.filter(f=>fruit(f)&&f.seen).map(observation))
  let found=false,idle=0,samples=0,min=s.sugar
  for(let tick=0;tick<54000&&!s.over;tick++){
    step(s)
    min=Math.min(min,s.sugar)
    if(tick%30||!s.foods.some(fruit))continue
    // A windfall at a former patch is a fresh discovery once the patch
    // has gone dark and a worker returns. Do not count the windfall alone.
    found||=s.foods.some(f=>fruit(f)&&f.seen&&!known.has(observation(f)))
    const team=s.ants.filter(a=>!a.rival&&!a.visiting)
    idle+=team.filter(a=>a.task==='idle').length/team.length
    samples++
  }
  assert.equal(s.over,false)
  assert.equal(s.stats.lost,first)
  assert.ok(found)
  assert.ok(min>0)
  assert.ok(idle/samples<.4,'Idle share '+(idle/samples))
})


test('a fixed reserve stays fixed through growth until the player resumes Auto',()=>{
  const s=createGame(42),w=campaign(s)
  for(let i=0;i<4;i++)worker(s)
  assert.equal(reserveTarget(s),12)
  worker(s)
  assert.equal(reserveTarget(s),22)
  order(w,'reserve','home')
  for(let i=0;i<4;i++)worker(s)
  assert.equal(reserveTarget(s),32)
  order(w,'reserve','home')
  assert.equal(reserveTarget(s),12)
  order(w,'autoReserve','home')
  assert.equal(reserveTarget(s),36)
})
