import test from 'node:test'
import assert from 'node:assert/strict'
import {ordersHTML} from '../src/orders.js'
import {site} from '../src/campaign.js'
import {patchPlan} from '../src/patch-routes.js'
import {command} from '../src/sim.js'
import {opened} from './east-peach-run.js'

test('Orders quotes the same first Repeat as the map after the shaft opens',()=>{
  const w=opened('north'),s=site(w).sim,a=s.ants[0]
  const row=()=>ordersHTML(s,(key,label)=>label).split('data-site="0"')[1].split('</span></span>')[0]
  const p=patchPlan(s,s.player)
  const before=JSON.stringify(w)
  assert.ok(row().includes('~'+p.east.bridge+'s via main'),row())
  assert.equal(JSON.stringify(w),before)
  command(s,{type:'trail',id:0,points:[]})
  assert.ok(row().includes('~'+p.east.direct+'s via main'),row())
  const rival=s.ants.find(v=>v.rival)
  Object.assign(rival,{inside:false,visible:true,x:1250,y:1200})
  assert.match(row(),/Rival/)
  command(s,{type:'trail',id:0,points:null})
  assert.ok(row().includes('~'+p.east.seconds+'s via east'),row())
  assert.doesNotMatch(row(),/Rival/)
  Object.assign(rival,{x:1530,y:1220})
  assert.match(row(),/Rival/)
  rival.visible=false
  assert.doesNotMatch(row(),/Rival/)
  const idle=structuredClone(a)
  for(const status of [{task:'feed'},{afterDrop:{type:'dig'}},{inside:false},{health:.2}]){
    s.ants[0]={...idle,...status}
    assert.doesNotMatch(row(),/via main|via east/)
  }
  s.ants[0]=idle
  command(s,{type:'repeat',id:0})
  assert.doesNotMatch(row(),/via main|via east/)
})
