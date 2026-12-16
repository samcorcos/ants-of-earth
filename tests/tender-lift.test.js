import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command,createGame,worker} from '../src/sim.js'
import {openingOrder} from '../src/opening.js'
import {autoForager} from '../src/staffing.js'
import {flight} from './rose-trace.js'
import {run} from './scout-agreement.js'

test('a tender cannot be counted as the second worker for a distant beetle',()=>{
  const start=flight(),s=site(start).sim,f=s.foods[2]
  // Walk the first worker off the stem to discover a heavy food source.
  // 02 tends the aphids while 03 and 04 are on nurse duty.
  command(s,{type:'move',x:f.x+99,y:f.y+6})
  run(start,19)
  assert.ok(f.seen&&f.heavy)
  for(const change of ['none','focus','release','carrier']){
    const w=structuredClone(start),s=site(w).sim,[a,b,c]=s.ants.filter(a=>!a.rival)
    assert.equal(s.ecology.staff,b.id)
    if(change==='release')ecologyOrder(s,'policy')
    if(change==='carrier')command(s,{type:'role',id:c.id,role:'carrier'})
    command(s,{type:'auto'})
    const free=s.ants.filter(b=>!b.rival&&autoForager(b))
    if(change==='focus'){
      command(s,{type:'assign',id:f.id})
      assert.match(s.message,/Beetles take two/)
    }
    run(w,1)
    if(change==='release'||change==='carrier'){
      assert.equal(free.length,2)
      assert.equal(a.source,f.id)
      run(w,26)
      assert.ok(s.stats.delivered>=2)
      assert.ok(s.foods[f.id].amount<=f.amount-2)
    }else{
      assert.equal(free.length,1)
      assert.notEqual(a.source,f.id)
      run(w,8)
      assert.ok(!(s.foods[f.id].alarm>s.time))
      assert.equal(s.ecology.staff,b.id)
    }
  }
})

test('a fruit shift cannot promise a second pair of jaws until an explicit Focus releases her',()=>{
  for(const variant of ['free','shift','focus']){
    const s=createGame(42),w=campaign(s),a=s.ants[0],b=worker(s),f=s.foods[2]
    s.foods[0].seen=f.seen=true
    if(variant!=='free')openingOrder(s,'carrier-'+b.id+'-0',command)
    command(s,{type:'auto'})
    if(variant==='focus')command(s,{type:'assign',id:f.id})
    run(w,12)
    assert.ok(!(f.alarm>s.time))
    if(variant==='shift'){
      assert.ok(s.opening.active)
      assert.equal(b.source,0)
      assert.equal(f.amount,f.max)
      assert.notEqual(a.task,'waiting')
    }else{
      assert.ok(!s.opening?.active)
      assert.equal(f.amount,f.max-2)
      assert.equal(a.load,'protein')
      assert.equal(b.load,'protein')
    }
  }
})
