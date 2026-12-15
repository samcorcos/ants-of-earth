import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,cost} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {missionsHTML} from '../src/expedition.js'
import {portReason,pacificHTML} from '../src/pacific.js'

test('Two inland regions still count. Monterey is a separate, optional opportunity.',()=>{
  const w=campaign(createGame(42))
  assert.doesNotMatch(missionsHTML(w),/Pacific watch/)
  const n=site(w,'coast')
  w.achieved={opening:true,flight:true,garden:true,house:true,creek:true}
  const snapshot=structuredClone(w)
  const html=missionsHTML(w)
  assert.deepEqual(w,snapshot)
  assert.match(html,/Open Mojave Wash/)
  assert.match(html,/Master any two.*Pacific watch/)
  assert.match(html,/Willow Creek.*16 sugar and 3 protein/)
  assert.match(html,/data-act="site:coast"/)
  assert.doesNotMatch(html,/data-act="pacific"/)
  w.trips.push({kind:'found',to:n.id})
  assert.match(missionsHTML(w),/queen is on her way/)
})

test('An inland victory links to the unmet gate. A ready port and its own Atlas page need no extra button.',()=>{
  const w=campaign(createGame(42))
  const n=site(w,'coast')
  w.won=true
  w.finale={status:'won'}
  const card=()=>pacificHTML(w,cost(n))
  assert.match(portReason(w),/^Settle Monterey Dunes from Willow Creek/)
  assert.match(card(),/data-act="site:coast"/)
  assert.doesNotMatch(pacificHTML(w),/data-act="site:coast"/)
  n.owner='red'
  assert.match(portReason(w),/^Contest Monterey Dunes/)
  n.owner='wild'
  w.ledger.push({id:'coast'})
  assert.match(portReason(w),/^Reclaim/)
  n.owner='us'
  n.sim={sugar:7,protein:3,ecology:{success:false}}
  assert.match(card(),/two beach loads/)
  n.sim.ecology.success=true
  assert.match(card(),/8 sugar and 1 protein.*7 sugar and 3 protein/)
  n.sim.sugar++
  assert.equal(portReason(w),'')
  assert.doesNotMatch(card(),/data-act="site:coast"/)
  assert.match(card(),/data-act="pacific"/)
})
