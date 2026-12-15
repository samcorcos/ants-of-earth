import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,advance,mission,ours,site} from '../src/campaign.js'
import {createGame,worker,step} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {choosePath} from '../src/paths.js'
import {missionsHTML} from '../src/expedition.js'
import {endingOrder,endingStep} from '../src/endings.js'

const reload=w=>JSON.parse(JSON.stringify(w))
const chapter=w=>mission(w)[7]
const history=w=>missionsHTML(w).split('class="milestone"').slice(1)

// Isolate the campaign boundary: the other eight goals are already banked.
// Branch-specific tests cover the actions that produce each local record.
function ready(species){
  const w=campaign(createGame(42),species)
  // The bloom finale also needs dry and wet gardens.
  for(const id of species==='fungus'?['garden','house','creek']:['garden']){
    const n=site(w,id),sim=campaign(createGame(42+n.index),species).nodes[0].sim
    prepareHabitat(sim,id)
    Object.assign(n,{owner:'us',sim,born:0})
  }
  for(const n of ours(w)){
    worker(n.sim)
    n.sim.sugar=24
    n.defense=3
    Object.assign(n.sim.lineage.economy,{reserve:12,garden:10})
  }
  for(const [id] of mission(w))if(id!=='legacy')w.achieved[id]=true
  return w
}
function second(w){
  for(let i=0;i<30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
function evidence(w){
  const {started,id}=w.path
  for(const {sim:s} of ours(w)){
    if(id==='trunk')s.trailPractice={started,story:'Worker 1 returned twice'}
    if(id==='stem')s.woodProof={started,id,text:'A pair retreated'}
    if(id==='keepers')s.lineage.economy.keptBy={started,number:1}
    if(id==='terrace')Object.assign(s.lineage.economy,{trainingStarted:started,intact:true,terrace:[1,2]})
  }
}

test('a lone worker cannot opt in, including a saved game with no practice fields',()=>{
  const w=reload(campaign(createGame(42),'seed'))
  choosePath(w,'keepers')
  assert.equal(w.path,undefined)
  assert.doesNotMatch(missionsHTML(w),/data-act="path:/)
  worker(site(w).sim)
  choosePath(w,'trunk')
  assert.equal(w.path,undefined)
  assert.match(missionsHTML(w),/data-act="path:keepers"/)
})

for(const [species,first,other,metric,trial] of [
  ['trail','trunk','mesh','runs','roads'],
  ['guard','stem','traveling','escorts','escort'],
  ['seed','keepers','runners','grain','sow'],
  ['fungus','terrace','cuttings','harvest','garden']
]){
  test(species+' · choosing either practice replaces only chapter eight until released',()=>{
    const w=ready(species),before=mission(w)
    for(const id of [first,other]){
      assert.ok(missionsHTML(w).includes('data-act="path:'+id+'"'))
      choosePath(w,id)
      const goals=mission(w)
      assert.equal(goals.length,9)
      const [,title,done]=chapter(w)
      assert.equal(done,false)
      assert.equal(goals[7][0],'practice')
      assert.equal(history(w).length,9)
      assert.ok(history(w)[7].includes('<b>'+title+'</b>'))
      assert.match(history(w)[7],/CHAPTER 8/)
      assert.doesNotMatch(history(w)[7],/undefined/)
      assert.ok(ours(w).every(n=>n.sim.pathId===id&&!n.sim.pathEarned))
      goals[7]=before[7]
      assert.deepEqual(goals,before)
    }
    choosePath(w,'leave')
    assert.deepEqual(mission(w),before)
    assert.ok(ours(w).every(n=>!n.sim.pathId&&n.sim.pathStarted==null))
  })

  test(species+' · an old achievement cannot bypass training, but withdrawing restores it',()=>{
    const w=ready(species)
    w.achieved.legacy=true
    choosePath(w,first)
    evidence(w)
    choosePath(w,other)
    choosePath(w,first) // switching while paused must discard old proof
    second(w)
    assert.ok(!w.qualified)
    assert.ok(!w.achieved.practice)
    endingOrder(w,trial)
    assert.equal(w.finale,undefined)
    choosePath(w,'leave')
    second(w)
    assert.ok(w.qualified)
    assert.equal(chapter(w)[0],'legacy')
  })

  test(species+' · learned practice qualifies without the ordinary score and permits a saved trial win',()=>{
    let w=ready(species)
    choosePath(w,first)
    evidence(w)
    w=reload(w)
    second(w)
    assert.ok(w.qualified&&w.achieved.practice&&!w.achieved.legacy)
    assert.ok(!w.won&&!w.finale)
    assert.match(history(w)[7],/✓ COMPLETE/)
    assert.ok(ours(w).every(n=>n.sim.pathEarned))
    choosePath(w,'leave')
    choosePath(w,other)
    assert.equal(w.path.id,first)
    assert.doesNotMatch(missionsHTML(w),/data-act="path:/)
    endingOrder(w,trial)
    assert.equal(w.finale.status,'running')
    w=reload(w)
    for(const n of ours(w))n.sim.lineage.economy[metric]+=4
    for(let i=0;i<120;i++){
      w.tick+=30
      endingStep(w)
    }
    assert.equal(w.won,true)
    assert.match(missionsHTML(reload(w)),/VICTORY/)
  })

  test(species+' · optional training preserves the original nine completed chapters on older saves',()=>{
    let w=ready(species)
    site(w).sim.lineage.economy[metric]=24
    second(w)
    assert.ok(w.qualified&&w.achieved.legacy&&!w.path)
    w=reload(w)
    const old=chapter(w)
    choosePath(w,first)
    assert.deepEqual(chapter(w),old)
    assert.match(missionsHTML(w),/OPTIONAL PRACTICE/)
    assert.equal(history(w).filter(h=>h.includes('✓ COMPLETE')).length,9)
    endingOrder(w,trial)
    assert.equal(w.finale.status,'running')
    evidence(w)
    second(w)
    assert.ok(w.path.completed)
    assert.equal(chapter(w)[0],'legacy')
    assert.equal(w.finale.status,'running')
    assert.equal(history(reload(w)).filter(h=>h.includes('✓ COMPLETE')).length,9)
  })
}
