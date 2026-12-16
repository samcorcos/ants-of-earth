import assert from 'node:assert/strict'
import test from 'node:test'
import {command,createGame,step,worker} from '../src/sim.js'
import {groupHTML,groupOrder,stepGroup} from '../src/groups.js'
import {dist} from '../src/terrain.js'
import {clashHint} from '../src/clash.js'
import {advance,campaign,site,visit} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load,dump} from '../src/save.js'

function run(s,seconds){
  for(let i=0;i<Math.round(seconds*30);i++){step(s);stepGroup(s)}
}
function clash(kind='open'){
  const s=createGame(),[a,red,other]=s.ants
  const guard=worker(s),f=s.foods[0]
  guard.role='carrier'
  const p=kind==='entrance'?s.rival:f
  f.seen=true
  Object.assign(a,{x:p.x,y:p.y,source:0,load:'sugar',health:kind==='fatal'?.31:1})
  Object.assign(red,{x:p.x+10,y:p.y,auto:false,task:'idle',load:'protein'})
  other.auto=false
  run(s,.2)
  return {s,a,guard,f,red}
}

test('a tied encounter reports both losses, not superior numbers',()=>{
  const {s,a,red}=clash()
  assert.equal(a.load,null)
  assert.equal(red.load,null)
  assert.equal(a.health,.65)
  assert.equal(s.clash.ours,1)
  assert.equal(s.clash.theirs,1)
  assert.match(s.events.find(e=>e.clash).text,/Tie .*sugar dropped/)
  assert.match(groupHTML(s),/1 vs 1 · tie.*Lost sugar.*Red lost protein/)
})

test('known entrance protection explains a lost fight and a survivor inherits control',()=>{
  const {s}=clash('entrance')
  assert.match(groupHTML(s),/1 vs 4.*entrance added two/)
  assert.doesNotMatch(groupHTML(s),/group:retry/)
  const {s:loss,guard}=clash('fatal')
  assert.equal(loss.player,guard.id)
  assert.match(groupHTML(loss),/Worker 01 .*lost.*following Worker 2/)
  assert.doesNotMatch(groupHTML(loss),/group:retry/)
})

test('wait for natural recovery and an escort, cross, deliver once, return to duties across a save',()=>{
  const {s,f}=clash()
  groupOrder(s,'retry')
  const copy=JSON.parse(JSON.stringify(s))
  for(const state of [s,copy]){
    const a=state.ants[0],b=state.ants.find(v=>v.role==='guard')
    assert.equal(b.career.delivered,0)
    run(state,6)
    assert.ok(a.health<1&&!state.group.retry.sent)
    for(let i=0;i<450&&!state.group.retry.sent;i++)run(state,1/30)
    assert.equal(a.health,1)
    assert.ok(dist(a,b)<100)
    assert.equal(a.source,f.id)
    run(state,22)
    assert.equal(state.group,null)
    assert.equal(state.clash.returned,true)
    assert.equal(b.role,'carrier')
    assert.equal(a.career.delivered,1)
  }
  assert.deepEqual(s,copy)
})

test('manual changes, an empty patch or a new fall cannot send a stale party',()=>{
  for(const action of ['cancel','move','empty','fall','role']){
    const {s,f,guard,a}=clash()
    groupOrder(s,'retry')
    if(action==='empty')f.amount=0
    else if(action==='fall')f.fell=s.time
    else command(s,{type:action,x:1080,y:1110,id:guard.id,role:'nurse'})
    run(s,2)
    assert.equal(s.group,null)
    assert.equal(guard.role,action==='role'?'nurse':'carrier')
    assert.notEqual(a.task,'forage')
  }
})

function retryCampaign(){
  const {s}=clash(),w=campaign(s),other=createGame(64)
  campaign(other)
  other.habitat='house'
  Object.assign(site(w,'house'),{owner:'us',sim:other})
  groupOrder(s,'retry')
  assert.ok(s.group.retry)
  return w
}
function tick(w){
  const active=site(w).sim
  step(active)
  recordHistory(active)
  advance(w,1/30)
}
function resume(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  const {s,realm}=load(dump({s:site(w).sim,realm:{...w,nodes}}))
  site(realm).sim=s
  return realm
}

test('a visit during retreat or after departure lets the party finish once and release the leader',()=>{
  const receipts=[]
  for(const depart of ['stay','retreat','outbound','return']){
    let w=retryCampaign(),s=site(w).sim
    if(depart==='outbound'){
      for(let i=0;i<600&&!s.group?.retry.sent;i++)tick(w)
      assert.ok(s.group?.retry.sent)
    }
    if(depart!=='stay'){
      assert.ok(visit(w,'house'))
      tick(w)
      assert.ok(s.group?.retry)
      w=resume(w)
      s=site(w,'home').sim
      if(depart==='return')assert.ok(visit(w,'home'))
    }
    const lead=s.ants.find(a=>a.id===s.player)
    const guard=s.ants.find(a=>a.role==='guard')
    for(let i=0;i<1200&&s.group;i++)tick(w)
    assert.equal(s.group,null)
    assert.equal(s.clash.returned,true)
    assert.equal(lead.career.delivered,1)
    assert.equal(lead.auto,w.active==='house')
    assert.equal(guard.role,'carrier')
    assert.ok(guard.auto)
    receipts.push(s.tick)
  }
  assert.equal(new Set(receipts).size,1)
})

test('depletion releases a regroup while away and an explicit order at home still takes precedence',()=>{
  for(const away of [true,false]){
    const w=retryCampaign(),s=site(w).sim,lead=s.ants[0]
    assert.ok(visit(w,'house'))
    tick(w)
    assert.ok(s.group?.retry)
    if(away)s.foods[0].amount=0
    else{
      assert.ok(visit(w,'home'))
      command(s,{type:'move',x:1080,y:1110})
    }
    tick(w)
    assert.equal(s.group,null)
    assert.equal(lead.auto,away)
    if(!away)assert.equal(lead.task,'move')
    assert.ok(!s.ants.some(a=>a.role==='guard'))
  }
})

test('a leader lost during a regroup leaves her surviving escort on its previous duty',()=>{
  const w=retryCampaign(),s=site(w).sim,lead=s.ants[0]
  const escort=s.ants.find(a=>a.role==='guard'),red=s.ants.find(a=>a.rival)
  assert.ok(visit(w,'house'))
  Object.assign(lead,{health:.3,cooldown:0})
  Object.assign(red,{x:lead.x+3,y:lead.y,auto:false,inside:false,cooldown:0,task:'idle'})
  for(let i=0;i<6&&s.ants.includes(lead);i++)tick(w)
  assert.ok(!s.ants.includes(lead))
  assert.equal(s.group,null)
  assert.equal(s.player,escort.id)
  assert.equal(escort.role,'carrier')
  assert.ok(escort.auto)
  assert.notEqual(escort.task,'escort')
  assert.ok(!escort.resumeWork)
})

test('only a second playable nest prompts a visit during regrouping',()=>{
  const w=retryCampaign(),s=site(w).sim,a=s.ants[0],other=site(w,'house')
  const hint=()=>clashHint(s,a,w)[1]
  assert.match(hint(),/You can visit another nest.*Stop to cancel/)
  other.owner='kin'
  assert.doesNotMatch(hint(),/visit/)
  other.owner='us'
  other.sim.incubation={}
  assert.doesNotMatch(hint(),/visit/)
  other.sim.incubation=null
  other.sim.over=true
  assert.doesNotMatch(hint(),/visit/)
})
