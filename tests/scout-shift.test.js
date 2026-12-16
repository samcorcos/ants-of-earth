import assert from 'node:assert/strict'
import test from 'node:test'
import {command,createGame,step,worker} from '../src/sim.js'
import {colonyHTML,inspectorHTML} from '../src/roles.js'

function shift(){
  const s=createGame(42),a=worker(s),other=s.ants.find(b=>!b.rival)
  Object.assign(a,{health:.14,task:'scout',reason:'Searching for fresh supplies'})
  command(s,{type:'role',id:other.id,role:'general'})
  const list=()=>colonyHTML(s,()=>'',text=>text)
  const inspect=()=>inspectorHTML(s,a,()=>'',text=>text)
  return {s,a,other,list,inspect}
}

test('the list points to an exposed scout before another rival is in sight',()=>{
  const {s,a,list,inspect}=shift()
  const before=structuredClone(s)
  assert.match(list(),/Worker 02.*14% strength/)
  assert.match(inspect(),/retreat.*Nurse/i)
  assert.deepEqual(s,before)
  command(s,{type:'role',id:a.id,role:'nurse'})
  assert.doesNotMatch(inspect(),/retreat.*Nurse/i)
  for(let tick=0;tick<900;tick++)step(s)
  assert.ok(a.inside&&a.health===1&&a.role==='nurse')
})

test('respect the last automatic forager and avoid interrupting other duties',()=>{
  const {s,a,other,inspect}=shift()
  command(s,{type:'role',id:other.id,role:'nurse'})
  assert.match(inspect(),/only automatic forager/)
  assert.doesNotMatch(inspect(),/retreat.*Nurse/i)
  for(const order of [{health:.36},{role:'guard'},{auto:false},{load:'sugar'},{inside:true},
    {errand:'marker'},{haul:{source:0}},{task:'flee'},{task:'forage'}]){
    const f=shift()
    Object.assign(f.a,order)
    assert.doesNotMatch(f.inspect(),/retreat.*Nurse/i,JSON.stringify(order))
  }
  assert.equal(a.auto,true)
})
