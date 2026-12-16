// node tests/arrival-growth.js DIR [sun|shade] after arrival-meals.js DIR.
// Track the original brood through their first adult work.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,workers} from '../src/campaign.js'
import {batchHistory} from '../src/brood.js'
import {inspectorHTML} from '../src/roles.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,only]=process.argv
const at=s=>Math.round(s.time*10)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.stats.delivered,s.stats.lost]

function follow(name){
  const w=restore(readFileSync(join(dir,'meals-'+name+'.json')))
  const n=site(w),s=n.sim,oak=site(w,'home')
  // At 275s the next batch cannot have hatched yet. Founding brood has
  // either emerged or carries the landing flag. Verify the count too.
  assert.equal(s.tick,275*30+1)
  const batch=s.brood.filter(b=>!b.atLanding&&b.stage!=='egg')
  assert.equal(batch.length,s.firstClutch.batch)
  const sisters=batch.map(()=>({}))
  const result={name,initial:stock(s),sisters}
  while(s.tick<500*30+1){
    const issued=s.issued,brood=s.brood
    run(w,1/30)
    assert.ok(n.sim===s&&!s.over)
    if(s.issued>issued){
      const born=brood.filter(b=>b.stage==='born')
      assert.equal(born.length,s.issued-issued)
      for(const [index,b] of born.entries()){
        const item=sisters[batch.indexOf(b)]
        if(!item)continue
        const adult=s.ants.find(a=>!a.rival&&a.number===issued+index+1)
        assert.ok(adult&&!adult.origin&&adult.career.brood==='local')
        assert.deepEqual(adult.career.nurses,b.nurses)
        const story=batchHistory(s,adult)
        assert.ok(story&&inspectorHTML(s,adult,()=>'',()=>'').includes(story))
        Object.assign(item,{born:at(s),number:adult.number,size:adult.career.frame.size,nurse:b.nurses[0].number})
      }
    }
    for(const item of sisters){
      if(!item.number)continue
      const adult=s.ants.find(a=>!a.rival&&a.number===item.number)
      if(!adult){item.lost??=at(s);continue}
      item.loads=adult.career.delivered
      if(item.loads)item.firstLoad??=at(s)
      if(adult.career.fed)item.firstMeal??=at(s)
    }
    if(s.tick===446*30+1)result.at446=stock(s)
  }
  result.last=stock(s)
  result.home=stock(oak.sim)
  const again=site(restore(snapshot(w,'grown-'+name,dir))).sim
  for(const adult of again.ants.filter(a=>!a.rival))
    assert.equal(!!batchHistory(again,adult),sisters.some(item=>item.number===adult.number))
  console.log(JSON.stringify(result))
}

for(const family of only?[only]:['sun','shade'])for(const plan of ['both','light-both','later']){
  const name=family+'-'+plan+'-3'
  follow(name)
}
