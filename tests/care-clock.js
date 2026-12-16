// node tests/care-clock.js DIR after tests/release-queen.js DIR --prepare
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order} from '../src/campaign.js'
import {queenOrder} from '../src/queens.js'
import {restore,run} from './cultivar-run.js'

const raw=readFileSync(join(process.argv[2],'queen-choice.json'))
function compare(change){
  const w=restore(raw),s=site(w,'house').sim
  queenOrder(w,'frugal')
  assert.equal(w.tick,2200*30)
  if(change){
    for(const id of ['house','home'])assert.match(order(w,'steward',id),/Following/)
    assert.equal(w.active,'home')
  }
  const history=[]
  for(let t=2200;t<=3000;t++){
    if(t>2200)run(w,1)
    if(t===2201)order(w,'plan','home')
    const {age,exposure,swept}=s.ecology
    const c=s.care
    const sample=[t,s.sugar,s.stats.delivered,age,exposure,swept,c.next,c.searchAt,c.history[0]]
    history.push(sample)
    if([2200,2201,2525,2530,3000].includes(t))
      console.log(change?'Both switches':'Unchanged',JSON.stringify(sample))
  }
  return {s,history}
}
const a=compare(false),b=compare(true)
assert.ok(a.history.some(sample=>sample[8]?.text.includes('scouting')))
for(const [index,sample] of a.history.entries())assert.deepEqual(b.history[index],sample)
assert.deepEqual(b.s,a.s)
