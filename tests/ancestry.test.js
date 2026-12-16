import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,advance} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {inherit,lineageOrder,cost} from '../src/lineage.js'
import {relocate,settle} from '../src/migration.js'
import {expeditionHTML} from '../src/expedition.js'
import {ancestryHTML} from '../src/ancestry.js'
import {livingFamilies} from '../src/family-track.js'

function family(){
  const w=campaign(createGame())
  const a=site(w)
  for(let i=1;i<7;i++)worker(a.sim)
  Object.assign(a.sim,{sugar:30,protein:4,rooms:2,capacity:10})
  lineageOrder(a.sim,'era')
  const n=site(w,'house')
  n.owner='us'
  n.parent='home'
  n.sim=createGame(9)
  Object.assign(n.sim,{habitat:'house',rooms:1,capacity:7,lineage:inherit(a.sim.lineage,'house','sun',9)})
  w.ledger.push({id:n.id,name:n.name,parent:a.name,born:34,seed:9,lineage:structuredClone(n.sim.lineage)})
  return {w,a,n}
}

test('the first queen sees no redundant comparison',()=>{
  assert.equal(ancestryHTML(campaign(createGame())),'')
})

test('current generations and local costs reflect selection after founding',()=>{
  const {w,a,n}=family()
  for(let i=1;i<6;i++)worker(n.sim)
  Object.assign(n.sim,{sugar:20,protein:2})
  lineageOrder(n.sim,'canopy')
  lineageOrder(n.sim,'era')
  lineageOrder(n.sim,'era')
  const saved=structuredClone(w)
  const html=ancestryHTML(w).split('Pantry Lane')[1]
  assert.match(html,/Gen 751/)
  assert.match(html,/From Oak Hollow · Sun runners · 0:34/)
  assert.match(html,/Selection here used 8 sugar and 2 protein/)
  assert.ok(!html.includes('Dry ridge'))
  const fmt=x=>(x>0?'+':'')+x+'%'
  assert.ok(html.includes('Upkeep<b>'+fmt(cost(n.sim.lineage.genes.climate,'house'))))
  assert.ok(html.includes('mean '+fmt(cost(a.sim.lineage.genes.climate,'house'))+' upkeep'))
  assert.deepEqual(w,saved)
})

test('adoption advice follows readiness while genetic distance and isolation stay separate',()=>{
  const {w,a,n}=family()
  Object.assign(n.sim.lineage,{divergence:34,recognition:58,isolation:100,speciated:true})
  let text=ancestryHTML(w)
  assert.match(text,/Divergence<b>34/)
  assert.match(text,/Scent<b>58/)
  assert.match(text,/Isolation<b>100%/)
  assert.match(text,/Scent gap 42 exceeds 18/)
  const trip=relocate(a,n,1)
  assert.match(ancestryHTML(w),/Wait for the first sister/)
  settle(a,n,{...trip,duration:40})
  text=ancestryHTML(w)
  assert.match(text,/Familiar after adoption/)
  assert.match(text,/Send 1 or 3 sisters/)
  assert.match(text,/data-act="site:house"/)
  assert.match(text,/data-act="visit:house"/)
  n.owner='kin'
  text=ancestryHTML(w)
  assert.match(text,/Reunite for 12 sugar/)
  assert.ok(!text.includes('data-act="visit:house"'))
})

test('a fallen branch is counted once, even if a new nest takes its place',()=>{
  const {w,n}=family()
  n.sim.over=true
  n.owner='wild'
  w.ledger[0].ended=196
  let html=ancestryHTML(w)
  assert.match(html,/Lost nests · 1/)
  assert.match(html,/Lost at 3:16/)
  assert.ok(!html.includes('data-act="site:house"'))
  assert.ok(!html.includes('Only the founding record'))
  n.sim=createGame(901)
  n.sim.lineage=inherit(site(w).sim.lineage,'house','shade',901)
  n.owner='us'
  html=ancestryHTML(w)
  assert.match(html,/Lost nests · 1/)
  assert.match(html,/Only the founding record survives/)
  assert.match(html,/Canopy walkers/)
  assert.equal(html.match(/data-act="visit:house"/g).length,1)
  assert.equal(ancestryHTML(JSON.parse(JSON.stringify(w))),html)
})

test('when the first queen falls the ledger retains the last selected generation across replacement',()=>{
  const {w,a,n}=family()
  w.active=n.id
  a.sim.over=true
  advance(w,1/30)
  const lost=w.ledger.find(l=>l.id==='home')
  assert.equal(lost.lastLineage.generation,250)
  a.sim=createGame(998)
  a.sim.lineage=inherit(n.sim.lineage,'home','mixed',998)
  a.owner='us'
  const archive=ancestryHTML(w).split('Lost nests · 1')[1]
  assert.match(archive,/Gen 250/)
  assert.match(archive,/Selection here used 4 sugar and 1 protein/)
  assert.ok(!archive.includes('Only the founding record'))
})

test('a flight separates the predicted cost from founder variation and later selection',()=>{
  const {w,a,n}=family()
  const h=n.sim.lineage.history.at(-1)
  const html=ancestryHTML(w)
  assert.match(html,/FOUNDING FLIGHTS/)
  const signed=x=>(x>0?'+':'')+x+'%'
  const expected=cost((a.sim.lineage.genes.climate+1)/2,n.id)
  const actual=cost(h.climate,n.id)
  assert.ok(html.includes('Expected '+signed(expected)+' · sampled '+signed(actual)))
  // A parent succession with no snapshot in this child's flight history
  // makes the estimate unknowable, even if that nest is still alive.
  h.generation++
  assert.match(ancestryHTML(w),/parent estimate unavailable/)
  assert.doesNotMatch(ancestryHTML(w),/Expected [+-]?\d+% · sampled/)
  h.generation--
  h.local=true
  assert.match(ancestryHTML(w),/Local warmer/)
  assert.doesNotMatch(ancestryHTML(w),/Sun runners/)
})

