// Replay two packaged Turning Points using ordinary orders and actual trips.
// ANTS_KIN_SAVES=/tmp/dir node --test tests/kin-journey.test.js
// python3 tests/kin-journey.py /tmp/dir
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {advance,order,site,visit} from '../src/campaign.js'
import {load,dump} from '../src/save.js'
import {distressQueue,respond} from '../src/distress.js'
import {releaseRisk} from '../src/kin-journey.js'
import {lastShift} from '../src/last-shift.js'
import {host} from '../src/kin-relay.js'

function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
const story=id=>restore(gunzipSync(readFileSync(new URL('../src/turns/'+id+'.json.gz',import.meta.url))))
function fork(w,name){
  const raw=dump({s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)}})
  if(name&&process.env.ANTS_KIN_SAVES)writeFileSync(process.env.ANTS_KIN_SAVES+'/'+name+'.json',raw)
  return restore(raw)
}
function play(w,ticks){
  for(let i=0;i<ticks;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const kinAlert=(w,id)=>distressQueue(w,true).find(a=>a.id===id&&a.kind==='kin')
const home=w=>site(w,'home')
const garden=w=>site(w,'garden')
const house=w=>site(w,'house')
const theft=w=>w.trips.find(t=>t.kind==='theft')

test('backing Oak before or after the raid preserves the real fight, cost and Red memory',()=>{
  const w=story('crop')
  play(w,116*30)
  assert.deepEqual(theft(w).redTeam.map(a=>a.number),[1,2,4])
  assert.match(releaseRisk(w,home(w)),/Red in 25s.*ends in 45s/)
  // Even an early release must let the approaching raid reach the field.
  const early=fork(w)
  order(early,'split','home')
  play(early,26*30)
  assert.equal(home(early).sim.ants.filter(a=>a.visiting).length,3)
  assert.equal(kinAlert(early,'home').seconds,19)
  assert.match(respond(early,'post','home'),/changed/)
  assert.equal(home(early).defense,0)

  for(const breach of [false,true]){
    const r=fork(w)
    if(breach){
      visit(r,'home')
      assert.ok(home(r).sim.foods[13].seen)
      command(home(r).sim,{type:'assign',id:13})
    }
    play(r,42*30)
    visit(r,'house')
    const gate=fork(r,breach?'breach':'scattered')
    const visitors=home(gate).sim.ants.filter(a=>a.visiting)
    assert.equal(visitors.filter(a=>a.health===1).length,breach?2:0)
    assert.match(releaseRisk(gate,home(gate)),/Ends in 3s.*8 sugar/)
    for(const timing of ['early','late','kin','post']){
      let a=fork(gate)
      if(timing==='post')respond(a,'post','home')
      order(a,'split','home')
      if(timing==='early')order(a,'steward','home')
      a=fork(a)
      play(a,120)
      if(timing==='late')order(a,'steward','home')
      const guarded=timing==='post',s=home(a).sim,red=garden(a)
      assert.equal(home(a).owner,['early','late'].includes(timing)?'us':'kin')
      assert.equal(s.sugar,guarded?26:breach?22:30)
      assert.equal(home(a).defense,guarded&&!breach?1:0)
      assert.equal(s.ants.some(b=>b.visiting),false)
      assert.equal(red.redNest.rival.stats.lost,breach?(guarded?1:0):3)
      assert.equal(red.redNest.rival.outgoing,0)
      assert.equal(red.redVisits.home.payoff,breach&&!guarded?4:-4)
      assert.equal(red.redVisits.home.missing,!breach)
      assert.equal(theft(a),undefined)
      const after=fork(a)
      play(after,2)
      assert.equal(after.log.filter(e=>e.time>=2585&&/Red took|repelled Red|scattered Red/.test(e.text)).length,1)
    }
  }
})

test('a refused sister returns once to the same colony, including independent kin',()=>{
  const w=story('rose')
  order(w,'feedBrood','garden','home')
  command(site(w).sim,{type:'dig'})
  for(let i=0;i<3000&&site(w).sim.rooms<2;i++)play(w,1)
  assert.match(lastShift(w,garden(w),true).actions,/lastShift:garden:house:697/)
  order(w,'lastShift','garden',{from:'house',id:697})
  const trip=w.trips.find(t=>t.kind==='move'),worker=trip.party[0]
  assert.equal(worker.number,101)
  assert.equal(trip.duration,40)
  visit(w,'home')
  play(w,trip.duration*30-4)
  const before=fork(w,'relief')
  assert.match(releaseRisk(before,garden(before)),/Worker 101.*1s.*Due back at Pantry Lane/)
  const find=w=>w.nodes.flatMap(n=>n.sim.ants.filter(a=>a.career?.originKey===worker.career.originKey))
  for(const release of [[],['house'],['garden'],['garden','house']]){
    let a=fork(before)
    for(const id of release)order(a,'split',id)
    a=fork(a)
    const returned=release.includes('garden')
    if(returned)assert.match(kinAlert(a,'garden').status,/Due back at Pantry Lane/)
    assert.equal(find(a).length,0)
    play(a,10)
    const target=returned?house(a):garden(a)
    const [b]=find(a)
    assert.ok(target.sim.ants.includes(b))
    assert.equal(b.number,returned?102:110)
    assert.equal(b.career.life,worker.career.life)
    assert.equal(b.health,worker.health)
    assert.equal(b.role,worker.role)
    assert.ok(Math.abs(target.sim.time-b.career.born-worker.age-trip.duration)<1)
    assert.equal(house(a).sim.outgoing,0)
    assert.equal(garden(a).sim.incoming,0)
    const receipt=distressQueue(a).find(e=>e.kind==='settled')
    assert.equal(receipt.id,target.id)
    if(returned)assert.match(receipt.title,/returned to Pantry Lane.*#101.*#102.*Rose Garden is independent/)
    if(!release.length){
      order(a,'split','garden')
      assert.equal(host(garden(a),house(a)),b)
    }
    const after=fork(a)
    play(after,3)
    assert.equal(find(after).length,1)
  }
  // Synthetic replacement at the same site cannot receive a former resident.
  const gone=fork(before)
  order(gone,'split','garden')
  house(gone).sim.seed++
  assert.match(kinAlert(gone,'garden').status,/No home/)
  play(gone,10)
  assert.equal(find(gone).length,0)
  assert.match(gone.log.at(-1).text,/migration was lost/)
})
