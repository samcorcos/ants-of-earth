import assert from 'node:assert/strict'
import {test} from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,step,command,worker} from '../src/sim.js'
import {queenOrder} from '../src/queens.js'
import {hatchFrame} from '../src/descent.js'

function ready(){
  const s=createGame(42),w=campaign(s,'fungus')
  Object.assign(s,{sugar:30,protein:10,rooms:1,capacity:7})
  s.stats.fed=10
  while(s.issued<4)worker(s)
  for(const a of s.ants)if(!a.rival)a.auto=false
  return w
}
const reload=w=>JSON.parse(JSON.stringify(w))
const sister=(s,n)=>s.ants.find(a=>!a.rival&&a.number===n)
function until(s,done,seconds){
  for(let i=0;i<seconds*30&&!done();i++)step(s)
  assert.ok(done(),String(done)+' by '+s.time)
}

test('a queen arriving one tick before emergence cannot change a pupa’s parents',()=>{
  for(const scored of [false,true]){
    const w=ready(),s=site(w).sim
    if(scored)s.lineage.family={queen:[0,0],sires:[0]}
    s.brood[0].progress=.99999
    const control=site(reload(w)).sim
    step(control)
    assert.match(queenOrder(w,'0'),/generation 1/)
    const saved=site(reload(w)).sim
    step(saved)
    const born=sister(saved,5)
    assert.deepEqual(born.career.frame,sister(control,5).career.frame)
    assert.equal(born.career.frame?.size,scored?-1:undefined)
    assert.deepEqual(born.career.inherited,{generation:0,climate:0,search:'classic'})
  }
})

test('a developing egg keeps its family through nutrition, a second succession and reload',()=>{
  const w=ready(),s=site(w).sim
  s.lineage.family={queen:[0,0],sires:[0]}
  s.lineage.search='fan'
  s.lineage.genes.climate=.4
  s.brood=[{stage:'egg',progress:.9999}]
  s.larvae=s.pupae=0
  s.lay=100
  command(s,{type:'nutrition',plan:'large'})
  assert.match(queenOrder(w,'1'),/generation 1/)
  step(s)
  assert.equal(s.brood[1].stage,'egg')
  assert.equal(s.brood[1].natal,undefined)
  for(let i=1;i<=2;i++){
    command(s,{type:'feed'})
    until(s,()=>s.brood[0].nurses?.length===i,20)
  }
  assert.equal(s.brood[0].stage,'growing')
  const middleFamily=s.lineage.family
  s.stats.fed=20
  assert.match(queenOrder(w,'2'),/generation 2/)
  const saved=site(reload(w)).sim
  until(saved,()=>saved.larvae===1,55)
  command(saved,{type:'feed'})
  until(saved,()=>saved.issued===6,270)
  // Extra growth can reverse emergence order. Compare by the family at laying.
  const sisters=[sister(saved,5),sister(saved,6)]
  const first=sisters.find(a=>a.career.frame.raised).career
  const other=sisters.find(a=>!a.career.frame.raised),second=other.career
  const expected={number:other.number,career:{}}
  hatchFrame(saved,expected,middleFamily)
  assert.deepEqual(first.inherited,{generation:0,climate:.4,search:'fan'})
  assert.deepEqual(first.frame,{genes:[0,0],size:1,raised:true})
  assert.equal(first.nurses.length,2)
  assert.equal(second.inherited.generation,1)
  assert.deepEqual(second.frame,expected.career.frame)
})
