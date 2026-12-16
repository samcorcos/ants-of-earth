import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,advance} from '../server/region.js'

const copy=w=>JSON.parse(JSON.stringify(w))
const claims=(w,id)=>w.routes.filter(r=>r.owner===id&&r.type==='claim').map(r=>[r.from,r.to])

test('tied trails preserve first encounter, then rivals pool only their own current origins',()=>{
  // Seed 42 naturally offers colony 6 sites 31 and 30 at equal score.
  // It takes 31 first, then uses it twice against 30. A rival can
  // take 30 from two other gates before the original colony returns.
  const w=createRegion(42)
  advance(w,90)
  assert.deepEqual(claims(w,6),[[35,31]])
  advance(w,120)
  assert.deepEqual(claims(w,6),[[31,30],[31,30]])
  advance(w,30)
  assert.equal(w.nodes[29].owner,6)
  assert.deepEqual(claims(w,5),[[26,30],[29,30]])
  advance(w,30)
  assert.equal(w.nodes[29].owner,5)
  assert.deepEqual(claims(w,6),[[31,30],[35,30]])

  const one=createRegion(42)
  advance(one,w.tick)
  let split=createRegion(42)
  while(split.tick<w.tick) {
    advance(split,30)
    split=copy(split)
  }
  assert.deepEqual(copy(one),split)
  assert.deepEqual(copy(w),split)
})
