import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createGame,step,worker,command} from '../src/sim.js'
import {prepareHabitat,tickHabitat,ecologyOrder,ecologyView} from '../src/ecology.js'
import {drawHabitat} from '../src/habitat-view.js'

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')

// Include transforms, drawing order, points and colors in the replay. This
// compares commands sent to the canvas, independent of the rasterizer.
function render(s){
  const calls=[]
  const ctx=new Proxy({},{
    get:(_,prop)=>(...args)=>calls.push([prop,...args]),
    set:(_,prop,value)=>{calls.push([prop,value]);return true}
  })
  drawHabitat(ctx,s,p=>({x:p.x-123,y:p.y-450}),1.2)
  return [calls.length,digest(calls)]
}

// Recorded on 4bdaa37d before registering the tide. Two workers lift a
// beetle at the water's edge, with a mid-trip reload just before high tide.
function replay(protect){
  let s=createGame(42)
  s.sugar=12
  prepareHabitat(s,'coast')
  const b=worker(s)
  b.auto=false
  const views=[]
  for(let tick=0;tick<151*30;tick++){
    if(tick===70*30){
      command(s,{type:'move',x:1300,y:1550})
      if(protect)assert.ok(ecologyOrder(s,'wall'))
    }
    if(tick===85*30){
      command(s,{type:'role',role:'carrier',id:b.id})
      command(s,{type:'food',id:2})
      command(s,{type:'help'})
    }
    if(tick===89*30)s=JSON.parse(JSON.stringify(s))
    if(tick===90*30){
      assert.equal(s.ecology.phase,'High tide')
      assert.equal(s.ecology.loss,protect?0:2)
      assert.equal(s.ants.filter(a=>!a.rival&&a.load==='protein').length,protect?2:0)
    }
    if([0,60,75,89,90,106,150].includes(tick/30))views.push([ecologyView(s),render(s)])
    step(s)
    tickHabitat(s)
  }
  assert.equal(s.ecology.success,protect)
  assert.equal(s.stats.delivered,protect?4:2)
  assert.equal(s.ecology.secured,false)
  return {state:digest(s),views:digest(views)}
}

test('tide registry preserves the original breakwater, receipt bonuses and shell wall',()=>{
  assert.deepEqual(replay(true),{
    state:'76bfd7fd2157c7d6be8667b79a929b4ad9a8203727f6fc46924f0c5e6b3be6e0',
    views:'1effbe2f43d3b8c6ab09468c2f5168e8ac2caa408df4b044e1b45641f9f68a9b'
  })
})

test('the same workers lose both loads at the unprotected shoreline',()=>{
  assert.deepEqual(replay(false),{
    state:'e834461b29618afeccba6691104be44b6d6c239dce7c516dd4f9f48a4af77449',
    views:'6463a01c73e31154d4de0e723963d2ffe0f8d9e605b4450b69a7cea916ebe310'
  })
})
