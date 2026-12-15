import test from 'node:test'
import assert from 'node:assert/strict'
import {pantryHTML,pantryOrder} from '../src/pantry.js'
import {site} from '../src/campaign.js'
import {reliefStep} from '../src/relief.js'

function family(){
  const nodes=['home','garden','house'].map((id,i)=>({
    id,name:id,owner:'us',sim:{seed:i,time:0,sugar:[4,13,20][i],energy:0,
      ants:Array.from({length:10},(_,id)=>({id})),lineage:{recognition:100}}
  }))
  nodes[0].sim.ants[0].load='sugar'
  nodes[2].aid='garden'
  return {nodes,active:'house',time:60,trips:[],log:[],unlocked:true}
}

test('the remote watch distinguishes local labor, dedicated aid and emergency dispatch',()=>{
  const w=family()
  const before=structuredClone(w)
  assert.match(pantryHTML(w),/home · 4 sugar · ~30s.*1 carrying.*Dedicated to garden.*Urgent first picks home/)
  assert.deepEqual(w,before)
  pantryOrder(w,'pantries:delegate:home:house')
  assert.equal(site(w,'home').delegated,'standing')
  assert.equal(site(w).aid,'garden')
  pantryOrder(w,'pantries:respond:home:house')
  assert.equal(site(w).aid,null)
  assert.equal(site(w).respond,true)
  assert.equal(w.trips.length,0)
  reliefStep(w,(w,a,n,kind,duration)=>w.trips.push({kind,from:a.id,to:n.id,duration,progress:0}))
  assert.match(pantryHTML(w),/6 from house in 25s/)
  assert.equal(site(w).sim.sugar,14)
})

test('one manual shipment, including remote donor and lowered scent yield, preserves view and policy',()=>{
  const w=family()
  w.active='garden'
  site(w,'home').sim.lineage.recognition=70
  assert.match(pantryHTML(w),/14 stay · 4 arrive/)
  pantryOrder(w,'pantries:send:home:house')
  assert.equal(w.active,'garden')
  assert.equal(site(w,'house').aid,'garden')
  assert.equal(site(w,'house').sim.sugar,14)
  assert.equal(w.trips.length,1)
  const restored=JSON.parse(JSON.stringify(w))
  assert.match(pantryHTML(restored),/4 from house in 25s/)
  assert.doesNotMatch(pantryHTML(restored),/pantries:send:home/)
  pantryOrder(restored,'pantries:send:home:house')
  assert.equal(restored.trips.length,1)
})

test('empty countdown ignores protein, interrupted shipments and spoofed donor requests',()=>{
  const w=family(),s=site(w,'home').sim
  s.sugar=0
  s.hungry=12
  w.trips.push({from:'garden',to:'home',kind:'supply',progress:0,duration:25,cargo:'protein'})
  assert.match(pantryHTML(w),/worker loss in 108s/)
  assert.doesNotMatch(pantryHTML(w),/6 from garden/)
  delete w.trips[0].cargo
  w.trips[0].interrupted='home'
  assert.doesNotMatch(pantryHTML(w),/6 from garden/)
  pantryOrder(w,'pantries:send:home:garden')
  assert.equal(w.trips.length,1)
})

test('a dry nest with no inbound food shows the loss deadline rather than another time to empty',async()=>{
  const {drawPantry}=await import('../src/pantry.js')
  const w=family(),s=site(w,'home').sim,button={}
  s.sugar=0
  s.hungry=8
  s.ants[0].load=null
  globalThis.document={getElementById:()=>button}
  try{
    drawPantry(w)
    assert.match(button.innerHTML,/Loss in 112s/)
    assert.doesNotMatch(button.innerHTML,/to empty/)
  }finally{
    delete globalThis.document
  }
})
