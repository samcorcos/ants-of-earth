import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mature} from './mature.js'
import {run} from './wood-path-run.js'
import {campaign,launch,site,visit,order} from '../src/campaign.js'
import {caretakerStep} from '../src/caretaker.js'
import {command,createGame,worker} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {ecologyHTML,reserveControls} from '../src/expedition.js'
import {ordersHTML} from '../src/orders.js'
import {colonyHTML,inspectorHTML} from '../src/roles.js'

const button=(_,label)=>label, row=label=>label

test('a tender can cost the last automatic forager, and one change of duty restores the line',()=>{
  const w=campaign(mature(42).s)
  launch(w,'garden',0)
  run(w,36)
  assert.ok(visit(w,'garden'))
  const s=site(w).sim
  assert.doesNotMatch(ecologyHTML(s),/last free forager/)
  run(w,180)
  const workers=s.ants.filter(a=>!a.rival)
  assert.equal(workers.length,2)
  const [first,second]=workers
  assert.doesNotMatch(ecologyHTML(s),/last free forager/)
  command(s,{type:'role',id:first.id,role:'nurse'})
  assert.match(ecologyHTML(s),/last free forager \(#02\).*Protect aphids/)
  ecologyOrder(s,'policy')
  assert.match(ecologyHTML(s),/last free forager \(#02\).*Cancel tender order/)
  run(w,25)
  assert.equal(s.ecology.staff,second.id)
  assert.match(inspectorHTML(s,second,button,row),/protects the rose/)
  assert.match(colonyHTML(s,button,row),/0 can forage.*1 can nurse/s)
  assert.match(ordersHTML(s,button),/Needs Auto.*No free forager/)
  const base=s.stats.delivered
  const idle=structuredClone(w),released=structuredClone(w),manual=structuredClone(w)
  const open=site(released).sim,trip=site(manual).sim
  ecologyOrder(open,'policy')
  assert.match(colonyHTML(open,button,row),/1 can forage.*2 can nurse/s)
  command(trip,{type:'food',id:3})
  run(released,60)
  run(manual,60)
  run(idle,60)
  assert.equal(site(idle).sim.stats.delivered,base)
  // Letting the tender leave banks more sugar but loses another aphid.
  // One personal trip preserves the stem while the next sister develops.
  assert.ok(open.sugar>trip.sugar&&trip.sugar>site(idle).sim.sugar)
  assert.ok(open.ecology.rose.lost>trip.ecology.rose.lost)
  assert.equal(trip.ecology.staff,second.id)
  command(s,{type:'role',id:first.id,role:'general'})
  assert.match(inspectorHTML(s,first,button,row),/only automatic forager/)
  assert.doesNotMatch(ecologyHTML(s),/No free forager/)
  run(w,60)
  assert.ok(s.stats.delivered>base)
  assert.equal(s.ecology.staff,second.id)
})

test('a rush warns about an unguarded raid here and counts only workers it can redirect',()=>{
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))))
  site(w).sim=s
  const render=()=>ordersHTML(s,button,undefined,w)
  assert.match(render(),/Red raid in 36s.*8 workers can switch now/)
  command(s,{type:'role',id:s.player,role:'scout'})
  assert.match(render(),/7 workers can switch now/)
  site(w).defense=1
  assert.doesNotMatch(render(),/gate open/)
  site(w).defense=0
  const rival=site(w,w.trips[0].from)
  rival.owner='wild'
  assert.doesNotMatch(render(),/Red raid/)
  rival.owner='red'
  w.trips[0].to='garden'
  assert.doesNotMatch(render(),/Red raid/)
})

test('a temporary reserve from delegated care never looks like a fixed order',()=>{
  const s=createGame(42)
  for(let i=1;i<7;i++)worker(s)
  const w=campaign(s),n=site(w)
  order(w,'delegate','home')
  caretakerStep(w,n,()=>{})
  assert.equal(s.reserve,32)
  assert.match(ordersHTML(s,button),/Delegated target 32 sugar/)
  assert.match(reserveControls(n),/Delegated target 32 sugar.*temporary.*Delegated care can raise Auto/)
  order(w,'reserve','home')
  assert.match(ordersHTML(s,button),/Fixed target 12 sugar/)
  assert.doesNotMatch(reserveControls(n),/temporary/)
})
