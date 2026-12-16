import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {site,order,visit} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {dist,point} from '../src/terrain.js'
import {satelliteOrder,satelliteHTML} from '../src/satellite.js'
import {relayRelease,onRelay} from '../src/relay-duty.js'
import {inspectorHTML,colonyHTML} from '../src/roles.js'
import {woodOrder} from '../src/wood.js'
import {cacheDuty} from '../src/cache-watch.js'
import {canAnswerHelp} from '../src/staffing.js'
import {groupHTML,groupOrder} from '../src/groups.js'
import {available} from '../src/migration.js'
import {restore,pack,tick} from './relay-yard.js'
import {woodTrail} from './relay-watch-start.js'

const raw=gunzipSync(readFileSync(new URL('fixtures/saves/relay-watch-v11.json.gz',import.meta.url)))
const button=(id,label)=>'['+id+'] '+label
const pane=s=>satelliteHTML(s,button)
const field=s=>Number(groupHTML(s).match(/(\d+) available for orders/)[1])
function yard(){
  const w=restore(raw),s=site(w).sim,r=s.satellite
  const a=s.ants.find(b=>!b.rival&&b.role==='guard')
  const send=()=>satelliteOrder(s,'guard-'+a.id)
  const release=()=>satelliteOrder(s,'release-'+a.id)
  return {w,s,r,a,send,release}
}

