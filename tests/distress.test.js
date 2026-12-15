import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {distressQueue,distressHTML,panelDistress,respond,coveredNotice} from '../src/distress.js'

function incident(){
  const w=campaign(createGame())
  w.unlocked=true
  const c=site(w,'creek')
  c.owner='us'
  c.sim=createGame(44)
  prepareHabitat(c.sim,'creek')
  Object.assign(c.sim.ecology,{age:79,phase:'Water rising'})
  w.active='creek'
  const home=site(w,'home')
  Object.assign(home.sim,{sugar:10,incursion:{entry:home.sim.home,ends:20}})
  site(w,'garden').owner='red'
  w.trips.push({kind:'theft',from:'garden',to:'home',duration:45,progress:25/45,destSeed:home.sim.seed},
    {kind:'move',from:'house',to:'creek',duration:40,progress:.95,party:[{number:3}]})
  return w
}

test('an arrival during a flood never displaces Lead defense, including on restore',()=>{
  const w=incident()
  assert.deepEqual(distressQueue(w).map(a=>[a.kind,a.seconds]),[['raid',20],['flood',21],['move',2]])
  w.trips.pop()
  w.log.push({text:'1 worker settled at Willow Creek',time:w.time,id:'creek'})
  assert.ok(coveredNotice(w.log.at(-1)))
  const restored=JSON.parse(JSON.stringify(w))
  assert.deepEqual(distressQueue(restored).map(a=>a.kind),['raid','flood','settled'])
  assert.match(panelDistress(restored),/intercept:home/)
  assert.match(distressHTML(restored),/1 worker settled at Willow Creek/)
  restored.time+=41
  assert.deepEqual(distressQueue(restored).map(a=>a.kind),['raid','flood'])
})

test('guard posts and dams charge the right stores and reject stale clicks',()=>{
  const w=incident(),home=site(w,'home'),creek=site(w)
  home.sim.shaft={x:10,y:5}
  respond(w,'post','home')
  assert.equal(home.sim.sugar,6)
  assert.equal(creek.sim.sugar,4)
  respond(w,'post','home')
  respond(w,'post','home')
  assert.equal(home.defense,2)
  assert.equal(home.sim.sugar,2)
  respond(w,'dam','creek')
  respond(w,'dam','creek')
  assert.equal(creek.sim.sugar,2)
  assert.ok(creek.sim.ecology.secured)
  assert.equal(w.active,'creek')
  home.sim.seed++
  assert.ok(!distressQueue(w).some(a=>a.kind==='raid'))
  home.sim.sugar=10
  home.defense=0
  respond(w,'post','home')
  assert.equal(home.sim.sugar,10)
})

test('peak warning respects the seasonal deadline and actual shelter economics',()=>{
  const w=incident()
  const n=site(w,'desert')
  n.owner='us'
  n.sim=createGame(52)
  Object.assign(n.sim,{sugar:18,protein:2})
  w.climateStart=4500
  const peak=()=>distressQueue(w).find(a=>a.kind==='peak')
  w.time=4769
  assert.equal(peak(),undefined)
  w.time++
  assert.equal(peak().seconds,90)
  const late=structuredClone(w)
  respond(w,'shelter','desert')
  assert.equal(n.sim.sugar,10)
  assert.equal(n.sim.protein,0)
  assert.equal(peak(),undefined)
  n.sim.sugar=7
  w.time=4860
  assert.match(peak().status,/Plum sheltered/)
  late.time=w.time
  respond(late,'shelter','desert')
  assert.equal(site(late,'desert').sim.sugar,18)
  assert.equal(w.active,'creek')
})
