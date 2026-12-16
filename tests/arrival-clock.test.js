import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {campaign,site,order} from '../src/campaign.js'
import {ageInfo,cohortHTML} from '../src/cohorts.js'
import {expeditionHTML} from '../src/expedition.js'
import {welcomeHTML,inviteSisters} from '../src/welcome.js'
import {available,settle} from '../src/migration.js'
import {inspectorHTML} from '../src/roles.js'
import {familyHTML} from '../src/descent.js'

function nests(seed=42,mode){
  const w=campaign(createGame(seed,mode)),h=site(w),s=h.sim,g=site(w,'garden')
  const rose=site(campaign(createGame(43))).sim
  Object.assign(g,{owner:'us',parent:'home',sim:rose})
  Object.assign(rose,{habitat:'garden',capacity:10,rooms:2,sugar:12})
  Object.assign(s,{capacity:13,rooms:3,sugar:20})
  w.unlocked=true
  const crew=Array.from({length:6},()=>worker(s))
  const page=()=>expeditionHTML(w,'garden')
  const incoming=()=>welcomeHTML({...w,active:'garden'})
  const choose=a=>page().split('data-act="chooseMigrant:garden:'+a.id+'"')[1]?.split('</button>')[0]
  const team=count=>page().split('data-act="move'+count+':garden"')[1]?.split('</button>')[0]
  const invite=count=>incoming().split('data-act="invite:'+count+':home"')[1]?.split('</div>')[0]
  return {h,g,s,w,crew,page,incoming,choose,team,invite}
}

test('use seconds when a worker can no longer outlast the next pupa',()=>{
  const {s,crew:[a]}=nests()
  a.career.life=103
  s.brood=[{stage:'pupa',progress:1-105/240}]
  assert.match(cohortHTML(s),/64–103s of life left.*Next worker in 105s · expect a gap/)
  assert.match(cohortHTML(s,a),/64–103s of life left/)
  a.career.life=120
  assert.match(cohortHTML(s,a),/75–120s/)
  a.career.life=121
  assert.match(cohortHTML(s,a),/1–3 min/)
})

test('subtract the walk before estimating future exposure, including at the last second',()=>{
  const {w,s,crew:[a],choose}=nests()
  Object.assign(a.career,{life:164,fieldSeconds:40})
  const before=structuredClone(w)
  assert.equal(ageInfo(s,a).left,140)
  assert.match(choose(a),/62–100s left on arrival/)
  assert.deepEqual(w,before)
  a.career.life=65
  assert.match(choose(a),/0–1s left on arrival/)
  a.career.life=64
  assert.match(choose(a),/25–40s left now · may die on arrival/)
  assert.match(order(w,'chooseMigrant','garden',a.id),/leaves Oak Hollow/)
  assert.equal(s.sugar,19)
})

test('the warning follows the actual eligible one or three, and changing jobs changes who leaves',()=>{
  const {w,s,crew:[a,b,c,d,e],team,invite,choose,page,incoming}=nests()
  a.load='protein'
  a.career.life=5
  b.career.life=120
  c.career.life=40
  d.career.life=30
  e.career.life=10
  const before=structuredClone(w)
  assert.doesNotMatch(team(1),/may die/)
  assert.doesNotMatch(invite(1),/may die/)
  assert.match(team(3),/#4, #5 may die on arrival/)
  assert.match(invite(3),/#4, #5 may die on arrival/)
  assert.doesNotMatch(page(),/#2 may die/)
  assert.doesNotMatch(incoming(),/#2 may die/)
  assert.match(choose(e),/may die on arrival/)
  assert.deepEqual(w,before)
  b.auto=false
  assert.match(team(1),/#4 may die on arrival/)
  assert.match(invite(1),/#4 may die on arrival/)
  assert.match(invite(3),/#4, #5, #6 may die on arrival/)
  w.active='garden'
  assert.match(inviteSisters(w,3),/Migration/)
  assert.deepEqual(w.trips[0].party.map(a=>a.number),[4,5,6])
  assert.equal(s.sugar,17)
})

test('at Fair Oaks, a named worker can take a different route from the group',()=>{
  for(const [time,left,role,label,seconds,defaultTime] of [
    [88,40,'scout','Short',52,38],
    [48,27,'carrier','Cover',30,24]
  ]){
    const {w,s,crew:[a],choose,team,invite}=nests(1800001479,'park')
    s.time=time
    a.role=role
    a.career.life=time+left
    assert.doesNotMatch(team(1),/may die/)
    assert.doesNotMatch(invite(1),/may die/)
    const batch=structuredClone(w)
    assert.match(order(batch,'move1','garden'),/Migration/)
    assert.equal(batch.trips[0].duration,defaultTime)
    assert.ok(choose(a).includes(label+' '+seconds+'s'))
    assert.match(choose(a),/may die on arrival/)
    assert.match(order(w,'chooseMigrant','garden',a.id),/leaves Oak Hollow/)
    assert.equal(w.trips[0].duration,seconds)
  }
})

test('an exhausted worker cannot board again before the next age sample',()=>{
  const {w,s,crew:[a,b],choose}=nests()
  a.career.life=30
  a.career.born=-30
  assert.ok(s.ants.includes(a))
  assert.equal(ageInfo(s,a).left,0)
  assert.match(cohortHTML(s,a),/ · 0s of life left/)
  assert.equal(choose(a),undefined)
  assert.equal(available(s)[0],b)
  assert.match(order(w,'chooseMigrant','garden',a.id),/no longer free/)
  assert.equal(s.sugar,20)
  assert.equal(w.trips.length,0)
  assert.ok(s.ants.includes(a))
  a.career.born=-29.99
  assert.match(choose(a),/may die on arrival/)
  assert.match(order(w,'chooseMigrant','garden',a.id),/leaves Oak Hollow/)
})

test('a returning worker keeps her first number in her own inspector and her local number in the roster',()=>{
  const {w,s,h,g,crew:[a]}=nests()
  for(let i=0;i<3;i++)worker(g.sim)
  const send=(from,to,b)=>{
    w.active=from.id
    assert.match(order(w,'chooseMigrant',to.id,b.id),/leaves/)
    assert.match(settle(from,to,w.trips.pop()),/settled/)
    return to.sim.ants.at(-1)
  }
  const inspect=(s,a)=>inspectorHTML(s,a,()=>'',()=>'')
  const away=send(h,g,a)
  assert.match(inspect(g.sim,away),/Arrived from Oak Hollow · originally Worker 2/)
  const back=send(g,h,away)
  w.active='home'
  assert.equal(back.number,8)
  assert.match(inspect(s,back),/Returned to her birth nest · originally Worker 2/)
  assert.doesNotMatch(inspect(s,back),/(Migrated|Arrived) from Oak Hollow/)
  assert.match(welcomeHTML(w),/Worker 08 · general · returned home/)
  assert.match(familyHTML(s),/#8<\/button> · Returned/)
  delete back.career.homeSeed
  assert.doesNotMatch(inspect(s,back),/Returned to/)
})
