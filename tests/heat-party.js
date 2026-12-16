// From Three plums before the raid. Compare only paid Guard entrance and
// Contest orders. Optionally export ordinary paused saves for a client replay.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,site,order,workers} from '../src/campaign.js'
import {muster} from '../src/foray.js'
import {initHistory,recordHistory} from '../src/history.js'
import {step} from '../src/sim.js'
import {dump,load} from '../src/save.js'

const {s,realm}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))))
site(realm).sim=s
initHistory(s)
const start=realm.time
const elapsed=w=>Math.round((w.time-start)*30)/30
const until=120
function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
function save(w){
  const n=site(w)
  return dump({s:n.sim,realm:{...w,nodes:w.nodes.map(p=>p===n?{...n,sim:undefined}:p)}})
}
function summary(w){
  const n=site(w),s=n.sim,r=site(w,'garden'),failure=s.history.firsts.setback
  return {heat:s.history.won,setback:failure&&[Math.round((failure.time-start)*30)/30,failure.text],
    site:r.owner,defense:r.defense,posts:n.defense,workers:workers(s),sugar:s.sugar,protein:s.protein,
    delivered:s.stats.delivered,lost:s.stats.lost}
}
function trial(raw,at,posts,hold){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  const home=site(w),rose=site(w,'garden')
  const opening={at,posts,hold,sugar:s.sugar,defense:rose.defense,redSugar:rose.stores}
  for(let i=0;i<posts;i++)order(w,'defend',home.id)
  assert.equal(home.defense,posts)
  const expected=muster(home)
  const crew=hold?expected.smaller:expected
  assert.ok(crew&&!crew.reason)
  const sent=order(w,'raid',rose.id,hold?'hold':undefined)
  assert.match(sent,/contesting Rose Garden/)
  const trip=w.trips.at(-1)
  assert.equal(trip.power,crew.power)
  assert.deepEqual(trip.party,crew.party)
  assert.equal(s.sugar,opening.sugar-4*posts-5)
  const launch={team:trip.party.map(a=>a.number),power:trip.power,workers:workers(s),sugar:s.sugar}
  const outcome={floor:s.sugar}
  for(let i=at*30;i<until*30;i++){
    tick(w)
    outcome.floor=Math.min(outcome.floor,s.sugar)
    if(rose.defense>opening.defense)outcome.repair??=elapsed(w)
    if(trip.progress===1)outcome.arrival??=elapsed(w)
    if(!s.outgoing)outcome.returned??=elapsed(w)
  }
  for(const a of trip.party)assert.equal(s.ants.filter(b=>b.id===a.id).length,1)
  console.log(JSON.stringify({opening,launch,outcome,...summary(w)}))
}
const checkpoints=new Map(),available=[]
for(let t=0;t<until;t++){
  const home=site(realm),rose=site(realm,'garden'),m=muster(home)
  const extra=Math.max(0,rose.defense-m.power)
  if(!m.reason&&workers(s)-m.party.length>=8&&home.defense+extra<=3&&s.sugar-5-4*extra>=3)available.push(t)
  if([51,56,67,68].includes(t)){
    const raw=save(realm)
    checkpoints.set(t,raw)
    if(process.argv.includes('--saves'))writeFileSync('heat-party-'+t+'.json',raw)
  }
  for(let i=0;i<30;i++)tick(realm)
}
console.log(JSON.stringify({available,baseline:summary(realm)}))
if(process.argv.includes('--queens')){
  const {compareQueens}=await import('./heat-queen.js')
  compareQueens(checkpoints.get(56))
}else for(const [at,posts,hold] of [[51,2,false],[56,1,false],[56,2,false],[56,2,true],[56,3,true],
    [67,2,true],[68,2,false],[68,2,true],[68,3,true]])trial(checkpoints.get(at),at,posts,hold)
