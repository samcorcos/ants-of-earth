import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker,step} from '../src/sim.js'
import {hatchFrame} from '../src/descent.js'
import {rememberBrood} from '../src/natal.js'
import {readiness,relocate,settle} from '../src/migration.js'

const resident=(s,id)=>s.ants.find(a=>!a.rival&&a.number===id)
const family={queen:[0,15],sires:[15,0,3]}
const pupa=()=>({stage:'pupa',progress:.99999})

function nest(habitat){
  const w=campaign(createGame(42)),n=site(w),s=n.sim
  n.id=s.habitat=habitat
  s.lineage.family=family
  s.rooms=3
  s.capacity=13
  s.brood[0].progress=.99999
  if(habitat!=='home'){
    s.founding={adults:1,emerged:0,local:0,brood:2,eggs:0}
    s.brood.forEach(b=>b.atLanding=true)
  }
  return n
}

function adopt(n,count){
  const a=site(campaign(createGame(19)))
  a.id='creek'
  a.name='Willow Creek'
  for(let i=0;i<5;i++)worker(a.sim)
  assert.equal(readiness(a,n,count),'')
  const t=relocate(a,n,count)
  assert.match(settle(a,n,{...t,duration:40}),/settled/)
}
function expected(s,number,bloodline=family){
  const original={number,career:{}}
  hatchFrame(s,original,bloodline)
  return original.career.frame
}

test('adoption changes the new adult’s number without changing her parents or draw',()=>{
  for(const habitat of ['garden','home'])for(const count of [1,3]){
    const n=nest(habitat),s=n.sim
    rememberBrood(s)
    s.lineage.family={queen:[0,0],sires:[0]}
    adopt(n,count)
    const again=JSON.parse(JSON.stringify(s))
    step(again)
    const born=resident(again,2+count)
    assert.deepEqual(born.career.frame,expected(s,2))
    assert.equal(born.career.inherited.generation,0)
    assert.equal(resident(again,2).origin,'Willow Creek')
  }
})

test('simultaneous home births count only completed larvae and exclude extra growth',()=>{
  const n=nest('home'),s=n.sim
  s.brood=[pupa(),pupa(),{stage:'growing',progress:.1}]
  s.stats.fed=2
  adopt(n,3)
  step(s)
  for(const number of [2,3])assert.deepEqual(resident(s,number+3).career.frame,expected(s,number))
})

test('the next native birth counts earlier locals even when they are no longer here',()=>{
  const n=nest('garden'),s=n.sim
  // A guided colony saw three founding workers and two later births.
  // Four are now gone. The remaining worker still has her original number.
  s.founding={adults:0,emerged:3,local:2,brood:3,eggs:3}
  s.issued=5
  s.brood=[pupa()]
  adopt(n,3)
  step(s)
  assert.deepEqual(resident(s,9).career.frame,expected(s,6))
  assert.equal(s.founding.local,3)
})

test('do not guess an older colony’s birth order from incomplete counters',()=>{
  const n=nest('garden'),s=n.sim
  delete s.founding.emerged
  adopt(n,1)
  step(s)
  assert.deepEqual(resident(s,3).career.frame,expected(s,3))
})
