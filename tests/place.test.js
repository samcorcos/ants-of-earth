import test from 'node:test'
import assert from 'node:assert/strict'
import {placeHTML,placeName,placeStart} from '../src/place.js'
import {createGame,command,step} from '../src/sim.js'
import {river} from '../src/locality.js'

test('starting pins use published river vertices and repeatable solo seeds',()=>{
  const html=placeHTML()
  for(const [id,label,index,seed,mode] of [
    ['bend','West Bend',8,38628406,'oak'],
    ['hook','South Hook',25,38620524,'lean'],
    ['reach','Upper Reach',44,38633778,'crossing']
  ]){
    const [x,y]=river[index]
    assert.ok(html.includes('for="place-'+id+'" style="left:'+(x-70)/32.2+'%;top:'+(y-480)/17.8+'%"'))
    assert.deepEqual(placeStart(id),{seed,mode})
    assert.equal(placeName(seed),label)
    assert.deepEqual(createGame(seed,mode),createGame(placeStart(id).seed,placeStart(id).mode))
  }
  assert.equal(placeStart('unknown'),null)
  assert.equal(placeName(42),undefined)
  for(let i=0;i<20;i++)assert.ok(placeName(placeStart('random').seed))
})

test('each opening changes conditions and supports a first delivery',()=>{
  for(const id of ['bend','hook','reach']){
    const {seed,mode}=placeStart(id)
    const s=createGame(seed,mode),fruit=s.foods[0]
    if(id==='bend')assert.equal(fruit.amount,12)
    if(id==='hook'){
      assert.equal(s.sugar,2)
      assert.equal(fruit.amount,2)
      assert.ok(fruit.x<s.home.x)
    }
    if(id==='reach'){
      assert.ok(s.rival.x<createGame().rival.x)
      assert.equal(s.foods[6].amount,38)
    }
    command(s,{type:'move',x:fruit.x,y:fruit.y})
    for(let i=0;i<450&&!fruit.seen;i++)step(s)
    assert.ok(fruit.seen)
    command(s,{type:'food',id:0})
    for(let i=0;i<1800&&!s.stats.delivered;i++)step(s)
    assert.equal(s.stats.delivered,1)
    assert.ok(s.time<120)
  }
})
