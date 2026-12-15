import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createGame,step,command} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {handler} from '../src/mechanics/index.js'
import {mechanicKey,mechanicHint} from '../src/mechanics/view.js'

// SHA-256 of the full serialized state under the original direct wiring,
// including worker paths, timing, event order, RNG and the shared pantry.
const caught='27adf5cc5fcc4e36234d1baf3a7410be4345c5ee1bf60b64ebc6a89184204e86'
const missed='b3b7cf21b3b530edb9da453bafd2e26c3dd471f60ca304c6d27618bc04a5c29e'
function replay(s,first,pursue){
  for(let t=first;t<2700;t++){
    if(t===0||t===90&&pursue)command(s,{type:'flush'})
    step(s)
    tickHabitat(s)
  }
  return createHash('sha256').update(JSON.stringify(s)).digest('hex')
}
test('registered commands and steps replay the direct coastal chase and escape',()=>{
  for(const pursue of [true,false]){
    const s=createGame(42)
    assert.equal(handler(s,'flush'),undefined)
    assert.equal(mechanicKey(s,s.ants[0],'l'),undefined)
    s.sugar=12
    prepareHabitat(s,'coast')
    assert.equal(mechanicKey(s,s.ants[0],'l'),'flush')
    assert.equal(replay(s,0,pursue),pursue?caught:missed)
  }
})
test('pre-registry midair save keeps the key, prompt and exact outcome',()=>{
  const {s}=JSON.parse(readFileSync(new URL('fixtures/hopper-v1.json',import.meta.url)))
  assert.equal(mechanicHint(s,s.ants[0])[0],'It jumped!')
  assert.equal(mechanicKey(s,s.ants[0],'l'),'flush')
  assert.equal(replay(s,90,true),caught)
})

test('forest pull, interruption, save and regrip replay the original vent timing',()=>{
  let s=createGame(42)
  s.sugar=9
  s.protein=2
  prepareHabitat(s,'forest')
  for(let t=0;t<2700;t++){
    if(t===1500||t===1860){
      assert.equal(mechanicKey(s,s.ants[0],'l'),'litter')
      command(s,{type:'litter'})
    }
    if(t===1710)command(s,{type:'cancel'})
    if(t===1800)s=JSON.parse(JSON.stringify(s))
    step(s)
    tickHabitat(s)
  }
  assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
    'a84d704801fa79c1e161f5506ba7fef88e778c94228535b01a58b0767e0f40bb')
})
