import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,worker} from '../src/sim.js'
import {cohortHTML,cohortOrder,succeedWorker} from '../src/cohorts.js'

function vacancy(){
  const s=createGame(42)
  s.ants[0].auto=true
  const helper=worker(s)
  Object.assign(helper,{role:'carrier',origin:'Rose Garden'})
  s.vacancies=['carrier']
  s.ageLosses=1
  return {s,helper}
}
function next(s){
  const born=worker(s)
  succeedWorker(s,born)
  return born.role
}

test('a living Auto carrier from Rose covers a retirement at Oak',()=>{
  const {s}=vacancy(),before=structuredClone(s)
  const panel=cohortHTML(s)
  assert.match(panel,/Worker 02 covers Carrier. If staffing holds, the next worker starts as General/)
  assert.doesNotMatch(panel,/Open posts/)
  assert.deepEqual(s,before)
  assert.equal(next(s),'general')
  assert.deepEqual(s.vacancies,[])
})

test('taking over the remaining carrier reopens the job until the next birth',()=>{
  const {s,helper}=vacancy()
  assert.match(cohortHTML(s),/covers Carrier/)
  helper.auto=false
  assert.match(cohortHTML(s),/Open posts · Carrier/)
  assert.match(cohortHTML(s),/next worker starts as Carrier/)
  assert.equal(next(s),'carrier')
})

test('the next specialist must still leave the colony able to forage and nurse',()=>{
  const {s,helper}=vacancy()
  s.ants[0].auto=false
  s.vacancies.push('guard','nurse')
  const panel=cohortHTML(s)
  assert.match(panel,/Open posts · Guard, Nurse/)
  assert.match(panel,/Worker 02 covers Carrier. If staffing holds, the next worker starts as Nurse/)
  assert.equal(next(s),'nurse')
  assert.deepEqual(s.vacancies,['guard'])
  helper.auto=false
  assert.match(cohortHTML(s),/next worker starts as General/)
  assert.equal(next(s),'general')
  assert.match(cohortHTML(s),/next worker starts as Guard/)
  cohortOrder(s,'general')
  assert.doesNotMatch(cohortHTML(s),/Open posts|next worker starts/)
  assert.equal(next(s),'general')
})
