import {test} from 'node:test'
import assert from 'node:assert/strict'
import {departure,options} from '../src/frontier-flight.js'
import {createRegion,register,snapshot,apply} from '../server/region.js'
import {nextLesson} from '../src/founding-plan.js'

function local(){
  return {species:'seed',nodes:[{id:'home',sim:{history:{firsts:{store:{time:72.5,text:'private'}}},location:'private',sugar:222}}]}
}

test('a local pantry delivery offers a flight and carries no personal data',()=>{
  const w=local(),s=w.nodes[0].sim
  assert.deepEqual(departure(w),{minute:'1:12',summer:false,species:'seed',label:'Red harvester'})
  s.over=true
  assert.equal(departure(w),null)
  s.over=false
  delete s.history.firsts.store
  assert.equal(departure(w),null)
})

function colony(w){
  const p=register(w)
  const f=departure(local())
  for(let t=0;t<=6;t++)apply(w,p,nextLesson(f,{...p,orderKey:'test'},t))
  return p
}

test('racing founders lose no stock, and can inspect another worker ground without leaking a rival trail',()=>{
  const w=createRegion(),a=colony(w),b=colony(w)
  const menu=(r)=>options(snapshot(w,b,r)).map(x=>x.n)
  assert.equal(menu(0)[0].id,6)
  apply(w,a,{type:'found',to:6})
  apply(w,a,{type:'forage',to:6,action:'move',x:760,y:85})
  assert.throws(()=>apply(w,b,{type:'found',to:6}),/occupied/)
  assert.equal(b.stock,20)
  assert.equal(menu(0)[0].id,5)
  assert.equal(snapshot(w,b,0).field,undefined)
  const port=menu(4)[0]
  assert.equal(port.patch,'shore')
  apply(w,b,{type:'found',to:port.id})
  assert.equal(b.stock,12)
  assert.ok(snapshot(w,b,4).shore.sites.includes(port.id))
  assert.equal(snapshot(w,a,4).shore,undefined)
})
