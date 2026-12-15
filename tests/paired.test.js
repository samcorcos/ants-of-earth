import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,step,createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {openingChoice,openingOrder,pairedFind,openingHTML} from '../src/opening.js'
import {recordHistory} from '../src/history.js'

function until(s,t){
  while(s.tick<t*30){
    step(s)
    recordHistory(s)
  }
}
function find(){
  const s=createGame(42)
  campaign(s)
  command(s,{type:'move',...s.foods[0]})
  until(s,5)
  command(s,{type:'food',id:0})
  until(s,211)
  const {a,fruit}=openingChoice(s)
  openingOrder(s,'scout-'+a.id+'-'+fruit.id,command)
  assert.equal(pairedFind(s),undefined)
  until(s,219)
  assert.equal(pairedFind(s).food.id,2)
  return s
}
test('a scout can bring her sister to an actual discovery without credit before delivery',()=>{
  const s=find()
  assert.match(openingHTML(s),/Lift together/)
  command(s,{type:'joinScout',id:2})
  assert.equal(s.opening.active,false)
  assert.deepEqual(s.opening.lift.back,[])
  while(s.tick<240*30&&s.opening.lift.picked==null)step(s)
  assert.ok(s.opening.lift.picked)
  recordHistory(s)
  assert.match(s.history.firsts.pair.text,/Two workers/)
  assert.deepEqual(s.opening.lift.back,[])
  const saved=JSON.parse(JSON.stringify(s))
  until(saved,250)
  assert.equal(new Set(saved.opening.lift.back).size,2)
  assert.match(openingHTML(saved),/Both loads home/)
})
test('an interrupted pair cannot claim two loads just for heading out',()=>{
  const s=find()
  command(s,{type:'joinScout',id:2})
  command(s,{type:'cancel'})
  until(s,260)
  assert.deepEqual(s.opening.lift.back,[])
  assert.equal(s.history.firsts.pair,undefined)
})
test('a declined or stale invitation preserves the extended search',()=>{
  const s=find()
  command(s,{type:'joinScout',id:5})
  assert.equal(s.opening.active,true)
  openingOrder(s,'pass',command)
  const saved=JSON.parse(JSON.stringify(s))
  command(saved,{type:'joinScout',id:2})
  assert.equal(pairedFind(saved),undefined)
  until(saved,321)
  assert.ok(saved.opening.active&&saved.opening.finds>2)
  assert.equal(saved.opening.lift,undefined)
})
test('a large worker hauling alone does not leave a false pair story',()=>{
  const s=find()
  const a=s.ants.find(a=>a.id===s.player)
  a.career.frame={size:1}
  command(s,{type:'food',id:2})
  until(s,244)
  assert.ok(s.history.firsts.soloLift)
  assert.equal(s.history.firsts.pair,undefined)
})
