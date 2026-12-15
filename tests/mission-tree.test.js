import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {adaptationProof} from '../src/adaptation.js'
import {missionsHTML} from '../src/expedition.js'

test('the wet and dry chapter links to a playable daughter, then retains the actual historical proof',()=>{
  const w=campaign(createGame(42))
  for(const id of ['garden','house']){
    const n=site(w,id)
    const s=site(campaign(createGame(50+n.index))).sim
    s.habitat=n.id
    s.lineage.genes.climate=n.id==='garden'?-.7:.7
    s.lineage.generation=1
    s.protein=2
    for(let i=0;i<5;i++)worker(s)
    Object.assign(n,{owner:id==='house'?'us':'kin',sim:s})
  }
  const loaded=structuredClone(w)
  const before=missionsHTML(w)
  assert.deepEqual(w,loaded,'viewing choices cannot change the colony')
  assert.doesNotMatch(before,/data-act="familyVisit:garden"/)
  assert.match(before,/data-act="familyVisit:house"/)
  const house=site(w,'house')
  house.sim.lineage.cohort={generation:1,number:5}
  w.adaptationRecord=adaptationProof(w)
  assert.ok(w.adaptationRecord)
  w.achieved.adapt=true
  delete house.sim.lineage.cohort
  site(w,'garden').owner='red'
  const after=missionsHTML(w)
  assert.doesNotMatch(after,/data-act="familyVisit:/)
  assert.match(after,/Pantry Lane · dry .*Worker 5 emerged in generation 1/)
  assert.match(after,/Rose Garden · wet/)
  delete w.adaptationRecord
  assert.match(missionsHTML(w),/Selection recorded\./)
})
