import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,worker} from '../src/sim.js'
import {sightingGoal,sightingOrders,drawLocalWatch} from '../src/red-watch.js'
import {ordersHTML} from '../src/orders.js'

const button=(action,label)=>'<button data-act="'+action+'">'+label+'</button>'

function seen(){
  const s=createGame(42),f=s.foods[0],a=worker(s)
  f.seen=true
  Object.assign(a,{task:'forage',source:f.id,auto:true,role:'carrier',inside:false})
  s.redWatch={number:1,patch:f.name+' #1',at:s.time,x:f.x,y:f.y}
  return {s,a,f}
}

test('a worker approaching a reported patch can be inspected from Orders',()=>{
  const {s,a}=seen(),before=structuredClone(s)
  const [title,message,action]=sightingGoal(s)
  assert.equal(action,'orders')
  assert.match(title,/spotted/)
  assert.match(message,/Worker 02 is heading there.*Redirect/)
  assert.ok(message.length<140)
  assert.equal(sightingOrders(s,button).includes('inspect:'+a.id+'"'),true)
  assert.match(ordersHTML(s,button),/Inspect Worker 02/)
  assert.deepEqual(s,before)
  const plum=s.foods.find(f=>f.name==='Plum')
  plum.seen=true
  command(s,{type:'assign',id:plum.id})
  assert.notEqual(a.task,'forage')
  assert.doesNotMatch(sightingOrders(s,button),/Worker 02/)
  assert.match(sightingOrders(s,button),/90s left/)
})

test('a held route survives a rush and changes the advice even while traveling empty',()=>{
  const {s,a,f}=seen()
  a.haul={source:f.id,loads:1}
  assert.match(sightingGoal(s)[1],/Inspect her/)
  assert.match(sightingOrders(s,button),/Repeat keeps/)
  command(s,{type:'assign',id:-1})
  assert.equal(a.task,'forage')
  a.load='sugar'
  assert.doesNotMatch(sightingOrders(s,button),/Inspect Worker/)
})

test('only the visible observation and our outgoing workers inform the warning',()=>{
  const {s,a,f}=seen()
  Object.defineProperty(s.rival,'intel',{get(){throw Error('Unobserved reports')}})
  for(const b of s.ants)if(b.rival)Object.defineProperty(b,'source',{get(){throw Error('Hidden destination')}})
  for(const status of [{visiting:true},{inside:true},{task:'flee'}]){
    const before={...a}
    Object.assign(a,status)
    assert.doesNotMatch(sightingGoal(s)[1],/Worker 02/)
    Object.assign(a,before)
  }
  for(const state of [{seen:false},{amount:0},{fell:s.time+1}]){
    const before={...f}
    Object.assign(f,state)
    assert.doesNotMatch(sightingOrders(s,button),/Worker 02/)
    Object.assign(f,before)
  }
  s.redWatch.repeat=true
  assert.equal(sightingGoal(s)[2],'groupPanel')
  assert.doesNotMatch(sightingOrders(s,button),/Worker 02/)
  const arcs=[]
  const context={save(){},restore(){},beginPath(){},setLineDash(){},arc(x,y,r){arcs.push([x,y,r])},stroke(){}}
  s.time+=89
  drawLocalWatch(context,s,.2)
  assert.match(sightingOrders(s,button),/1s left/)
  s.time++
  drawLocalWatch(context,s,.2)
  assert.deepEqual(arcs,[[f.x,f.y,185]])
  assert.equal(sightingOrders(s,button),'')
  assert.equal(sightingGoal(s),undefined)
})
