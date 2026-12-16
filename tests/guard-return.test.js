import test from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'
import {woodHTML} from '../src/wood.js'
import {colonyHTML,inspectorHTML} from '../src/roles.js'
import {dist} from '../src/terrain.js'
import {opening,play,resume,guard} from './red-recheck.js'

const button=(id,text)=>id+' '+text
const row=(label,actions)=>label+actions
const delegate=s=>lineageOrder(s,'wood-relief')

test('tree patrol relief can save a returning guard but leave the next load exposed',()=>{
  // Start with 01, establish the patrol and let Red come back after the warning expires.
  const w=opening(),s=play(w,384)
  assert.equal(guard(s).task,'flee')
  assert.ok(guard(s).health<.1)
  assert.match(s.events.at(-1).text,/Worker 02 at 9% · Workers → Delegate relief/)
  assert.match(colonyHTML(s,button,row),/lineage:wood-relief Delegate relief/)
  assert.match(woodHTML(s),/about 7s at the entrance/)
  assert.match(inspectorHTML(s,guard(s),button,row),/carrier may travel alone/)
  const home=resume(w),h=site(home).sim
  assert.match(delegate(h),/rest before returning to Peach 7/)
  play(home,390)
  assert.ok(dist(guard(h),h.home)<70&&guard(h).health<.2)
  assert.equal(guard(h).escortId,null)
  assert.match(colonyHTML(h,button,row),/Resting at the entrance/)
  assert.doesNotMatch(inspectorHTML(h,guard(h),button,row),/follows a forager/)
  assert.equal(h.wood.calls,0)
  const restored=resume(home)
  assert.ok(guard(play(restored,395)).health>.35)
  assert.ok(guard(site(restored).sim).moving)
  assert.equal(play(restored,420).stats.lost,0)
  assert.equal(play(resume(w),420).stats.lost,1)

  // Same approach, same one-trip command. Delay delegation until the
  // carrier and guard return, or start the trip a second earlier.
  function carry(at,relief){
    const run=resume(w),v=site(run).sim
    if(relief===384)delegate(v)
    play(run,at)
    command(v,{type:'food',id:6})
    play(run,397)
    const drop=v.events.some(e=>e.time>at&&e.text.includes('sugar dropped'))
    if(relief===410)delegate(play(run,410))
    play(run,420)
    return [drop,v.stats.delivered,v.sugar,v.stats.lost]
  }
  assert.deepEqual(carry(392,384),[true,10,12,0])
  assert.deepEqual(carry(392),[false,11,15,1])
  assert.deepEqual(carry(392,410),[false,11,15,0])
  assert.deepEqual(carry(391,384),[false,11,15,0])
})
