import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {campaign,site,order} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {pantryHTML,pantryOrder} from '../src/pantry.js'
import {unlocks} from '../src/unlocks.js'

test('a daughter can review urgent sugar aid before its first chamber from either side',()=>{
  const oak=createGame(42),w=campaign(oak),n=site(w,'garden'),rose=createGame(13)
  w.unlocked=true
  campaign(rose)
  Object.assign(n,{owner:'us',sim:rose,firstRoom:true})
  oak.sugar=24
  rose.sugar=8
  const atlas=()=>expeditionHTML(w,n.id,'',null,false,unlocks(site(w).sim,w))
  assert.doesNotMatch(atlas(),/pantries::garden/)
  rose.sugar=0
  assert.match(atlas(),/pantries::garden/)
  w.active='garden'
  assert.match(atlas(),/pantries::garden/)
  assert.match(pantryHTML(w,'','garden'),/<details open><summary>Rose Garden .*pantries:send:garden:home/)
  assert.equal(oak.sugar,24)
  pantryOrder(w,'pantries:send:garden:home')
  assert.equal(oak.sugar,18)
  assert.equal(w.active,'garden')
  assert.equal(w.trips[0].duration,25)
  assert.doesNotMatch(atlas(),/pantries::garden/)
  assert.match(atlas(),/manualRoom:garden/)
  order(w,'manualRoom','garden')
  assert.doesNotMatch(atlas(),/manualRoom:garden/)
  assert.match(atlas(),/press K/)
  order(w,'plan','garden')
  assert.match(atlas(),/Chamber queued/)
  assert.doesNotMatch(atlas(),/press K/)
})
