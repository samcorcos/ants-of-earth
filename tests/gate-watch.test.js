import assert from 'node:assert/strict'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {step,command} from '../src/sim.js'
import {advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {raidFor,timeLeft} from '../src/raids.js'
import {groupOrder,groupHTML,stepGroup} from '../src/groups.js'
import {load,dump} from '../src/save.js'

const heat=gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))).toString()
function restore(raw=heat){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function snapshot(w){
  return dump({s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)}})
}
function play(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function team(s){
  return s.group?.members.map(m=>s.ants.find(a=>a.id===m.id).number)
}
function start(w,size=2){
  const s=site(w).sim,t=raidFor(w)
  assert.equal(timeLeft(t),36)
  assert.equal(s.incursion,undefined)
  assert.match(groupHTML(s,t),/RED APPROACHING.*Red in 16s/)
  assert.match(groupOrder(s,'watch-1',t),/first/)
  assert.equal(s.gateWatch,undefined)
  groupOrder(s,'size-'+size,t)
  assert.match(groupOrder(s,'gate',t),/assigned/)
  assert.equal(s.gateWatch.size,0)
  assert.match(groupHTML(s,t),/ON THE NEXT RAID/)
  command(s,{type:'assign',id:12})
}
const result=w=>w.log.filter(e=>e.time>1500&&/scattered Red|Red took/.test(e.text)).at(-1)?.text

test('an early watch protects the peach rush and returns its actual workers after reload',()=>{
  let w=restore()
  start(w)
  assert.deepEqual(team(site(w).sim),[5,6])
  play(w,8)
  w=restore(snapshot(w))
  play(w,15)
  assert.ok(site(w).sim.incursion)
  assert.deepEqual(team(site(w).sim),[5,6])
  w=restore(snapshot(w))
  const s=site(w).sim
  play(w,14)
  assert.equal(s.group,null)
  assert.ok(s.ants.filter(a=>[5,6].includes(a.number)&&!a.rival).every(a=>a.auto&&a.role==='general'))
  assert.match(result(w),/scattered Red/)
  play(w,86)
  assert.equal(s.history.won,true)
  const late=restore(),r=site(late).sim
  command(r,{type:'assign',id:12})
  play(late,28)
  assert.match(groupOrder(r,'gate',raidFor(late)),/Need a free/)
  play(late,95)
  assert.match(result(late),/took 6 sugar/)
  assert.equal(r.history.won,false)
  assert.ok(r.sugar>10,'the eventual harvest cannot undo the setback')
})

test('repeat the defense at a second raid or keep the same sisters on a useful nearby trail',()=>{
  const w=restore()
  start(w)
  play(w,169)
  const old=snapshot(w)
  const fork=(target,watch)=>{
    const a=restore(old),s=site(a).sim
    assert.equal(raidFor(a),undefined)
    groupOrder(s,'watch-'+watch)
    if(target>=0)command(s,{type:'assign',id:target})
    const b=restore(snapshot(a)),r=site(b).sim
    play(b,12)
    assert.equal(raidFor(b)?.from,'garden')
    if(watch)assert.equal(team(r).length,watch)
    else assert.equal(r.group,null)
    play(b,58)
    assert.equal(r.group?.mode,undefined)
    return [result(b).split(' ').slice(0,2).join(' '),r.sugar,r.protein,r.stats.delivered]
  }
  const idle=fork(-1,0),alert=fork(-1,2)
  assert.equal(idle[0],'Red took')
  assert.equal(alert[0],'Your workers')
  assert.equal(alert[1]-idle[1],8)
  const beetle=fork(9,0),posted=fork(9,2)
  assert.equal(beetle[0],posted[0])
  assert.equal(beetle[0],'Your workers')
  assert.equal(beetle[1],posted[1])
  assert.ok(beetle[2]>posted[2]&&beetle[3]>posted[3])
})

test('dismissal holds through a reload, a canceled raid releases the party and a new founder does not inherit the alert',()=>{
  const w=restore()
  start(w)
  const s=site(w).sim,t=raidFor(w)
  groupOrder(s,'watch-2',t)
  const copy=restore(snapshot(w))
  groupOrder(s,'dismiss',t)
  const dismissed=restore(snapshot(w))
  play(dismissed,2)
  assert.equal(site(dismissed).sim.group,null)
  assert.equal(site(dismissed).sim.gateWatch.size,2)
  site(copy,t.from).owner='wild'
  assert.equal(raidFor(copy),undefined)
  play(copy,1)
  assert.equal(site(copy).sim.group,null)
  site(w).sim.seed++
  assert.equal(raidFor(w),undefined)
})

test('the standing watch has no right to personal trips, occupied jobs, nurses, carriers or an escort for worker zero',()=>{
  const w=restore(),s=site(w).sim,t=raidFor(w)
  start(w)
  groupOrder(s,'dismiss',t)
  groupOrder(s,'watch-4',t)
  const next={...t,start:t.start+100}
  const workers=s.ants.filter(a=>!a.rival)
  const jobs=[{auto:false},{load:'sugar'},{role:'nurse'},{role:'carrier'},{task:'escort',escortId:0},{haul:{}},{errand:'marker'},{nextJob:'dig'},{task:'dig'},{role:'scout'}]
  workers.forEach((a,i)=>Object.assign(a,{inside:false,task:'idle',auto:true,role:'general',load:null},jobs[i]))
  stepGroup(s,1/30,next)
  assert.equal(s.group,null)
  const selected=workers.find(a=>a.id===s.player)
  Object.assign(selected,{task:'idle',auto:true,role:'general',load:null})
  stepGroup(s,1/30,next)
  assert.deepEqual(team(s),[selected.number],'watching an idle worker on Auto must not reserve her')
  groupOrder(s,'dismiss')
  groupOrder(s,'watch-0')
  stepGroup(s,1/30,{...next,start:next.start+100})
  assert.equal(s.group,null)
})

test('an old escort preference cannot reserve off-duty workers across a reload',()=>{
  const w=restore(),s=site(w).sim
  start(w)
  groupOrder(s,'dismiss')
  groupOrder(s,'watch-4',raidFor(w))
  // Recreate the mixed duties at Oak Hollow's second alarm from Rose Garden.
  const workers=s.ants.filter(a=>!a.rival)
  for(const [i,a] of workers.entries()){
    const task=['scout','forage','idle','scout','escort','escort','tunnel'][i]||'home'
    Object.assign(a,{task,auto:true,role:'general',inside:task==='tunnel',load:task==='home'?'sugar':null,
      job:'exit',outbound:task==='tunnel'?{job:'escort',to:s.home,reason:'Escorting'}:null,
      escortId:i%2?0:workers[8].id})
  }
  const copy=restore(snapshot(w)),home=site(copy).sim
  stepGroup(home,1/30,{...raidFor(copy),start:w.time+100})
  assert.deepEqual(team(home)?.sort(),workers.slice(0,4).map(a=>a.number).sort())
})
