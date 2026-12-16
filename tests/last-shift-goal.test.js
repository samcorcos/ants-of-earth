import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {lastShift,lastShiftGoal} from '../src/last-shift.js'

test('a mastered garden still leads to the same live relief decision as Alerts',()=>{
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/rose.json.gz',import.meta.url))))
  const n=w.nodes.find(n=>n.id==='garden')
  n.sim=s
  assert.equal(s.ecology.success,true)
  const [title,hint,action]=lastShiftGoal(w,n)
  assert.equal(title,'2 workers aging')
  assert.match(hint,/5 larvae · no protein/)
  assert.ok(hint.includes(lastShift(w,n).status))
  assert.match(lastShift(w,n,true).actions,/digRoom:garden/)
  assert.equal(action,'distress')
  s.incoming=1
  assert.equal(lastShiftGoal(w,n),undefined)
  s.incoming=0
  n.owner='kin'
  assert.equal(lastShiftGoal(w,n),undefined)
})
