// node tests/relay-choice.js [--save FILE]
// One Oak Hollow campaign at 30 Hz, then fork at the same plum 20 s apart.
// Branches run 125 s, reloading their own colony after 55 s. No map edits.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {satelliteOrder,relayOffer} from '../src/satellite.js'
import {opening,pack,restore,tick} from './relay-yard.js'

const {values}=parseArgs({options:{save:{type:'string'}}})
function play({raw,t},x,choice){
  let w=restore(raw),s=site(w).sim
  const id=17
  const fruit=()=>s.foods[id]
  const available=fruit().amount,paid=s.stats.delivered
  assert.equal(fruit().name,'Plum')
  command(s,{type:'trail',id,points:[{x,y:Math.round(1200-(x-1150)*.23)}]})
  const offer=relayOffer(s,fruit())
  const [auto,turn]=offer.sites
  const pair=[offer.picker.number,offer.porter.number]
  assert.ok(turn.pick<auto.pick&&turn.haul>auto.haul)
  if(choice==='focus')command(s,{type:'assign',id})
  else if(choice!=='general'){
    assert.match(satelliteOrder(s,choice==='turn'?id+'-at-1':id),/picks fruit/)
    assert.deepEqual(s.satellite.cache,(choice==='turn'?turn:auto).cache)
  }
  let waiting=0,full=0,last
  const pickups=[]
  for(let i=0;i<125*30;i++){
    if(i===55*30)w=restore(pack(w))
    s=site(w).sim
    const r=s.satellite
    if(r){
      last=r
      if(r.loads.length)waiting++
      if(r.loads.length===2)full++
    }
    const portions=fruit().amount
    tick(w)
    assert.ok(!s.over)
    if(fruit().amount<portions){
      const atPlum=s.ants.filter(a=>a.source===id&&a.load&&Math.hypot(a.x-fruit().x,a.y-fruit().y)<3)
      pickups.push([Math.round(i/3)/10,atPlum.map(a=>a.rival?'Red':a.number)])
    }
  }
  const end=s.satellite||s.lastRelay||last
  return {t,x,choice,pair,available,auto:[auto.pick,auto.haul],turn:[turn.pick,turn.haul],
    cacheTime:Math.round(waiting/30),fullTime:Math.round(full/30),passed:end?.passed||0,
    stolen:end?.stolen||0,lost:end?.lost||0,deliveries:s.stats.delivered-paid,sugar:s.sugar,
    protein:s.protein,redSugar:s.rival.sugar,left:fruit().amount,pickups}
}
const early={t:820,raw:opening(820)}
const world=restore(early.raw)
for(let i=0;i<20*30;i++)tick(world)
const late={t:840,raw:pack(world)}
if(values.save)writeFileSync(values.save,late.raw)
const compare=branch=>Object.fromEntries(['general','focus','auto','turn'].map(choice=>{
  const row=play(branch,1720,choice)
  console.log(JSON.stringify(row))
  return [choice,row]
}))
const first=compare(early),second=compare(late)
assert.ok(first.turn.passed<first.auto.passed&&first.turn.sugar<first.auto.sugar)
assert.ok(second.turn.passed>second.auto.passed&&second.turn.sugar>second.auto.sugar)
assert.ok(second.turn.fullTime>second.auto.fullTime)
const exposed=play(early,1786,'turn')
console.log(JSON.stringify(exposed))
assert.ok(exposed.stolen>0)