test('one named roving Guard walks to the post and leaves an actual escort',()=>{
  const {w,s,r,a,send,release}=yard()
  assert.equal(r.guard,undefined)
  assert.equal(a.number,4)
  assert.match(pane(s),/Guard cache · #04 \(leaves #01\)/)
  const before=point(a),crew=[r.outer,r.inner],player=s.player
  assert.match(send(),/#04 will watch/)
  assert.equal(r.guard,a.id)
  assert.equal(a.role,'guard')
  assert.deepEqual(before,point(a))
  assert.equal(s.player,player)
  assert.match(pane(s),/Cache guard #04 · Walking to the cache/)
  const view=inspectorHTML(s,a,button)
  assert.match(view,/Taking over or changing her job releases/)
  assert.match(view,/earns no escort sugar/)
  assert.doesNotMatch(view,/She follows a forager|Escorting worker/)
  assert.match(send(),/Release the current Guard/)
  assert.match(satelliteOrder(s,'release-0'),/ended/)
  tick(w)
  assert.equal(a.escortId,null)
  assert.ok(dist(a,before)>0&&dist(a,before)<=110/30+.001)
  assert.ok(dist(a,r.cache)<dist(before,r.cache))
  for(let i=0;i<45;i++)tick(w)
  assert.equal(cacheDuty(s,a),'Guarding the cache')
  assert.match(colonyHTML(s,button,b=>b),/Cache watch · Guarding/)
  assert.ok(dist(a,r.cache)<25)
  const copy=restore(pack(w))
  for(let i=0;i<30;i++){tick(w);tick(copy)}
  assert.deepEqual(JSON.parse(pack(copy)),JSON.parse(pack(w)))
  assert.match(release(),/roaming/)
  assert.deepEqual([r.outer,r.inner],crew)
  assert.equal(r.guard,undefined)
  tick(w)
  assert.notEqual(a.reason,'Guarding the cache')
  assert.ok(r.loads.length)
})

test('migrations and a trip away keep the watch until Release, including after Stop',()=>{
  const {w,s,r,a,send,release}=yard()
  const initial=s.sugar
  assert.ok(available(s).includes(a))
  send()
  assert.ok(onRelay(s,a)&&!canAnswerHelp(s,a))
  assert.match(satelliteOrder(s,'stop'),/Finishing/)
  assert.match(relayRelease(s),/Release Guard #04 in Orders/)
  assert.ok(!available(s).includes(a))
  const move=()=>order(w,'chooseMigrant','house',a.id)
  assert.match(move(),/no longer free/)
  assert.equal(s.sugar,initial)
  assert.ok(visit(w,'house'))
  const there=restore(pack(w))
  tick(there)
  assert.equal(site(there,'home').sim.satellite.guard,a.id)
  assert.ok(visit(w,'home'))
  assert.match(release(),/roaming/)
  assert.ok(available(s).includes(a))
  assert.match(move(),/Worker 4 leaves/)
  assert.equal(s.sugar,initial-1)
  assert.equal(w.trips.at(-1).party[0].number,4)
  assert.match(send(),/free Guard/)
  tick(w)
  assert.equal(s.satellite,r)
  assert.equal(r.loads.length,1)
})

test('manual control or a new duty releases just the watch. Camera follows do not',()=>{
  for(const c of [{type:'switch',id:8},{type:'role',id:8,role:'nurse'},{type:'move',x:740,y:920}]){
    const {s,w,r,a,send}=yard()
    send()
    command(s,{type:'follow',id:a.id})
    assert.equal(r.guard,a.id)
    command(s,c)
    assert.equal(r.guard,undefined)
    assert.equal(s.satellite,r)
    assert.equal(r.loads.length,1)
    assert.equal(restore(pack(w)).nodes.find(n=>n.id==='home').sim.satellite.guard,undefined)
    assert.match(send(),/free Guard/)
  }
  const w=woodTrail(),s=site(w).sim
  command(s,{type:'role',role:'guard',id:0})
  assert.match(satelliteOrder(s,'guard-0'),/#01 will watch/)
  assert.equal(site(restore(pack(w))).sim.satellite.guard,0)
  assert.match(satelliteOrder(s,'stop'),/Relay stopped/)
  assert.equal(s.satellite,undefined)
  assert.equal(s.ants.find(a=>!a.id).role,'guard')
})

test('field parties and tree patrols cannot silently borrow a posted Guard',()=>{
  const {s,r,a,send,release}=yard()
  const free=field(s)
  send()
  assert.equal(field(s),free-1)
  assert.match(groupHTML(s),/Worker 04 has the cache watch/)
  assert.match(woodOrder(s,'wood-8'),/Assign a Guard/)
  for(const b of s.ants)if(!b.rival&&b!==a&&b.id!==s.player)b.role='nurse'
  assert.equal(field(s),0)
  assert.match(groupOrder(s,'rally'),/Need a free sister/)
  assert.equal(r.guard,a.id)
  release()
  assert.equal(field(s),1)
  assert.match(groupOrder(s,'rally'),/1 assigned/)
  assert.equal(s.group.members[0].id,a.id)
  assert.match(send(),/free Guard/)
  const next=yard()
  assert.match(woodOrder(next.s,'wood-8'),/assigned/)
  assert.match(next.send(),/free Guard/)
  assert.match(pane(next.s),/Free a Guard from patrol/)
  next.s.lineage.species='trail'
  assert.doesNotMatch(pane(next.s),/Guard cache|Watch the cache/)
  assert.match(next.send(),/wood ant relay/)
})

test('the same Guard answers an entrance alarm, rests and resumes without a substitute',()=>{
  const {s,a,r,send}=yard()
  send()
  s.incursion={entry:point(s.home),ends:s.time+2}
  step(s)
  assert.equal(a.reason,'Answering the entrance alarm')
  assert.deepEqual(a.target,s.incursion.entry)
  for(let i=0;i<90;i++)step(s)
  assert.deepEqual(a.target,r.cache)
  a.health=.3
  for(let i=0;i<16;i++)step(s)
  assert.equal(cacheDuty(s,a),'Returning to rest')
  assert.deepEqual(a.target,s.home)
  let rested=false
  for(let i=0;i<28*30;i++){
    step(s)
    if(cacheDuty(s,a)==='Recovering at the entrance')rested=true
    if(rested&&dist(a,r.cache)<110)break
  }
  assert.ok(rested&&a.health>.35)
  assert.equal(cacheDuty(s,a),'Guarding the cache')
  assert.equal(r.guard,a.id)
})

test('losing a Guard keeps the porter and fruit. Save immediately after contact',()=>{
  for(const nearby of [true,false]){
    const {w,s,a,r,send}=yard()
    send()
    a.health=.25
    const b=s.ants.find(b=>b.rival),ally=s.ants.find(b=>!b.rival&&b.number===2)
    Object.assign(a,{x:480,y:1100,inside:false})
    Object.assign(b,point(a),{inside:false,cooldown:0,task:'idle',wait:5})
    assert.ok(dist(ally,a)<110)
    if(!nearby)Object.assign(ally,point(s.home))
    assert.equal(s.tick%6,5)
    tick(w)
    assert.equal(s.ants.includes(a),nearby)
    assert.equal(r.guard,nearby?a.id:undefined)
    assert.equal(s.satellite,r)
    assert.equal(site(restore(pack(w))).sim.satellite.loads.length,1)
  }
})

test('a missing load does not call off a Guard before a sister has seen the post',()=>{
  const present=yard(),missing=yard()
  missing.r.loads.pop()
  missing.r.stolen=missing.r.unseen=1
  for(const {s,a,send} of [present,missing]){
    for(const b of s.ants)if(!b.rival&&!b.inside)Object.assign(b,point(s.home))
    send()
    step(s)
    assert.equal(a.reason,'Walking to the cache')
    assert.match(pane(s),/Last seen · 1\/2 cached/)
  }
  assert.equal(pane(present.s),pane(missing.s))
  assert.deepEqual(present.a.path,missing.a.path)
  assert.deepEqual(point(present.a),point(missing.a))
})
