// SHA-256 of the complete serialized board or campaign under direct wiring.
// Reissue ordinary commands, including a mid-trip save, after each move.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createGame,command,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {parkSeed,parkWay} from '../src/park.js'
import {lakeSeed} from '../src/natoma.js'
import {prepareSunrise,deck} from '../src/sunrise.js'
import {campaign,site,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {atlasLink,terrainView,mechanicHint} from '../src/mechanics/view.js'

const restore=value=>JSON.parse(JSON.stringify(value))
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')

test('Park presets survive reloading during the trip, including a different Landsat cell under clouds',()=>{
  for(const [seed,start,path,expected] of [
    [parkSeed,0,parkWay,'bca47c7e11ecdf8ba4e7f1cfcd132da3525e479285d3e009a8991aaaa594f278'],
    [1800002897,48*30,[],'2c25867a1a4cde0352faf8da9a89c5bc4ccac186f978d76ff57061d31bfc37f0']
  ]){
    let s=createGame(seed,'park')
    const view=terrainView(s)
    assert.equal(view.route(s,s.foods[0]).action,'parkWay')
    assert.equal(view.route(s,s.foods[1]),undefined)
    for(let tick=0;tick<start+50*30;tick++){
      if(tick===start){
        command(s,{type:'trail',id:0,points:path})
        command(s,{type:'food',id:0})
      }
      step(s)
      if(tick===start+180)s=restore(s)
    }
    assert.equal(s.stats.delivered,1)
    assert.equal(digest(s),expected)
  }
})

test('Natoma migration remembers a saved return around the east tip',()=>{
  let w=campaign(createGame(lakeSeed,'natoma'))
  let s=site(w).sim
  assert.match(mechanicHint(s,s.ants[0],'route')[0],/Natoma/)
  command(s,{type:'move',x:s.foods[10].x,y:s.foods[10].y})
  for(let tick=0;tick<102*30;tick++){
    if(tick===12*30){
      command(s,{type:'trail',id:10,points:[{x:1650,y:805}]})
      command(s,{type:'food',id:10})
    }
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(tick===18*30){
      w=restore(w)
      s=site(w).sim
    }
  }
  assert.equal(s.shoreCrossing.seconds,25)
  assert.equal(digest(w),'7467491e30def461871fc92449263253fd8447472884e92cc030ed84392a4890')
})

test('Sunrise opens only beside the unplanned peach. The ledge protects a saved load.',()=>{
  let s=createGame(42)
  prepareHabitat(s,'creek')
  prepareSunrise(s)
  assert.equal(atlasLink(s,s.ants[0],false),undefined)
  for(let tick=0;tick<180*30;tick++){
    if(tick===68*30)command(s,{type:'move',x:s.foods[12].x,y:s.foods[12].y})
    if(tick===90*30){
      assert.equal(atlasLink(s,s.ants[0],true),undefined)
      assert.equal(atlasLink(s,s.ants[0],false)?.key,'u')
      command(s,{type:'trail',id:12,points:deck})
      assert.equal(atlasLink(s,s.ants[0],false),undefined)
      command(s,{type:'food',id:12})
    }
    step(s)
    tickHabitat(s)
    if(tick===96*30)s=restore(s)
  }
  assert.equal(s.stats.delivered,1)
  // The moth is already gone when the worker reaches the site.
  assert.equal(s.ants[0].career.finds,3)
  assert.equal(digest(s),'6d9147cc57164a6a2d11aaac583861b4dd5ed3ae8c0ad020132d5f21ab56ff4a')
})
