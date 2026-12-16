import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {site,campaign} from '../src/campaign.js'
import {settleRed,contestRed} from '../src/red-region.js'
import {expeditionHTML} from '../src/expedition.js'

test('founder advice uses the fact of an earlier colony, never hidden stocks',()=>{
  const s=createGame(42)
  for(let i=0;i<6;i++)worker(s)
  s.sugar=18
  s.protein=4
  const w=campaign(s),n=site(w,'garden')
  const panel=()=>expeditionHTML(w,n.id,'')
  const message=/Earlier foragers may have stripped this site/
  assert.doesNotMatch(panel(),message)
  n.owner='red'
  settleRed(w,n)
  contestRed(n,true,2,w)
  n.owner='wild'
  const full=panel()
  assert.match(full,message)
  for(const p of n.vacantGround.plots)if(p)p.amount=0
  assert.equal(panel(),full)
  assert.ok(full.indexOf('Earlier foragers')<full.indexOf('Follow queen'))
  s.sugar=2
  assert.match(panel(),message)
})
