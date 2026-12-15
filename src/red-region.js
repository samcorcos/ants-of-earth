// An occupied foreign site runs the same Red workers and food patches as
// a contested yard. Keep the old n.stores number for Atlas and trip saves.
import {createGame,step} from './sim.js'
import {seasonForecast} from './seasons-long.js'

export function settleRed(w,n){
  const seed=(Math.imul(w.seed+1,733)+w.tick+79*n.index)>>>0
  n.groundSeed??=n.sim?.groundSeed??n.sim?.seed??(Math.imul(w.seed+1,733)+79*n.index)>>>0
  const s=createGame(seed,'oak',n.groundSeed)
  // Disable the absent player's nursery. No dummy colony can hatch, starve
  // into a game-over, teach trails or lobby for the same food.
  s.ants=s.ants.filter(a=>a.rival)
  Object.assign(s,{player:-1,brood:[],larvae:0,pupae:0,sugar:0,capacity:0,habitat:n.id})
  n.stores??=0
  s.rival.sugar=n.stores
  delete n.redVisits
  n.redNest=s
  return s
}

function weather(w,n,s){
  const f=seasonForecast(w,n)
  if(!f.level||f.phase==='calm'){
    delete s.climate
    return
  }
  const closed=f.level===2&&!f.peakIn&&f.peakLeft>0
  s.climate={closed}
  s.rival.energy+=s.ants.length*.09*f.level
  const cap=closed?0:f.level===2&&f.peakIn?3:14
  for(const fruit of s.foods)if(fruit.kind==='sugar')fruit.amount=Math.min(cap,fruit.amount)
}

export function redRegionStep(w,n,dt,log){
  if(n.owner!=='red')return
  const s=n.redNest??settleRed(w,n),r=s.rival
  // A flight or a returning raiding party may have changed the Atlas store.
  r.sugar=n.stores
  if(w.tick%30===0)weather(w,n,s)
  step(s,dt)
  if(!s.ants.length&&!r.outgoing&&!r.brood.some(b=>b.stage==='pupa')){
    contestRed(n,true)
    n.owner='wild'
    n.stores=n.defense=0
    log(w,'Red lost the last worker at '+n.name+' · open to queens',n.id)
    return
  }
  // Enough surplus can restore one defense per minute. A rushed counter
  // attack buys time for another party, even if the first party is repelled.
  if(s.tick%1800===0&&s.ants.length>=3&&r.sugar>=10&&n.defense<5&&!(s.quiet>s.time)){
    r.sugar-=3
    n.defense++
  }
  n.stores=r.sugar
}

const healthy=a=>a.auto&&!a.load&&a.health>=.8&&a.task==='idle'
export function raidReady(n){
  const s=n.redNest
  return !!s&&n.owner==='red'&&s.ants.length>=4&&n.stores>=6&&!s.rival.outgoing&&
    !(s.quiet>s.time)&&s.ants.filter(healthy).length>=3
}

export function redDeparture(n){
  if(!raidReady(n))return null
  const s=n.redNest,team=s.ants.filter(healthy).slice(0,3)
  s.ants=s.ants.filter(a=>!team.includes(a))
  s.rival.outgoing=team.length
  n.stores-=4
  s.rival.sugar=n.stores
  return {redTeam:team,redSeed:s.seed}
}

// Neighboring territories are public. Pantry stocks and garrisons are not.
// A missing party is evidence of danger, without revealing how it failed.
export function redVictim(source,candidates,time){
  const known=source.redVisits
  let best,score=-Infinity
  for(const node of candidates){
    const visit=known?.[node.id]
    const value=visit?visit.payoff*Math.max(0,1-(time-visit.at)/560):0
    if(value>score){best=node;score=value}
  }
  return best
}

export function redReturn(n,t,outcome,amount=0){
  const s=n.redNest
  const active=t.local?n.sim?.seed===t.sourceSeed:s&&t.redTeam&&s.seed===t.redSeed&&n.owner==='red'
  if(active&&outcome!=='cancel'){
    n.redVisits??={}
    n.redVisits[t.to]={at:t.start+t.duration,payoff:outcome==='loot'?amount-4:-4}
  }
  if(!active||t.local)return ''
  const team=t.redTeam
  delete t.redTeam
  const loss=outcome==='scattered'?team.length:outcome==='guarded'?1:0
  s.rival.stats.lost+=loss
  s.rival.outgoing=0
  for(const a of team.slice(loss)){
    // Retain learned routes and personal work history. A remote engagement
    // teaches no food locations on this map and brings no free supplies.
    Object.assign(a,{inside:false,x:s.rival.x,y:s.rival.y,path:[],walked:[],crumbs:[],
      target:null,task:'idle',reason:'Back from the raid',wait:0,source:-1,raidMate:null})
    s.ants.push(a)
  }
  s.rival.sugar=n.stores
  return loss?' · Red lost '+loss+(loss===1?' worker':' workers')+' at '+n.name:''
}

export function contestRed(n,won,power){
  if(won){
    delete n.redVisits
    delete n.redNest
    return
  }
  if(!n.redNest||!power)return
  n.stores=Math.max(0,n.stores-2)
  n.redNest.rival.sugar=n.stores
  n.redNest.quiet=n.redNest.time+120
}

export function redRegionHTML(n){
  const s=n.redNest
  if(!s)return ''
  const r=s.rival
  const status=r.outgoing?'Three workers away. Intercept them at your entrance.':
    s.quiet>s.time?'Raids and repairs halted for '+Math.ceil(s.quiet-s.time)+'s.':
    raidReady(n)?'Enough workers and sugar to raid.':
    'Raiding needs four workers, three free, and six sugar.'
  return '<p>'+s.ants.length+' workers here · '+r.stats.delivered+' loads delivered · '+r.stats.lost+' lost.<br>'+
    status+' A contest costs Red up to two sugar and stops new raids and repairs for two minutes.</p>'
}
