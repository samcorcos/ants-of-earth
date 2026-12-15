// Set up standing orders on an earned seven-nest victory, then stop issuing
// commands. Run tests/endurance.js on the resulting save for passive play.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,order,site,visit} from '../src/campaign.js'
import {pledgeOrder} from '../src/pledge.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const [input,output,policy]=process.argv.slice(2)
const lanes=[['creek','desert'],['house','coast'],['home','forest']]
assert.ok(input&&output&&['local','aid','pledge','both'].includes(policy),
  'node tests/empire.js victory.json profile.json local|aid|pledge|both')
const data=JSON.parse(readFileSync(input))
const w=data.realm
site(w).sim=data.s
assert.ok(w.won&&w.nodes.length===7&&w.nodes.every(n=>n.owner==='us'&&!n.sim.over))
const active=w.active
const end=Math.max(w.tick+120*30,4499*30)
console.log('Seed',w.seed,'policy',policy,'start',w.tick/30,'end',end/30)
for(;w.tick<end;){
  for(const [from,to] of lanes){
    const a=site(w,from),s=a.sim
    const aid=['aid','both'].includes(policy)&&a.aid!==to
    const fruit=['pledge','both'].includes(policy)&&!s.pledge&&s.foods
      .filter(f=>f.kind==='sugar'&&f.seen&&f.amount)
      .sort((p,q)=>Math.hypot(p.x-s.home.x,p.y-s.home.y)-Math.hypot(q.x-s.home.x,q.y-s.home.y))[0]
    if(!aid&&!fruit)continue
    assert.ok(visit(w,from))
    if(aid)console.log(w.tick/30,from,order(w,'aid',to))
    if(fruit)console.log(w.tick/30,from,pledgeOrder(w,to,fruit.id))
    assert.ok(visit(w,active))
  }
  for(let i=0;i<30;i++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}
for(const [from,to] of lanes){
  const a=site(w,from)
  if(['aid','both'].includes(policy))assert.equal(a.aid,to)
  if(['pledge','both'].includes(policy))assert.equal(a.sim.pledge?.to,to,'No known sugar source at '+from)
}
assert.ok(w.nodes.every(n=>n.owner==='us'&&!n.sim.over))
data.s=site(w).sim
delete site(w).sim
writeFileSync(output,JSON.stringify(data),{flag:'wx'})
