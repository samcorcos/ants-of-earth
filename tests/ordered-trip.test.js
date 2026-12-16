import test from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {ordersHTML} from '../src/orders.js'
import {lessonData,swapAndServe,toTime} from './meal-school.js'

test('Send me queues a single trip after unloading and protects existing work',()=>{
  const d=lessonData(swapAndServe(42)),{s}=d,a=s.ants[0],moth=s.foods[1]
  toTime(d,()=>a.load==='sugar'&&!a.inside&&a.haul?.loads)
  const panel=()=>ordersHTML(s,(key,label)=>label,{workers:false})
  const send=()=>command(s,{type:'move',x:moth.x,y:moth.y,scentId:moth.id,repeat:false,queue:true})
  assert.ok(moth.seen&&moth.amount)
  assert.match(panel(),/Use Send me for one trip after unloading/)
  const copy=structuredClone(d)
  copy.s.ants[0].haul.digOnce=true
  assert.match(ordersHTML(copy.s,(key,label)=>label,{workers:false}),/Finish the queued job first/)
  command(copy.s,{type:'move',x:moth.x,y:moth.y,scentId:moth.id,repeat:false,queue:true})
  assert.ok(!copy.s.ants[0].afterDrop)
  send()
  assert.equal(a.afterDrop.repeat,false)
  assert.equal(a.load,'sugar')
  assert.match(panel(),/replace the next trip/)
  toTime(d,()=>a.load==='protein')
  assert.equal(a.source,moth.id)
  assert.ok(!a.haul)
})
