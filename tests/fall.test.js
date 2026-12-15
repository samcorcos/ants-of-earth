import test from 'node:test'
import assert from 'node:assert/strict'
import {fallRecord,finalReport} from '../src/fall.js'

test('a branch can run out of workers with food left and young still developing',()=>{
  const n={owner:'kin',sim:{events:[{text:'Worker lost · overwhelmed by rivals'},{text:'Colony lost · old age'}],
    stats:{lost:11,delivered:120,fed:12},sugar:27,protein:0,larvae:3,pupae:3}}
  const fall=fallRecord({time:222},n)
  n.sim.sugar=0
  const html=finalReport({fall})
  assert.match(html,/Independent nest/)
  assert.match(html,/old age/)
  assert.match(html,/27 sugar/)
  assert.match(html,/still developing/)
  assert.match(html,/1 death in/)
  assert.doesNotMatch(html,/recallFall/)
})
test('the last recorded trip belongs to the lost settlement even when worker numbers repeat',()=>{
  const row={id:'forest',seed:22,fall:{sugar:0,protein:0,larvae:0,pupae:0,losses:20,fights:4,delivered:401,fed:18,reason:'sugar exhausted'},
    node:{memories:[{worker:8,seed:22,path:[{}]},{worker:1,seed:32,path:[{}]}]}}
  assert.match(finalReport(row),/recallFall:forest:22">Last recorded trip · Worker 8/)
  row.node.memories.shift()
  assert.doesNotMatch(finalReport(row),/recallFall/)
  assert.equal(finalReport({}),'')
})
