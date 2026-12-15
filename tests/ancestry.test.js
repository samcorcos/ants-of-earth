import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,advance} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {inherit,lineageOrder,cost} from '../src/lineage.js'
import {relocate,settle} from '../src/migration.js'
import {ancestryHTML} from '../src/ancestry.js'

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
