import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {borderCard,plumReport,stamp} from '../src/border.js'
import {ordersHTML} from '../src/orders.js'
import {start,play} from './border-run.js'

function firstTrip(id){
  const w=start(),s=site(w).sim,f=s.foods[id]
  command(s,{type:'move',x:f.x,y:f.y})
  for(let t=0;t<25&&!f.seen;t++)play(w,1)
  assert.ok(f.seen)
  command(s,{type:'food',id})
  for(let t=0;t<40&&!s.stats.delivered;t++)play(w,1)
  assert.equal(s.stats.delivered,1)
  return w
}

test('the receipt follows the first delivered fruit and a hidden enemy pickup cannot change Orders',()=>{
  const near=site(firstTrip(0)).sim
  assert.equal(plumReport(near),undefined)
  assert.equal(borderCard(near),'')
  const w=firstTrip(17),s=site(w).sim
  const orders=()=>ordersHTML(s,()=>'')
  assert.match(borderCard(s),/1\/3/)
  assert.match(orders(),/Border plum #18/)
  const report=orders()
  stamp(s,s.ants.find(a=>a.rival),s.foods[17])
  assert.equal(s.border.marks,0)
  assert.equal(orders(),report)
  s.border.hidden=true
  assert.equal(borderCard(s),'')
  assert.equal(orders(),report)
})

test('seeing three marks in the field does not unlock a flight until the carrier returns',()=>{
  const w=firstTrip(17),s=site(w).sim
  for(const n of [2,3]){
    command(s,{type:'food',id:17})
    for(let t=0;t<20&&!s.ants[0].load;t++)play(w,1)
    play(w,1)
    const r=plumReport(s)
    assert.equal(r.marks,n+'/3')
    assert.equal(r.flight,false)
    if(n===3)assert.match(r.next,/marked load home/)
    for(let t=0;t<40&&s.stats.delivered<n;t++)play(w,1)
    assert.equal(plumReport(s).flight,n===3)
  }
  assert.match(borderCard(s),/Review flight/)
  assert.match(borderCard(s),/4 workers, 10 sugar, 2 protein/)
  play(w,41)
  assert.equal(borderCard(s),'')
  assert.equal(plumReport(s).flight,true)
})
