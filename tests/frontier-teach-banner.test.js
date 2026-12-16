import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,snapshot,register} from '../server/region.js'
import {firstTrip} from '../src/frontier-flight.js'

function opening(){
  const w=createRegion(42),p=register(w),to=6
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  const order=(action,params={})=>apply(w,p,{type:'forage',to,action,...params})
  const state=()=>snapshot(w,p,0)
  const text=t=>{
    advance(w,t-w.tick)
    const {field,nodes,tick}=state()
    return firstTrip(field.workers[1],field,nodes.find(n=>n.id===to).guard,tick)
  }
  const walk=i=>{
    const {x,y}=state().field.crops[i]
    order('move',{x,y})
  }
  return {text,walk,order,state}
}

test('opening seed trip names the control before pickup and explains both waiting states',()=>{
  const {text,walk,order}=opening()
  assert.match(text(0),/First delivery.*Click Seed.*split fig.*own.*Teach trail/)
  walk(2)
  assert.match(text(2),/after pickup/)
  assert.match(text(4),/home on her own/)
  assert.match(text(14),/Delivered 1 load.*Teach trail.*right seed site/)
  order('teach')
  assert.match(text(14),/crew knows.*sixth guard/)
  assert.match(text(15),/Food returns in 18s/)
})

test('a flooded second trip still teaches the previous successful seed trail',()=>{
  const {text,walk,order,state}=opening()
  walk(2)
  text(65)
  walk(0)
  assert.match(text(69),/returning empty/)
  assert.match(text(72),/last successful path to the right seed site/)
  assert.match(state().field.workers[1].report,/Water broke/)
  order('teach')
  assert.match(text(84),/crew knows.*right seed site/)
  assert.equal(state().field.workers[1].route.at(-1).x,760)
})

test('a main crop can be taught without reserving food',()=>{
  const {text,walk,order}=opening()
  walk(0)
  assert.match(text(19),/split fig.*Reserving a fig is optional/)
  order('teach',{plan:'crop'})
  assert.match(text(20),/crew knows.*split fig/)
})

test('a successful defense with no guards does not promise a working shift',()=>{
  const {walk,text,state}=opening()
  walk(2)
  text(14)
  const {field,tick}=state()
  const worker=field.workers[1]
  for(const auto of [false,true]){
    const hint=firstTrip({...worker,auto},field,0,tick)
    assert.match(hint,/sixth guard.*0 here now/)
    assert.doesNotMatch(hint,/Five.*home/)
  }
})

test('a manual recall ends when she arrives and a grounded shift can stop in place',()=>{
  const {walk,order,text,state}=opening()
  const report=()=>state().field.workers[1].report
  walk(2)
  text(2)
  order('home')
  assert.equal(report(),'Returning to guard duty.')
  text(8)
  assert.equal(report(),'Back at the gate.')
  walk(2)
  text(22)
  order('teach')
  order('home')
  assert.equal(report(),'At the gate.')
})
