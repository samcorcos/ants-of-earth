// node tests/frontier-crowd.js  — two matched days in each of four worlds.
// The first day is AI-only. Founders all accept their own suggested landing.
import assert from 'node:assert/strict'
import {advance, apply, createRegion, register, snapshot} from '../server/region.js'
import {crowdTarget} from '../src/frontier.js'

const day=86400

function populate(w){
  advance(w,day)
  const group=[]
  for(let i=0;i<12;i++){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    const site=snapshot(w,p,'home').me.landing.id
    apply(w,p,{type:'found',to:site})
    apply(w,p,{type:'outpost',enabled:true})
    group.push({id:p.id,site,minutes:0,maxSites:0})
  }
  assert.equal(new Set(group.map(r=>r.site)).size,12)
  return group
}

// No omniscient planner. Recheck the same target from the player's local view.
function contest(w,row,opening){
  const p=w.players[row.id-1]
  const s=snapshot(w,p,'home')
  const from=s.nodes.find(n=>n.id===row.site && n.owner===p.id)
  if(!from || from.siegeUntil>s.tick)return
  const to=opening?crowdTarget(s,from):s.nodes.find(n=>n.id===row.target && n.guard!=null &&
    n.guard<5 && s.players.some(r=>r.id===n.owner && r.ai))
  if(!to)return
  row.target=to.id
  const waves=Math.min(Math.floor(to.guard/5)+1,Math.floor((from.guard-1)/5),Math.floor(s.me.stock/5))
  for(let i=0;i<waves;i++)apply(w,p,{type:'claim',from:from.id,to:to.id})
}

function compare(w,group,active){
  for(let m=0;m<1440;m++){
    if(!active && m===2){
      for(const [i,r] of group.entries()){
        const p=w.players[r.id-1]
        if(i%2 && w.nodes[r.site-1].owner===r.id && p.stock>=12)apply(w,p,{type:'duty',action:'start',to:r.site})
      }
    }
    if(active && m<2){
      const wait=m===0?45:30
      advance(w,wait)
      for(const row of group)contest(w,row,m===0)
      advance(w,60-wait)
    }else advance(w,60)
    for(const row of group){
      const held=w.nodes.filter(n=>n.owner===row.id).length
      if(held)row.minutes++
      row.maxSites=Math.max(row.maxSites,held)
    }
  }
  const count=f=>group.filter(f).length
  return {mode:active?'inspect':'alternate nurses',expanded:count(r=>r.maxSites>1),hour8:count(r=>r.minutes>=480),day:count(r=>r.minutes===1440)}
}

// Use two seconds per checkpoint and one to teach. Both trials start when
// the two incoming claims become visible. No new orders after teaching.
function rescue(w,{site,id},route){
  const n=w.nodes[site-1], p=w.players[id-1]
  advance(w,30)
  const arrivals=snapshot(w,p,'home').routes.filter(r=>r.type==='claim' && r.to===site && r.arrival===day+41)
  assert.equal(arrivals.length,2)
  for(const step of route){
    advance(w,2)
    apply(w,p,{type:'scout',to:site,step})
  }
  if(route.length){
    advance(w,1)
    apply(w,p,{type:'teach',to:site})
  }
  advance(w,day+41-w.tick)
  const guards=n.owner===id?n.guard:0
  while(w.tick<day*2 && n.owner===id)advance(w,1)
  return {guards,loss:w.tick-day}
}

// A fogged AI, a player, an absent link and a pact partner all yield more
// than the only lawful suggestion. The warning wins over any new expedition.
function checkAdvice(){
  const home={id:1,region:0,owner:1,links:[2,3,4,5,6]}
  const s={wild:1,me:{id:1},players:[2,4,5].map(id=>({id,ai:true})),
    deals:[{accepted:true,from:4,to:1}],routes:[],
    nodes:[home,...[2,3,4,5].map(id=>({id,owner:id,region:0,guard:id===2?null:5,yield:id===5?1:4}))]}
  assert.equal(crowdTarget(s,home).id,5)
  s.routes=[{type:'claim',owner:3,to:1,arrival:10}]
  assert.equal(crowdTarget(s,home),undefined)
  s.routes=[]
  s.nodes.pop()
  assert.equal(crowdTarget(s,home),undefined)
}
checkAdvice()
const results=[]
for(const seed of [52,62,72,82]){
  const w=createRegion(seed)
  const group=populate(w)
  if(seed===72 || seed===82){
    const row=group[seed===72?0:2]
    const trials=[[],[1,2,3,6],[4,5,6]].map(path=>rescue(structuredClone(w),row,path))
    console.log(seed,'no help / Moss / Root',trials)
    assert.deepEqual(trials.map(r=>r.guards),[0,2,4])
    assert.ok(trials[2].loss>trials[1].loss && trials[1].loss>trials[0].loss)
  }
  const passive=compare(structuredClone(w),structuredClone(group),false)
  const active=compare(w,group,true)
  console.table([{seed,...passive},{seed,...active}])
  results.push({passive,active})
}
assert.ok(results.every(r=>r.active.expanded>r.passive.expanded))
assert.ok(results.some(r=>r.active.day>r.passive.day))
assert.ok(results.some(r=>r.active.day<r.passive.day))
