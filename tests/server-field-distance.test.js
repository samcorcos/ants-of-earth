import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,snapshot,migrate} from '../server/region.js'

function founder(w,to){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  return p.id
}
const until=(w,t)=>advance(w,t-w.tick)
const save=w=>migrate(JSON.parse(JSON.stringify(w)))
const me=(w,id)=>w.players[id-1]
const view=(w,id)=>snapshot(w,me(w,id),'home')
const oak=(w,id)=>view(w,id).nodes.find(n=>n.id===1)
const grove=(w,id)=>view(w,id).grounds.find(f=>f.id===1)

test('the same fruit is contested even from a gate two steps from Oak knoll',()=>{
  for(const to of [2,9]){
    const w=createRegion(42)
    until(w,13)
    const id=founder(w,to)
    until(w,17)
    const f=grove(w,id)
    assert.equal(f.visitor,undefined)
    assert.equal(f.workers[0].leg.start,15)
    assert.equal(f.workers[0].route,undefined)
    assert.equal(oak(w,id).guard,to===2?6:undefined)
    const {x,y}=f.crops[0]
    apply(w,me(w,id),{type:'forage',action:'move',to,ground:f.id,x,y})
    assert.equal(grove(w,id).workers[f.sites.indexOf(to)].leg.end,26)
    until(w,25)
    assert.equal(grove(w,id).workers[0].load,1)
    const hot=save(w)
    until(w,42)
    until(hot,42)
    assert.deepEqual(save(w),save(hot))
    assert.equal(grove(w,id).workers[f.sites.indexOf(to)].earned,0)
    assert.equal(grove(w,id).crops[0].ready,80)
  }
})

test('beating a worker by starting earlier still earns the crop and a teachable trail',()=>{
  const w=createRegion(42)
  until(w,13)
  const id=founder(w,9)
  const f=grove(w,id),i=f.sites.indexOf(9)
  const turn={type:'forage',ground:f.id,to:9}
  apply(w,me(w,id),{...turn,action:'move',x:f.crops[0].x,y:f.crops[0].y})
  until(w,34)
  assert.equal(grove(w,id).workers[i].earned,3)
  apply(w,me(w,id),{...turn,action:'teach'})
  assert.equal(grove(save(w),id).workers[i].auto,true)
})

test('another founder cannot switch off the visible departure by arriving after harvest',()=>{
  for(const arrival of [null,13,16])for(const wait of [false,true]){
    const w=createRegion(42)
    const id=founder(w,5)
    const order=cmd=>apply(w,me(w,id),cmd)
    order({type:'policy',policy:'harvest'})
    order({type:'carrier',action:'leave',to:5,road:'root'})
    order({type:'carrier',action:'return',to:5,road:'root'})
    order({type:'forage',action:'move',to:5,x:140,y:85})
    const raid=()=>order({type:'raid',from:5,to:1})
    until(w,8)
    if(!wait)raid()
    if(arrival){
      until(w,arrival)
      founder(w,9)
    }
    until(w,17)
    assert.equal(oak(w,id).guard,wait?6:7)
    assert.equal(view(w,id).grounds,undefined)
    if(wait)raid()
    until(w,21)
    order({type:'claim',from:5,to:1})
    const cold=save(w)
    until(w,33)
    until(cold,33)
    assert.deepEqual(save(cold),save(w))
    assert.equal(oak(w,id).owner,wait?id:1)
    assert.equal(oak(w,id).guard,wait?1:0)
  }
})
