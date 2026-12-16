// node tests/relay-witness.js [OAK-860.json]
// A scout can see a theft from the edge of her search. Working the
// nursery leaves that same final pickup for the porter to check.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {cacheCount,cacheSeen} from '../src/cache-news.js'
import {satelliteOrder,satelliteHTML} from '../src/satellite.js'
import {opening,pack,restore,tick} from './relay-yard.js'
import {dist} from '../src/terrain.js'

const raw=process.argv[2]?readFileSync(process.argv[2]):opening(860)
for(const nurse of [false,true]){
  let w=restore(raw),s=site(w).sim
  const start=w.tick,elapsed=()=>+((w.tick-start)/30).toFixed(2)
  const row={nurse}
  // East of the fruit, the last cache load lives long enough for the
  // player to switch the observer. See relay-scent.js for the nearer turn.
  command(s,{type:'trail',id:17,points:[{x:1870,y:1120}]})
  assert.match(satelliteOrder(s,'17-at-1'),/picks fruit/)
  for(let i=0;i<42*30;i++){
    if(nurse&&i===22*30){
      const scout=s.ants.find(b=>!b.rival&&b.number===2)
      assert.equal(scout.role,'scout')
      command(s,{type:'role',id:scout.id,role:'nurse'})
    }
    const r=s.satellite,stolen=r.stolen
    const pane=()=>satelliteHTML(s,()=>''),before=r.closing?pane():''
    tick(w)
    const scout=s.ants.find(a=>a.rival&&a.reason==='Checking a fruit cache')
    if(scout&&!row.diverted){
      row.diverted=elapsed()
      row.scout=scout.number
      assert.equal(r.loads.length,1)
      assert.equal(scout.load,null)
      assert.equal(s.events.some(e=>e.text.includes('Red turned toward the fruit cache')),!nurse)
      assert.equal(cacheSeen(s,r,scout),!nurse)
      if(nurse)assert.equal(before,pane())
      w=restore(pack(w))
      s=site(w).sim
      assert.deepEqual(s.ants.find(b=>b.id===scout.id).path,scout.path)
    }
    if(r.stolen>stolen){
      assert.ok(row.diverted<elapsed())
      row.taken=elapsed()
      row.nearest=Math.round(Math.min(...s.ants.filter(a=>!a.rival&&!a.inside).map(a=>dist(a,r.cache))))
      row.alert=s.events.some(e=>e.text.includes('Red took a load'))
      assert.equal(row.alert,!nurse)
      assert.equal(cacheSeen(s,r),!nurse)
      assert.equal(r.loads.length,0)
      assert.equal(cacheCount(r),Number(nurse))
      if(nurse){
        assert.equal(before,pane())
        assert.equal(r.unseen,1)
        w=restore(pack(w))
        s=site(w).sim
        assert.equal(s.satellite.unseen,1)
        assert.equal(before,pane())
      }
    }
    if(!s.satellite){
      row.checked=elapsed()
      row.result=s.lastRelay
      break
    }
  }
  console.log(JSON.stringify(row))
  assert.equal(row.result.stolen,1)
  assert.equal(row.result.passed,1)
  assert.equal(row.result.lost,0)
  assert.ok(nurse?row.checked>row.taken+.5:row.checked<=row.taken+.05)
}
