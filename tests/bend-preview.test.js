import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {route} from '../src/terrain.js'
import {deck,ledge,prepareSunrise} from '../src/sunrise.js'
import {bendPreview} from '../src/flood-walk.js'

// Isolate a loaded worker at the same point where the earned campaign
// crosses the centerline. Vary only the clock, body size or chosen door.
function crossing(age,small,east){
  const s=createGame(42)
  prepareHabitat(s,'creek')
  prepareSunrise(s)
  s.sugar=10
  s.time=age
  s.tick=Math.round(age*30)
  s.ecology.age=Math.floor(age)
  s.ecology.fraction=age%1
  const a=s.ants[0]
  s.ants=[a]
  s.foods[12].seen=true
  if(small)a.career.frame={size:-1}
  if(east)s.shaft={x:s.home.x+360,y:s.home.y+40}
  const target=s.shaft||s.home
  Object.assign(a,{x:deck[0].x,y:1113.2333333333,task:'home',job:'deposit',auto:false,
    inside:false,target,source:12,load:'sugar'})
  a.path=route(s,a,deck[0]).concat(route(s,deck[0],target))
  return {s,a}
}

const near={x:deck[0].x-16,y:1095},far={x:deck[0].x,y:953}

test('a visible marker on the deck can expose the rest of the return',()=>{
  const {s,a}=crossing(122.9)
  const old=JSON.stringify(s)
  assert.ok(ledge(near)&&ledge(far))
  const short=bendPreview(s,a,near)
  assert.equal(short.detail,'Keep ~32s · Right-click flood risk ~1s')
  assert.ok(short.keep.ledge&&!short.keep.risk&&short.bend.risk)
  assert.equal(bendPreview(s,a,far).detail,'Keep ~32s · Right-click ~30s')
  assert.equal(JSON.stringify(s),old)
  for(const patch of [{inside:true},{errand:{}},{task:'flee'},{load:null},{grip:true},{path:[]}]){
    assert.equal(bendPreview(s,{...a,...patch},near),undefined)
  }
  s.satellite={outer:a.id}
  assert.equal(bendPreview(s,a,near),undefined)
  delete s.satellite
  s.sunrise=false
  assert.equal(bendPreview(s,a,near),undefined)
})

test('the first flood sample can favor a faster or a slower carrier',()=>{
  // On the rise, the smaller frame is still in the channel at 100 s.
  // As the flood recedes, she reaches it only after the 149 s sample.
  for(const [age,loses] of [[96.7,[false,true]],[148.1,[true,false]]]){
    for(const small of [false,true]){
      const {s,a}=crossing(age,small)
      assert.equal(!!bendPreview(s,a,near).bend.risk,loses[Number(small)])
    }
  }
})

test('the projected bends agree with actual mid-trip orders either side of rising and falling water',()=>{
  for(const age of [96.7,98.3,148.1,148.4,389.5])for(const small of [false,true]){
    for(const marker of [near,far,null]){
      const {s,a}=crossing(age,small,age>148)
      const current=bendPreview(s,a,marker||near)
      const predicted=marker?current.bend:current.keep
      if(marker)command(s,{type:'bend',...marker})
      while(a.load&&s.time-age<90){step(s);tickHabitat(s)}
      const why=[age,small,marker?.y,s.time-age,predicted.risk?.in??predicted.seconds].join(' ')
      assert.equal(a.load,null,why)
      assert.equal(a.career.delivered,predicted.risk?0:1,why)
      assert.ok(Math.abs(s.time-age-(predicted.risk?.in??predicted.seconds))<.6,why)
    }
  }
})
