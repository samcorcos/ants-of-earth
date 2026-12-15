import test from 'node:test'
import assert from 'node:assert/strict'
import {step,createGame,command,worker} from '../src/sim.js'
import {campaign,launch,visit,site,advance} from '../src/campaign.js'
import {foundingStatus,foundingGoal,nurseryHTML} from '../src/brood.js'

function landing(option){
  const s=createGame(42)
  Object.assign(s,{sugar:32,protein:6,rooms:2,capacity:10})
  for(let j=0;j<5;j++)worker(s)
  const w=campaign(s,'guard')
  launch(w,'garden',option)
  while(w.trips.length){
    step(s)
    advance(w,1/30)
  }
  assert(visit(w,'garden'))
  return site(w).sim
}
const run=(s,t)=>{for(let j=0;j<30*t;j++)step(s)}
const render=s=>nurseryHTML(s,(a,b)=>a+' '+b)

test('ordinary daughter has room for an egg and both founding stages keep their identity',()=>{
  const s=landing(2)
  assert.deepEqual(s.founding,{adults:1,brood:2,eggs:0,emerged:0,local:0})
  assert(!foundingGoal(s))
  run(s,101)
  assert.equal(s.founding.eggs,1)
  assert.equal(s.founding.emerged,0)
  assert.match(render(s),/1 egg laid here/)
  assert.equal(s.brood.filter(b=>b.atLanding).length,2)
})

test('a full bud can gain adults without laying, then dig for its first egg across reload',()=>{
  const s=landing(3)
  assert.match(render(s),/Dig with Worker 1/)
  assert.match(foundingGoal(s)[1],/4\/4/)
  run(s,300)
  const loaded=JSON.parse(JSON.stringify(s))
  assert.deepEqual(loaded.founding,{adults:2,brood:2,eggs:0,emerged:2,local:0})
  assert.equal(loaded.ants.filter(a=>a.career.brood==='founding').length,2)
  assert.match(foundingGoal(loaded)[1],/Egg delayed/)
  command(loaded,{type:'dig'})
  assert.doesNotMatch(render(loaded),/Dig with Worker/)
  run(loaded,65)
  assert.equal(loaded.founding.eggs,1)
  assert.equal(foundingGoal(loaded),undefined)
  command(loaded,{type:'auto'})
  run(loaded,480)
  assert.equal(loaded.founding.emerged,2)
  assert.ok(loaded.founding.local>0)
  assert.equal(loaded.ants.filter(a=>a.career.brood==='local').length,loaded.founding.local)
})

test('no reconstruction of founding records in earlier saves or original nests',()=>{
  const s=landing(3)
  delete s.founding
  for(const b of s.brood)delete b.atLanding
  run(s,182)
  assert.equal(foundingStatus(s),'')
  assert.equal(foundingStatus(createGame(42)),'')
  assert.doesNotMatch(render(s),/founding brood|eggs laid here/)
})
