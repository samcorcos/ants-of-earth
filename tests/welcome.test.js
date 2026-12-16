import assert from 'node:assert/strict'
import test from 'node:test'
import {daughter,run} from './welcome.js'
import {inviteSisters,welcomeHTML,invitationLesson} from '../src/welcome.js'
import {site,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {freeSpaces} from '../src/migration.js'

const young=daughter()
const ready=structuredClone(young)
command(site(ready).sim,{type:'dig'})
run(ready,40)

test('a chamber dug for sisters offers the invitation only while a donor can move',()=>{
  assert.equal(invitationLesson(young),undefined)
  const w=structuredClone(ready)
  const snapshot=structuredClone(w)
  assert.equal(invitationLesson(w)?.[2],'welcome')
  assert.deepEqual(w,snapshot)
  site(w,'home').sim.sugar=0
  assert.equal(invitationLesson(w),undefined)
  w.active='home'
  assert.equal(invitationLesson(w),undefined)
})

test('the receiving worker chooses when to dig, invitations never take control',()=>{
  const w=structuredClone(young)
  const before=structuredClone(w)
  assert.match(welcomeHTML(w),/Dig here/)
  assert.match(inviteSisters(w,1,'home'),/Dig the first chamber/)
  inviteSisters(w,2,'home')
  inviteSisters(w,1,'house')
  assert.deepEqual(w,before)
})

for(const amount of [1,3])test('a daughter invites '+amount+' from her parent and restores a saved crossing',()=>{
  const w=structuredClone(ready)
  const n=site(w),a=site(w,'home')
  const before=structuredClone(n.sim)
  const selected=structuredClone(a.sim.ants.find(b=>b.id===a.sim.player))
  const stock=a.sim.sugar, staff=workers(a.sim)
  assert.match(inviteSisters(w,amount,'home'),/on the way/)
  assert.equal(a.sim.sugar,stock-amount)
  assert.equal(workers(a.sim),staff-amount)
  assert.equal(w.active,'house')
  assert.deepEqual(n.sim,{...before,incoming:amount})
  assert.deepEqual(a.sim.ants.find(b=>b.id===selected.id),selected)
  assert.equal(freeSpaces(n.sim),freeSpaces(before)-amount)
  run(w,17)
  const restored=JSON.parse(JSON.stringify(w))
  run(restored,24)
  assert.equal(site(restored).sim.incoming,0)
  assert.equal(site(restored).sim.ants.filter(b=>b.origin==='Oak Hollow').length,amount)
  assert.match(welcomeHTML(restored),/Settled here/)
})

test('staffing consequences, incoming raids and an alternate donor',()=>{
  const w=structuredClone(ready)
  const a=site(w,'home'), neighbor=site(w,'garden')
  a.sim.ants=a.sim.ants.filter(b=>!b.rival).slice(0,6)
  for(const b of a.sim.ants)Object.assign(b,{auto:true,task:'idle',load:null,health:1})
  neighbor.owner='red'
  const raid={kind:'theft',from:'garden',to:'home',duration:45,progress:.5}
  w.trips.push(raid)
  const html=welcomeHTML(w)
  assert.match(html,/3 workers and .* stay behind/)
  assert.match(html,/Raids need 4 workers/)
  assert.match(html,/Founding needs 6 workers/)
  assert.match(html,/Raid in 23s/)
  raid.field=true
  assert.match(welcomeHTML(w),/Raid · Red in 3s/)
  raid.progress=1
  assert.doesNotMatch(welcomeHTML(w),/Raid · Red in|Raid in|0s left/)
  raid.progress=.5
  Object.assign(neighbor,{owner:'us',sim:structuredClone(a.sim)})
  assert.doesNotMatch(welcomeHTML(w),/Raid · Red in|Raid in/)
  assert.match(inviteSisters(w,3,'garden'),/on the way/)
  assert.equal(workers(neighbor.sim),3)
  assert.equal(workers(a.sim),6)
})
