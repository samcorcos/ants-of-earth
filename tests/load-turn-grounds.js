// Synthetic matched races across ordinary grounds. Use the same private
// gate pair in each independent run. All orders are ordinary player actions.
// This is a headless simulation of arrival times, not a latency measurement.
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register} from '../server/region.js'
import {gateGroups,habitat,spot} from '../server/habitat.js'

function settle(w,site){
  const p=register(w)
  apply(w,p,{type:'lesson',species:'trail',actions:['forage','defend','defend','nurse','nurse','nurse']})
  apply(w,p,{type:'found',to:site})
  return {site,id:p.id}
}

function play(side,departure,mode){
  const w=createRegion(42),pairs=[],events=[]
  for(const g of gateGroups(w.nodes)){
    const upper=g.sites[side],lower=g.sites[side+2]
    if(!lower||w.nodes[upper-1].owner||w.nodes[lower-1].owner)continue
    const a=settle(w,upper),b=settle(w,lower)
    const {local}=spot(w,w.nodes[upper-1]),land=habitat(local.code)
    const {x,y}=land.crops[0],bend=side?594:306
    pairs.push({ground:g.id,cover:land.cover})
    for(const [p,i,t] of [[a,side,departure],[b,side+2,0]]){
      // Make a decision from the server's first observed leg. A departure
      // must be processed before its own follow-up. Keep ties stable.
      events.push({p,t,ground:g.id,body:{action:'move',x:bend,y:i<2?32:378}})
      events.push({p,t,ground:g.id,plan:true,i,x,y})
    }
  }
  while(events.length){
    events.sort((a,b)=>a.t-b.t)
    const {p,t,plan,i,x,y,ground,body}=events.shift()
    assert.ok(t>=w.tick)
    advance(w,t-w.tick)
    if(!plan){
      apply(w,w.players[p.id-1],{type:'forage',to:p.site,ground,...body})
      continue
    }
    const leg=w.grounds[ground].workers[i].leg
    assert.ok(leg&&!leg.blocked&&leg.end>t,'unavailable bend at '+p.site)
    if(i>=2&&mode==='queue'){
      events.push({p,ground,t:leg.end-1,body:{action:'after',turnEnd:leg.end,...leg.to,source:0}})
    }else{
      const offset=i<2?0:mode==='late'?1:mode==='cut'?-1:0
      events.push({p,ground,t:leg.end+offset,body:{action:'move',x,y}})
    }
  }
  assert.ok(w.tick<36)
  advance(w,36-w.tick)
  const comparison=structuredClone(w)
  const results=pairs.map(({ground,cover})=>{
    const actors=w.grounds[ground].workers
    // Ignore only the lower player's last input timestamp and momentary
    // pause at the waypoint. Leave every other actor and field unchanged.
    const b=comparison.grounds[ground].workers[side+2]
    delete b.last
    delete b.idle
    return {ground,cover,lower:actors[side+2].earned,upper:actors[side].earned}
  })
  return {comparison,results}
}

const total=rows=>rows.reduce((n,r)=>n+r.lower,0)
for(const side of [0,1])for(const departure of [2,3]){
  const direct=play(side,departure,'direct')
  const queue=play(side,departure,'queue')
  const late=play(side,departure,'late')
  const cut=play(side,departure,'cut')
  assert.deepEqual(queue,direct)
  const compare=other=>{
    const better=[],worse=[]
    for(const [i,a] of queue.results.entries()){
      const delta=a.lower-other.results[i].lower
      if(delta)(delta>0?better:worse).push(a.ground)
    }
    return {earned:total(other.results),queueBetter:better,queueWorse:worse}
  }
  console.log(JSON.stringify({side,departure,pairs:direct.results.length,earned:total(queue.results),
    late:compare(late),cut:compare(cut)}))
}
