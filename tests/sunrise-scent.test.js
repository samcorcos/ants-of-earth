import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {deck,prepareSunrise} from '../src/sunrise.js'
import {returnCarrier} from '../src/mechanics/index.js'
import {ledgeScent} from '../src/sunrise-scent.js'
import {crossingPreview} from '../src/flood-walk.js'
import {planRoute} from '../src/trail.js'
import {point} from '../src/terrain.js'

// Isolate the local pickup callback using the marks from a real trip.
// The two-carrier campaign is in tests/sunrise-scent-run.js.
function trail(path=deck){
  const s=createGame(42)
  prepareHabitat(s,'creek')
  prepareSunrise(s)
  const f=s.foods[12]
  f.seen=true
  command(s,{type:'trail',id:12,points:path})
  assert.equal(ledgeScent(s,f,deck[1]),0)
  command(s,{type:'food',id:12})
  while(!s.stats.delivered&&s.time<90){step(s);tickHabitat(s)}
  assert.ok(f.taught)
  const a={auto:true,load:f.kind,...point(f)}
  s.ecology.phase='Water rising'
  return {s,a,f}
}

test('only a loaded independent worker on the same taught fruit reads the local water and scent',()=>{
  const {s,a,f}=trail()
  const scent=ledgeScent(s,f,deck[1])
  assert.ok(scent>14&&scent<25)
  assert.equal(returnCarrier(s,a,f),undefined) // A fixed trail still wins.
  command(s,{type:'trail',id:12,points:null})
  const before=structuredClone(s)
  const choice=returnCarrier(s,a,f)
  assert.match(choice.reason,/ledge scent/)
  assert.deepEqual(choice.path.slice(0,2),deck.slice().reverse())
  assert.deepEqual(choice.path.at(-1),s.home)
  assert.deepEqual(s,before)
  const restored=JSON.parse(JSON.stringify(s))
  assert.deepEqual(returnCarrier(restored,a,restored.foods[12]),choice)
  for(const change of [{auto:false},{load:null},{rival:true},{visiting:'garden'},{x:f.x+21}]){
    assert.equal(returnCarrier(s,{...a,...change},f),undefined)
  }
  for(const change of [{id:0},{seen:false},{taught:false}]){
    assert.equal(returnCarrier(s,a,{...f,...change}),undefined)
  }
  s.ecology.phase='Low water'
  assert.equal(returnCarrier(s,a,f),undefined)
  s.ecology.phase='Flood'
  assert.match(returnCarrier(s,a,f).reason,/Flood/)
  s.sunrise=false
  assert.equal(returnCarrier(s,a,f),undefined)
})

test('marks on the shortcut, one incidental crossing and distant marks alone cannot point out the ramp',()=>{
  const {s,a,f}=trail([])
  command(s,{type:'trail',id:12,points:null})
  assert.ok(s.trails.length>50)
  assert.equal(returnCarrier(s,a,f),undefined)
  const ledge=trail()
  const now=ledge.s.trails
  s.trails.push(now[2],...now.slice(11))
  assert.equal(returnCarrier(s,a,f),undefined)
  s.trails.push(...now.slice(0,11))
  assert.ok(returnCarrier(s,a,f))
  while(s.trails.length&&s.time<120)step(s)
  assert.equal(returnCarrier(s,a,f),undefined)
})

test('the Let ants choose hint needs fresh scent and announces the marked bonus only to a trail colony',()=>{
  const {s,f}=trail()
  s.lineage={species:'trail'}
  const plan=planRoute(s,f,deck)
  const hint=()=>crossingPreview(s,f,plan,false).tip
  assert.match(hint(),/ledge scent.*bonus chain/)
  s.lineage.species='guard'
  assert.doesNotMatch(hint(),/bonus chain/)
  f.taught=false
  assert.doesNotMatch(hint(),/ledge scent/)
  f.taught=true
  s.trails=[]
  assert.doesNotMatch(hint(),/ledge scent/)
})
