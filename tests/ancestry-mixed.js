// node tests/ancestry-mixed.js /tmp/shared-fruit/plum.json /tmp/shared-fruit
// Continue the earned branch-harvest fixture through the second flight.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {load,dump} from '../src/save.js'
import {site,order,advance} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {harvestHTML,harvestOrder} from '../src/harvest.js'
import {searchOrder} from '../src/search.js'
import {ancestryHTML} from '../src/ancestry.js'

function nextLeg(raw,mode){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  const b=s.ants.find(a=>a.id===s.harvestPair.guest.id&&!a.rival)
  const target=structuredClone(b.target)
  const before=structuredClone(b.career.inherited)
  assert.equal(b.task,'scout')
  searchOrder(s,mode)
  assert.deepEqual(b.target,target)
  for(let frame=1;frame<=30*60;frame++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(b.task!=='scout'||b.target.x===target.x&&b.target.y===target.y)continue
    assert.deepEqual(b.career.inherited,before)
    assert.ok(ancestryHTML(w).includes(b.reason))
    const out={mode,frame,reason:b.reason,goal:b.path.at(-1)}
    console.log(out)
    return out
  }
  assert.fail('No second scouting leg')
}

const {s,realm:w}=load(readFileSync(process.argv[2],'utf8'))
site(w).sim=s
order(w,'split','garden')
const match=harvestHTML(w,site(w)).match(/data-act="harvest:(share-\d+-\d+-3)"/)
assert.ok(match)
assert.match(harvestOrder(w,match[1]),/repeating Plum #4/)
for(let sec=1;sec<=720;sec++){
  for(let frame=0;frame<30;frame++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
  if(sec!==180&&sec!==720)continue
  const {guest,host,delivered}=s.harvestPair
  assert.equal(delivered,6)
  if(sec===720)assert.equal(site(w,'creek').parent,'garden')
  const ant=s.ants.find(a=>a.id===guest.id&&!a.rival)
  console.log(sec,host,guest,ant&&[ant.number,ant.career.originNumber,ant.career.inherited,ant.task])
  const realm=structuredClone(w)
  delete site(realm).sim
  const raw=dump({s,realm,muted:true,scents:true})
  assert.ok(load(raw))
  writeFileSync(join(process.argv[3],'mixed-'+sec+'.json'),raw)
  if(sec===180){
    const roam=nextLeg(raw,'inherit'),fan=nextLeg(raw,'fan')
    assert.equal(roam.frame,fan.frame)
    assert.notDeepEqual(roam.goal,fan.goal)
    assert.match(fan.reason,/Sweeping unvisited ground/)
    assert.match(roam.reason,/Searching for fresh supplies/)
  }
}
