// node tests/grain-rescue-run.js DIR after tests/cohort-field.js DIR
// Replay each response from an earned peak. An older sister in Mojave
// changes whether a real 25-second convoy can beat the loss deadline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,workers} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'
import {expeditionHTML} from '../src/expedition.js'
import {pantryHTML,pantryStatus,pantryOrder} from '../src/pantry.js'
import {distressQueue} from '../src/distress.js'
import {restore,run} from './cultivar-run.js'

function mill(s){
  assert.match(lineageOrder(s,'mill'),/Mill now/)
  assert.match(lineageOrder(s,'reserve'),/Weather reserve/)
}
function compare(key,action){
  const w=restore(readFileSync(join(process.argv[2],'close-'+key+'-612.json')))
  const source=site(w),n=site(w,'desert'),s=n.sim,e=s.lineage.economy
  const report=()=>[workers(s),s.sugar,e.reserve,s.stats.lost,s.stats.delivered]
  const offer=id=>{
    const html=pantryHTML(w,'',n.id)
    const action=html.match(new RegExp('data-act="(pantries:'+id+':desert:[^"]*)"'))?.[1]
    assert.ok(action)
    return action
  }
  assert.equal(source.id,'creek')
  assert.deepEqual(report(),[10,0,16,0,60])
  assert.equal(e.policy,'reserve')
  const peak=distressQueue(w,true).find(a=>a.id===n.id&&a.kind==='peak')
  assert.match(peak.actions,/pantries::desert/)
  assert.match(peak.detail,/opens in 26s/)
  if(action==='far')assert.match(pantryOrder(w,offer('send')),/traveling/)
  if(action==='near'){
    mill(source.sim)
    assert.match(expeditionHTML(w,n.id,''),/data-act="supply:desert"/)
    assert.match(order(w,'supply',n.id),/traveling/)
  }
  if(action==='visit'||action==='mill'){
    assert.ok(visit(w,n.id))
    if(action==='mill')mill(s)
    assert.ok(visit(w,source.id))
  }
  if(action==='pantry'){
    const button=offer('mill')
    assert.match(pantryOrder(w,button),/12 sugar/)
    assert.match(pantryOrder(w,button),/again/)
  }
  assert.equal(w.active,source.id)
  const due=pantryStatus(w,n).incoming?.seconds
  if(due)assert.ok(offer('mill'))
  const r={atOrder:report(),due}
  for(let tick=1;tick<=55*30;tick++){
    run(w,1/30)
    if(s.heat>=.4)r.heat??=tick/30
    if(s.stats.lost&&!r.lost){
      assert.match(s.events.at(-1).text,/sugar exhausted/)
      r.lost=tick/30
    }
    if(!s.hungry)r.fed??=tick/30
  }
  r.end=report()
  r.creek=[source.sim.sugar,source.sim.lineage.economy.reserve]
  assert.equal(e.policy,'reserve')
  console.log(key,action,JSON.stringify(r))
  return r
}

const local=action=>compare('local',action)
const wait=local('wait'),far=local('far'),near=local('near')
assert.deepEqual(local('visit'),wait)
assert.equal(far.due,50)
assert.equal(near.due,25)
assert.ok(wait.lost<near.due&&near.due<wait.heat)
for(const aid of [far,near])assert.equal(aid.lost,wait.lost)
const paid=local('pantry')
assert.deepEqual(paid,local('mill'))
assert.deepEqual(paid.atOrder,[10,12,4,0,60])
assert.ok(!paid.lost&&paid.end[0]===10&&paid.end[2]<wait.end[2])
assert.deepEqual(paid.creek,wait.creek)

const later=compare('reverse','wait'),rescue=compare('reverse','near')
assert.ok(rescue.fed<later.lost&&later.lost<later.heat)
assert.ok(!rescue.lost&&rescue.end[0]===10)
assert.equal(rescue.due,25)
assert.ok(rescue.creek[1]<later.creek[1])
