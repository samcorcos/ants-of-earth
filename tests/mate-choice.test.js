import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command,step} from '../src/sim.js'
import {campaign,site,launch} from '../src/campaign.js'
import {broodOdds,varying} from '../src/descent.js'
import {preview,chooseSire,mateHTML} from '../src/mate-choice.js'
import {soloCarrier,repeatBlock} from '../src/haul.js'
import {explain} from '../src/reasons.js'
import {ordersHTML} from '../src/orders.js'

function parent(seed=42){
  const w=campaign(createGame(seed)),s=site(w).sim
  for(let i=0;i<5;i++)worker(s)
  s.sugar=12;s.protein=4
  return w
}

test('mate odds match the actual family on the next flight including isolation and later queens',()=>{
  for(const seed of [42,17,73]){
    for(const key of ['single','light','strong','many']){
      const w=parent(seed),s=site(w).sim
      if(seed===17)s.lineage.corridor=false
      if(seed===73)s.queensSent=1
      const original=structuredClone(s)
      const odds=preview(s,key)
      assert.deepEqual(s,original)
      if(key!=='single')chooseSire(s,key,2)
      launch(w,'garden',1)
      const family=w.trips[0].lineage.family
      const actual=broodOdds(family)
      assert.equal(odds.large,Math.round(actual.large*100))
      assert.equal(odds.small,Math.round(actual.small*100))
      assert.equal(odds.loci,varying(family))
    }
  }
})

test('funding from the Atlas preserves the launch provisions and existing reservation',()=>{
  const s=site(parent()).sim
  s.protein=3
  assert.match(mateHTML(s,2),/Need 4 protein/)
  chooseSire(s,'strong',2)
  assert.equal(s.protein,3)
  assert.equal(s.lineage.investment,undefined)
  s.protein++
  chooseSire(s,'strong',2)
  chooseSire(s,'many',2)
  assert.equal(s.protein,2)
  assert.equal(s.lineage.investment,'many')
})

function crew(){
  const s=createGame(),a=s.ants[0],b=worker(s),f=s.foods[2]
  b.career.frame={size:1}
  f.seen=true
  return {s,a,b,f}
}

test('a large sister can repeat on heavy prey while the player keeps control and sets another focus',()=>{
  const {s,a,b,f}=crew()
  assert.ok(repeatBlock(s,a,f))
  assert.equal(soloCarrier(s,f),b)
  assert.match(ordersHTML(s,(key,label)=>label),/Repeat<span>Worker 02/)
  command(s,{type:'repeat',id:f.id,helper:b.id})
  assert.match(explain(s,b),/alone/)
  s.foods[0].seen=true
  command(s,{type:'assign',id:0})
  assert.equal(s.player,a.id)
  assert.equal(a.auto,false)
  assert.equal(s.focus,0)
  assert.equal(b.haul.source,f.id)
  for(let i=0;i<100*30&&!(b.career.solo>=2);i++)step(s)
  assert.equal(b.career.solo,2)
  assert.equal(b.haul.loads,2)
  assert.ok(!a.haul)
  command(s,{type:'releaseHaul',id:b.id})
  assert.ok(!b.haul)
})

test('a heavy patch distinguishes the player’s pair from the named sister who can repeat alone',()=>{
  const {s,b,f}=crew()
  const menu=()=>ordersHTML(s,(key,label)=>'<button data-act="'+key+'">'+label+'</button>')
  const row=menu()
  assert.ok(row.includes('data-act="repeat:'+f.id+':'+b.id+'"'))
  assert.match(row,/Pair for you.*Repeat<span>Worker 02.*Send me<span>Pair up/)
  command(s,{type:'switch',id:b.id})
  assert.match(menu(),/ · Solo.*Send me.*Repeat.*Once/)
  assert.doesNotMatch(menu(),/Pair for you|Repeat<span>Worker 02/)
})

test('a named assignment never commandeers another worker or a protected job',()=>{
  for(const change of [{role:'guard'},{role:'nurse'},{auto:false},{errand:'Protecting aphids'},{task:'dig'},{load:'sugar',source:0},{health:.4}]){
    const {s,b,f}=crew()
    Object.assign(b,change)
    const other=worker(s)
    other.career.frame={size:1}
    assert.equal(soloCarrier(s,f),other)
    command(s,{type:'repeat',id:f.id,helper:b.id})
    assert.ok(!b.haul&&!other.haul)
  }
})
