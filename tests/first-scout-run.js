// Fresh yard, first trip proven on the sweet run and three loads of
// protein available. Use the same commands as the opening controls.
import assert from 'node:assert/strict'
import {campaign,site,advance} from '../src/campaign.js'
import {command,createGame,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {openingOrder,scoutGoal} from '../src/opening.js'
import {dump,load} from '../src/save.js'

export function start(seed=42){
  const s=createGame(seed),w=campaign(s,'trail'),a=s.ants[0]
  const follow=i=>{
    const f=s.foods[i]
    command(s,{type:'move',scentId:i,x:f.x,y:f.y,repeat:true,queue:!!a.load})
  }
  for(let tick=0;tick<120*30;tick++){
    if(tick===150)follow(0)
    if(s.stats.delivered&&!s.firstTrip){
      chooseTrip(s,0,true)
      assert.equal(s.firstTrip.repeat,true)
      follow(1)
    }
    if(a.load==='protein'&&!s.stats.fed&&!a.haul.feedOnce){
      command(s,{type:'feed',resume:true,queue:true})
      command(s,{type:'dig',queue:true})
    }
    tickWorld(s,w)
    if(scoutGoal(s,a)?.[2].startsWith('opening:early-')){
      delete site(w).sim
      return dump({s,realm:w})
    }
  }
  throw Error('No chance to scout at '+s.time+' '+s.message)
}

export function tickWorld(s,w){
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
export function race(raw,when,stop=300){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  const a=s.ants[0],seen=()=>s.foods.filter(f=>f.seen).map(f=>f.id)
  const r={seed:s.seed,when}
  const known=new Set(seen())
  r.found=[]
  for(let tick=s.tick;tick<stop*30;tick++){
    const act=scoutGoal(s,a)?.[2]
    if(when==='switch'&&act?.startsWith('opening:bring-')&&!r.swap){
      r.swap=+s.time.toFixed(2)
      openingOrder(s,act.slice(8),command)
      assert.ok(a.haul)
      r.patch=a.haul.source
    }
    if(!s.opening&&act?.startsWith('opening:early-')&&
      (when==='early'||when==='switch'||a.load==='protein'&&(when==='one'||when==='last'&&!s.foods[1].amount))){
      r.launch=+s.time.toFixed(2)
      openingOrder(s,act.slice(8),command)
      assert.ok(s.opening?.active)
    }
    tickWorld(s,w)
    for(const id of seen())if(!known.has(id)){
      known.add(id)
      r.found.push([id,+s.time.toFixed(2)])
    }
    if(s.stats.fed>1)r.second??=+s.time.toFixed(2)
    if(s.issued>2)r.third??=+s.time.toFixed(2)
    if(s.time>=180&&!r.stores)r.stores=[s.sugar,s.protein]
  }
  Object.assign(r,{sugar:s.sugar,protein:s.protein,fed:s.stats.fed,workers:s.issued,
    deliveries:s.stats.delivered,scout:s.opening?.finds,remaining:s.foods[1].amount,
    handoff:s.ants.find(b=>!b.rival&&b.number===2)?.career.delivered})
  return r
}
if(process.argv[1]?.endsWith('/first-scout-run.js')){
  for(const seed of (process.argv.length>2?process.argv.slice(2).map(Number):[42])){
    const base=start(seed)
    for(const when of ['normal','early','one','last','switch'])console.log(JSON.stringify(race(base,when)))
  }
}
