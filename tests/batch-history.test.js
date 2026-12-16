import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {batchHistory} from '../src/brood.js'
import {inspectorHTML} from '../src/roles.js'
import {createGame,step} from '../src/sim.js'
import {load} from '../src/save.js'

// Controlled boundary examples. clutch-workers.js follows actual eggs.
function emerge(seconds=340,batch=2,offset=140+1/30){
  const s=createGame(42)
  s.time=offset+seconds-1/30
  s.tick=Math.round(s.time*30)
  s.founding={adults:0,brood:3,emerged:3,eggs:batch+1,local:0}
  s.firstClutch={at:offset,batch,sugar:batch===3,protein:true,fed:true}
  s.brood=[{stage:'pupa',progress:1-1/7200,nurses:[{number:2,hand:false}]}]
  step(s)
  const a=s.ants.find(b=>!b.rival&&b.career.brood==='local')
  assert.ok(a)
  assert.equal(a.career.born,s.time)
  return {s,a}
}
const inspect=(s,a)=>inspectorHTML(s,a,()=>'',()=>'')

test('a local birth identifies her batch, never her position in it',()=>{
  for(const [batch,credit] of [[1,'Only egg in the second batch'],[2,'1 sugar for the extra egg'],[3,'2 sugar for the extra eggs']]){
    const {s,a}=emerge(341,batch)
    const before=structuredClone({s,a})
    assert.ok(inspect(s,a).includes(credit))
    assert.ok(inspect(s,a).includes('Fed by Worker 02'))
    assert.deepEqual({s,a},before)
    a.number=93
    a.career.inherited={generation:251,climate:-.7,search:'fan'}
    s.time+=4000
    s.climate={closed:true,level:2}
    assert.ok(inspect(s,a).includes(credit))
    assert.ok(inspect(s,a).includes('generation 251'))
  }
})

test('both timestamps use the local clock and a tie with a later batch is unknown',()=>{
  for(const start of [140+1/30,1680,7712+29/30]){
    for(const age of [295,394-1/30]){
      const {s,a}=emerge(age,2,start)
      assert.ok(batchHistory(s,a))
    }
    for(const age of [295-1/30,394,395-1/30,395,395+1/30,460]){
      const {s,a}=emerge(age,2,start)
      assert.equal(batchHistory(s,a),undefined)
      assert.ok(inspect(s,a).includes('Raised from an egg laid here'))
    }
  }
})

test('a fed major may develop later and migration can rebase the birth clock',()=>{
  const {s,a}=emerge(340)
  a.career.frame={raised:true,size:1}
  a.career.nurses.push({number:3,hand:true})
  assert.ok(batchHistory(s,a))
  a.career.born-=1/30
  assert.equal(batchHistory(s,a),undefined)
  a.career.born=s.time
  for(const key of ['visiting','rival','origin']){
    a[key]=true
    assert.equal(batchHistory(s,a),undefined)
    delete a[key]
  }
  a.career.homeSeed=s.seed
  assert.equal(batchHistory(s,a),undefined)
})

test('legacy records and inconsistent batches cannot establish provenance',()=>{
  for(const file of ['incubating','two-nests','established']){
    const d=load(readFileSync(new URL('./fixtures/saves/'+file+'.json',import.meta.url),'utf8'))
    for(const s of [d.s,...d.realm.nodes.map(n=>n.sim).filter(Boolean)]){
      for(const a of s.ants)assert.equal(batchHistory(s,a),undefined)
      if(s.incubation)assert.equal(batchHistory(s,s.incubation.first),undefined)
    }
  }
  for(const key of ['born','nurses','brood']){
    const {s,a}=emerge()
    delete a.career[key]
    assert.equal(batchHistory(s,a),undefined)
  }
  for(const change of [{batch:0},{batch:4},{batch:3,sugar:false},{at:null},{at:NaN},{fed:false},{protein:false}]){
    const {s,a}=emerge()
    Object.assign(s.firstClutch,change)
    assert.equal(batchHistory(s,a),undefined)
  }
})
