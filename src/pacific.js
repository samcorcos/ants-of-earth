// A separate island watch keeps the seven-site mainland graph intact.
// A cargo accident is a fictional event. No home location enters this model.
import {command,step} from './sim.js'
import {inherit,traits} from './lineage.js'
import {habitats,prepare,layout,depart} from './pacific-site.js'

export const monthName=m=>m===10?'November':'June'
export const trailName=id=>id==='road'?'Inland':id==='beach'?'Strand':'Delegate'
export const duration=45
const port=w=>w.nodes.find(n=>n.id==='coast')
const controlled=n=>n?.owner==='us'&&n.sim&&!n.sim.over
export const target=(id,m)=>id==='honolulu'?78:m===5?90:107
export function portReason(w){
  const n=port(w)
  if(!w.won||w.finale?.status!=='won')return 'Win a species finale first.'
  if(w.pacific)return 'This watch is already underway.'
  if(!controlled(n))return 'Reclaim Monterey Dunes.'
  if(!n.sim.ecology?.success)return 'Master the Monterey beach first.'
  if(n.sim.sugar<8||n.sim.protein<1)return 'Reserve 8 sugar and 1 protein at Monterey Dunes.'
  return ''
}
export function pacificHTML(w){
  if(!w.won)return ''
  const p=w.pacific
  const detail=p?habitats[p.id].name+' · '+(p.phase==='voyage'?'Cargo at sea':p.phase==='lost'?'Colony lost':p.residents+'/3 refuges intact'):
    portReason(w)||'Trace an accidental arrival from Monterey. Two shores, different rains.'
  return '<div class="habitat"><small>AFTER VICTORY · PACIFIC</small><h2>Two Shores</h2><p>'+detail+'</p><button data-act="pacific">'+(p?'Inspect island watch':'Explore the globe')+'</button></div>'
}
export function watchPort(w){
  const n=port(w)
  return controlled(n)&&n.sim.seed===w.pacific?.origin?n.sim.pacificWatch:null
}
function note(w,log,text){
  if(log)log(w,text,'coast')
  else{
    w.log.push({time:w.time,text,id:'coast'})
    if(w.log.length>80)w.log.shift()
  }
}
export function launchPacific(w,id,month,choice='auto'){
  if(!Object.hasOwn(habitats,id)||![5,10].includes(month)||!['auto','road','beach'].includes(choice))return 'Choose a port, season and trail.'
  const reason=portReason(w)
  if(reason)return reason
  const s=port(w).sim
  s.sugar-=8
  s.protein--
  s.pacificWatch={credit:false,debt:0,paid:0}
  const seed=(s.seed^habitats[id].seed^Math.imul(w.tick,65537))>>>0
  w.pacific={phase:'voyage',id,month,choice,origin:s.seed,seed,landAt:w.tick+30*duration,
    lineage:inherit(s.lineage,id==='hilo'?'forest':'desert',null,seed),
    residents:3,learned:{},history:[],wins:0,round:0}
  note(w,null,'Cargo watch · an unintended passenger bound for '+habitats[id].name+'.')
  return ''
}
export function choosePacific(w,choice){
  const p=w.pacific
  if(!p||p.phase==='lost'||!['auto','road','beach'].includes(choice))return false
  p.choice=choice
  return true
}

function tide(p){
  const place=layout(p.id,p.month),s=p.sim
  s.pacific.mm=place.mm
  // The colony starts with a short trail. Only completed observations
  // teach it to change its mind. A personal order applies to one window.
  p.route=p.choice==='auto'?(p.learned[p.month]||'beach'):p.choice
  p.choice='auto'
  p.start=s.tick
  p.base=s.stats.delivered
  p.first=null
  p.phase='survey'
  p.limit=target(p.id,p.month)+(p.round?4:0)
  p.round++
  Object.assign(s.foods[0],{amount:2,max:2,seen:true})
  command(s,{type:'role',id:s.player,role:'carrier'})
  depart({s,place},p.route)
}

function land(w,log){
  const p=w.pacific
  const {s}=prepare(p.id,p.month)
  s.seed=p.seed
  s.habitat=p.id==='hilo'?'forest':'desert'
  s.lineage=p.lineage
  delete p.lineage
  s.climate={closed:true}
  // No mainland enemies or invented sightings of island ant species.
  s.ants=s.ants.filter(a=>!a.rival)
  s.rival.brood=[]
  for(const f of s.foods)f.amount=0
  p.sim=s
  tide(p)
  note(w,log,habitats[p.id].name+' · an introduced colony competes for food. Inspect the island watch.')
}

function finish(w,log){
  const p=w.pacific,s=p.sim,seconds=(s.tick-p.start)/30
  const early=seconds<=p.limit
  const watch=watchPort(w)
  if(early){
    p.wins++
    if(p.wins===1&&watch){
      watch.credit=true
      note(w,log,'Pacific survey complete · Monterey has cover for one tide.')
    }
  }else if(p.residents>0){
    p.residents--
    s.sugar=Math.max(0,s.sugar-2)
    if(watch)watch.debt+=3
    note(w,log,habitats[p.id].name+' · a resident refuge lost its food.'+(watch?' Recovery costs 3 sugar at Monterey.':''))
  }
  p.learned[p.month]=early?p.route:p.route==='road'?'beach':'road'
  p.history.push({month:p.month,route:p.route,limit:p.limit,seconds,early})
  if(p.history.length>4)p.history.shift()
  p.phase='rest'
  p.month=p.month===5?10:5
  command(s,{type:'role',id:s.player,role:'nurse'})
}

export function advancePacific(w,dt,log){
  const p=w.pacific
  if(!p||p.phase==='lost')return
  if(p.phase==='voyage'){
    if(w.tick>=p.landAt)land(w,log)
    return
  }
  const s=p.sim
  if(p.phase==='rest'&&s.tick-p.start>=150*30)tide(p)
  step(s,dt)
  traits(s,dt)
  if(s.over){
    p.phase='lost'
    note(w,log,'The introduced island colony died out. The habitat record remains.')
    return
  }
  for(const a of s.ants)if(!a.rival&&a.id!==s.player&&a.role!=='nurse')command(s,{type:'role',id:a.id,role:'nurse'})
  if(p.phase!=='survey')return
  if(!p.first&&s.stats.delivered>p.base){
    p.first=(s.tick-p.start)/30
    command(s,{type:'assign',id:0})
    command(s,{type:'auto'})
  }
  if(s.stats.delivered>=p.base+2)finish(w,log)
}
