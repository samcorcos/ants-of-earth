import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worker} from '../src/sim.js'
import {site} from '../src/campaign.js'
import view from '../src/mechanics/border.view.js'
import {passText,plumReport,borderCard,trailPermit} from '../src/border.js'
import {start} from './border-run.js'

test('a young colony sees the price on its first plum and an actionable next step on three returned marks',()=>{
  const w=start(),s=site(w).sim
  const b=s.border,f=s.foods[b.food]
  f.seen=true
  assert.match(view.carried(s,{source:b.food,load:'sugar',inside:true})[1],/3 marks, 4 workers, 10 sugar and 2 protein/)
  b.view={at:0,marks:1}
  assert.match(plumReport(s).next,/4 workers/)
  b.ours={at:0,strength:3}
  b.review=0
  assert.equal(trailPermit(w),false)
  assert.match(passText(s),/Brood/)
  assert.equal(view.fieldOrder(s,'pass').action,'stores')
  s.rooms=1
  assert.match(passText(s),/Orders/)
  assert.equal(view.fieldOrder(s,'pass').action,'orders')
  assert.match(borderCard(s),/Find protein/)
  s.protein=2
  assert.match(borderCard(s),/Feed a larva/)
  for(let i=0;i<3;i++)worker(s)
  s.sugar=10
  assert.equal(trailPermit(w),true)
  assert.equal(passText(s),'Review Pantry flight')
  assert.equal(view.fieldOrder(s,'pass').action,'site:house')
  assert.match(borderCard(s),/Review flight/)
  b.done=true
  assert.equal(passText(s),undefined)
  assert.equal(view.fieldOrder(s,'pass'),undefined)
})
