// node tests/arrival-meals.js DIR [sun|shade] after first-invitation.js DIR both.
// Compare arriving with protein and receiving a larger batch with none.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order,workers,launch,blocked} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,only]=process.argv
const at=s=>Math.round(s.time*10)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.stats.delivered,s.stats.lost]

for(const family of only?[only]:['sun','shade'])for(const plan of ['both','light-both','later']){
  const name=family+'-'+plan+'-3'
  const w=restore(readFileSync(join(dir,'invited-'+name+'.json')))
  const n=site(w),s=n.sim,oak=site(w,'home')
  const batch=s.brood.filter(b=>b.stage==='egg')
  assert.equal(s.tick,140*30+1)
  assert.equal(batch.length,s.firstClutch.batch)
  assert.equal(s.protein,plan==='later'?0:3)
  const meals=batch.map(()=>({}))
  const result={name,initial:stock(s),eggs:batch.length,meals}
  if(s.protein>=batch.length)result.enough=at(s)
  assert.match(order(w,'delegate',n.id),/care stays on/)
  assert.ok(!s.ants[0].auto)
  command(s,{type:'auto'})
  assert.ok(s.ants[0].auto)
  while(s.tick<275*30+1){
    run(w,1/30)
    assert.ok(n.sim===s&&!s.over)
    if(s.tick===194*30)result.beforeHatch=stock(s)
    if(!s.sugar)result.empty??=at(s)
    if(!result.enough&&s.protein>=batch.length)result.enough=at(s)
    for(const [i,b] of batch.entries()){
      const meal=meals[i]
      if(b.stage==='larva')meal.hatch??=at(s)
      if(!b.nurses?.length||meal.at)continue
      const number=b.nurses[0].number
      const carer=s.ants.find(a=>!a.rival&&a.number===number)
      assert.ok(carer)
      Object.assign(meal,{at:at(s),number,oak:carer.career?.originNumber})
    }
    if(!result.creek&&workers(s)>=6&&!blocked(w,site(w,'creek'))){
      const copy=structuredClone(w)
      assert.match(launch(copy,'creek',1),/Queen in flight/)
      result.creek=[at(s),site(copy).sim.sugar]
    }
  }
  result.last=stock(s)
  result.home=stock(oak.sim)
  result.waiting=batch.filter(b=>b.stage==='larva').length
  assert.equal(meals.filter(m=>m.at).length+result.waiting,batch.length)
  snapshot(w,'meals-'+name,dir)
  console.log(JSON.stringify(result))
}
