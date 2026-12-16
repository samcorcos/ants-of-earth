import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command} from '../src/sim.js'
import {site,visit,order} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {inviteSisters} from '../src/welcome.js'
import {specialHTML} from '../src/budding.js'
import {satelliteOrder} from '../src/satellite.js'
import {relayRelease} from '../src/relay-duty.js'
import {pack,restore,tick} from './relay-yard.js'

// Ordinary work from the 2,424s wood-ant turning point. Worker 01 keeps
// her own Plum run, leaving 07 and 05 to work a marked turn near the fruit.
function twoLoads(){
  const w=restore(gunzipSync(readFileSync(new URL('../src/turns/crop.json.gz',import.meta.url))))
  assert.ok(visit(w,'home'))
  const s=site(w).sim
  command(s,{type:'repeat',id:8})
  command(s,{type:'follow',id:s.ants.find(a=>!a.rival&&a.number===4).id})
  command(s,{type:'trail',id:8,points:[{x:1708,y:2082}]})
  assert.match(satelliteOrder(s,'8-at-1'),/#07 picks fruit · #05 hauls/)
  const r=s.satellite,stock=s.foods[8].amount
  for(let i=0;i<60&&r.loads.length<2;i++)tick(w)
  assert.equal(r.loads.length,2)
  assert.equal(s.foods[8].amount,stock-2)
  return pack(w)
}

test('migration, a remote invitation and a regional contest leave two physical loads under guard',()=>{
  const raw=twoLoads()
  for(const via of ['move','invite','contest']){
    const w=restore(raw),s=site(w).sim,r=s.satellite,before=s.sugar
    const raid=via==='contest'
    const atlas=expeditionHTML(w,raid?'garden':'house','','')
    assert.match(atlas,/Orders releases picker #07.*Porter #05 finishes/)
    assert.doesNotMatch(atlas,new RegExp('chooseMigrant:house:('+r.outer+'|'+r.inner+')"'))
    if(raid){
      assert.match(atlas,/Contest · 1 vs 5/)
      order(w,'raid','garden')
    }else if(via==='invite'){
      assert.ok(visit(w,'house'))
      inviteSisters(w,1,'home')
    }else order(w,'move1','house')
    assert.deepEqual(w.trips.at(-1).party.map(a=>a.number),raid?[8]:[6])
    assert.equal(s.sugar,before-(raid?5:1))
    const saved=restore(pack(w))
    for(const branch of [w,saved]){
      tick(branch)
      const active=site(branch,'home').sim.satellite
      assert.equal(active.loads.length,2)
      assert.deepEqual([active.outer,active.inner],[r.outer,r.inner])
    }
  }
})

test('Stop releases the picker first. Stale invitations never charge the nest',()=>{
  const w=restore(twoLoads()),s=site(w).sim,r=s.satellite,before=s.sugar
  const send=id=>order(w,'chooseMigrant','house',id)
  assert.match(specialHTML(s,'creek',63),/Orders releases picker #07/)
  assert.match(send(r.outer),/no longer free/)
  assert.match(send(r.inner),/no longer free/)
  assert.match(satelliteOrder(s,'stop'),/Finishing/)
  assert.match(moveBoard(),new RegExp('chooseMigrant:house:'+r.outer+'"'))
  assert.doesNotMatch(moveBoard(),new RegExp('chooseMigrant:house:'+r.inner+'"'))
  assert.match(send(r.inner),/no longer free/)
  assert.equal(s.sugar,before)
  assert.match(send(r.outer),/Worker 7 leaves/)
  assert.equal(s.sugar,before-1)
  tick(w)
  assert.equal(s.satellite,r)
  assert.equal(r.loads.length,2)
  assert.match(relayRelease(s),/Porter #05 finishes/)
  assert.doesNotMatch(relayRelease(s),/#07/)
  function moveBoard(){return expeditionHTML(w,'house','','')}
})
