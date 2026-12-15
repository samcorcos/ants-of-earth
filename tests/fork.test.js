import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {openingFork,farSweet} from '../src/border.js'
import {handoffMessage} from '../src/handoff.js'
import {opening} from './fork-run.js'

test('the opening plume gives only a bearing and disappears after a delivery',()=>{
  for(const mode of ['oak','lean','crossing','natoma']){
    const s=createGame(42,mode)
    campaign(s)
    const a=s.ants[0],f=s.foods[17]
    assert.equal(!!openingFork(s,a),mode==='oak')
    assert.equal(!!farSweet(s,f,a),mode==='oak')
    if(mode==='oak'){
      assert.equal(f.seen,false)
      assert.equal(s.border.marks,0)
      assert.ok(!s.rival.seen)
      assert.ok(!farSweet(s,s.foods[0],a))
      s.stats.delivered++
      assert.ok(!farSweet(s,f,a))
    }
  }
})

test('a single far meal changes worker 02’s actual first load after delegation',()=>{
  const {s,result}=opening(42,true,'flight',194)
  const {result:near}=opening(42,false,'flight',194)
  assert.ok(result.first>near.first)
  const a=s.ants.find(b=>!b.rival&&b.number===2)
  assert.equal(a.load,'sugar')
  assert.equal(a.source,s.border.food)
  assert.match(handoffMessage(s,a,{}),/Worker 01/)
  assert.ok(!openingFork(s,a))
})