test('the branch identifies a real immigrant, its order override and the old settlement after replacement',()=>{
  const {w,a,n}=family()
  worker(n.sim)
  worker(n.sim)
  const b=n.sim.ants.find(v=>!v.rival&&v.id!==n.sim.player)
  assert.ok(b)
  const party=relocate(n,a,1,b.id)
  settle(n,a,{...party,duration:40})
  const immigrant=a.sim.ants.find(v=>v.origin===n.name)
  assert.ok(immigrant)
  const text=()=>ancestryHTML(w)
  assert.ok(text().includes('data-act="inspect:'+immigrant.id+'"'))
  assert.ok(text().includes('#'+b.number+' at Pantry Lane → Worker '+immigrant.number))
  a.sim.searchPolicy='fan'
  immigrant.task='scout'
  immigrant.reason='Sweeping unvisited ground · south'
  assert.match(text(),/Inherited Roam\. Your Fan out order sets her next search/)
  assert.match(text(),/Scouting now · Sweeping unvisited ground · south/)
  n.owner='kin'
  assert.doesNotMatch(text(),/branch-cost/)
  assert.match(text(),/branch-worker/)
  w.ledger[0].ended=196
  n.sim=createGame(901)
  n.sim.lineage=inherit(a.sim.lineage,'house','shade',901)
  n.owner='us'
  const [living,lost]=text().split('Lost nests · 1')
  assert.doesNotMatch(living,/branch-worker/)
  assert.match(lost,/branch-worker/)
  assert.match(lost,/Gen 251 · Sun runners/)
  assert.match(living,/Gen 251 · Canopy walkers/)
  // No invented origin if only a place name and a matching number remain.
  delete immigrant.career.homeSeed
  assert.doesNotMatch(text(),/branch-worker/)
})

test('crew comparisons use living adults after a new family is selected',()=>{
  const {w,a,n}=family()
  const crew=()=>ancestryHTML(w).match(/<table class="branch-cost">.*?<\/table>/)[0]
  const before=crew()
  lineageOrder(a.sim,'canopy')
  lineageOrder(a.sim,'era')
  assert.equal(crew(),before)
  const old=n.sim.ants.find(b=>!b.rival)
  old.career.inherited={climate:-1,search:'return',generation:0}
  assert.notEqual(crew(),before)
  assert.match(crew(),/>\+25%</)
})

test('a stronger migrant cannot displace the local veteran when comparing earlier and current families',()=>{
  const {w,a,n}=family()
  worker(n.sim)
  worker(n.sim)
  const party=relocate(n,a,1)
  settle(n,a,{...party,duration:40})
  const b=a.sim.ants.find(b=>b.origin===n.name)
  b.career.frame={size:1}
  const old=a.sim.ants.find(a=>!a.rival&&!a.origin)
  const html=livingFamilies(w,a)
  assert.match(html,/7 of 8 workers still follow an earlier family/)
  assert.match(html,/One migrant keeps her birth family/)
  assert.ok(html.includes('data-act="inspect:'+old.id+'"'))
  assert.ok(html.includes('data-act="inspect:'+b.id+'"'))
  const young=worker(a.sim)
  const current=livingFamilies(w,a)
  assert.ok(current.includes('data-act="inspect:'+old.id+'"'))
  assert.ok(current.includes('data-act="inspect:'+young.id+'"'))
  assert.ok(!current.includes('data-act="inspect:'+b.id+'"'))
})

test('only an active nest can inspect a migrant and the migrant alone is not a previous queen',()=>{
  const {w,a,n}=family()
  const trip=relocate(a,n,1)
  settle(a,n,{...trip,duration:40})
  assert.equal(livingFamilies(w,n),'')
  w.active=n.id
  assert.match(livingFamilies(w,n),/From Oak Hollow/)
  assert.doesNotMatch(livingFamilies(w,n),/earlier family/)
  w.active=a.id
  n.owner='kin'
  assert.equal(livingFamilies(w,n),'')
})

test('the Atlas distinguishes birth generations and follows career loads across adoption',()=>{
  const {w,a,n}=family()
  const veteran=a.sim.ants.find(b=>!b.rival&&b.id!==a.sim.player)
  veteran.career.delivered=12
  const young=worker(a.sim)
  const label=(id,b)=>expeditionHTML(w,id,'').split('chooseMigrant:'+id+':'+b.id+'"')[1]?.split('</button>')[0]
  assert.match(label(n.id,veteran),/Model Gen 0.*12 career loads/)
  assert.match(label(n.id,young),/Model Gen 250.*0 career loads/)
  const trip=relocate(a,n,1,veteran.id)
  settle(a,n,{...trip,duration:40})
  const arrival=n.sim.ants.find(b=>b.career?.originNumber===veteran.number)
  worker(n.sim)
  w.active=n.id
  assert.match(label(a.id,arrival),/Model Gen 0 · migrant.*12 career loads/)
  assert.equal(n.sim.stats.delivered,0)
  delete arrival.career.inherited
  assert.match(label(a.id,arrival),/Birth family unrecorded · migrant/)
})
