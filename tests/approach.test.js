import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {atFood,pickupGoal,clearWorkerLabel} from '../src/approach.js'
import {nestTargets,nestClick} from '../src/nest.js'

test('the E hint and a single mouse pickup use the same observed patch and reach',()=>{
  const s=createGame(42),a=s.ants[0],f=s.foods[0]
  campaign(s)
  Object.assign(a,{x:f.x+79.99,y:f.y,task:'drive'})
  assert.equal(atFood(s,a),undefined)
  f.seen=true
  assert.equal(atFood(s,a),f)
  assert.equal(pickupGoal(s,a)[2],'pickupOnce:0')
  assert.match(pickupGoal(s,a)[1],/one load of sugar/)
  for(const patch of [{x:f.x+80},{load:'sugar'},{inside:true}]){
    assert.equal(atFood(s,{...a,...patch}),undefined)
    assert.equal(pickupGoal(s,{...a,...patch}),undefined)
  }
  for(const patch of [{auto:true},{afterDrop:{type:'feed'}},{task:'dig'},{task:'forage'}])
    assert.equal(pickupGoal(s,{...a,...patch}),undefined)
  f.heavy=true
  assert.equal(pickupGoal(s,a),undefined)
})

test('a worker approaching the peach from the north stays visible under its label',()=>{
  // Real 1366 x 768 run. A label centred on (697,380) covered 01's entire body.
  const center={x:683,y:384}
  assert.ok(clearWorkerLabel(center,697,380,109,1.35,768)<322)
  assert.equal(clearWorkerLabel(center,846,380,109,1.35,768),380)
  assert.equal(clearWorkerLabel(center,697,295,109,1.35,768),295)
  for(const zoom of [.4,1,1.4,2,3.5]){
    const nearTop={x:350,y:123},nearBottom={x:440,y:610}
    assert.ok(clearWorkerLabel(nearTop,360,114,113,zoom,720)>nearTop.y)
    assert.ok(clearWorkerLabel(nearBottom,436,615,113,zoom,720)<nearBottom.y)
  }
})

test('Visit queen clears the underground Brood card on common desktop screens',()=>{
  const s=createGame(42)
  campaign(s)
  for(const [w,h] of [[1024,720],[1280,720],[1280,800],[1366,768],[1440,900],[1920,1080]]){
    const visit=nestTargets(s,w,h).find(t=>t.type==='visit')
    assert.ok(visit.y>=282||visit.x>340,w+' × '+h)
    assert.equal(nestClick(s,visit.x,visit.y,w,h).type,'visit')
  }
})
