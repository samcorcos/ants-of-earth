import {grainReady} from './grain-window.js'
import {muddy} from './natoma.js'

export const paths=[
  {id:'keepers',title:'Damp shelf keepers',ending:'mill',
    goal:'At two nests, assign a Nurse and open a damp shelf in Lineage. Keep her on Auto underground for its last 8 seconds of preparation and a meal.',
    reward:'An underground Nurse can open shelves twice as fast. Starting with her on duty costs one extra sugar when affordable. She stays off the trail.'},
  {id:'runners',title:'A runner changes nests',ending:'sow',
    goal:'Send one Carrier to two different patches. Move her in Atlas and have her deliver again at her new nest. Bring all three loads from dry ground during her seed gathering hours. Check Workers.',
    reward:'On dry fruit trips during gathering hours, Carriers trade one sugar for a second seed if both seeds fit and six sugar will remain.'}
]
const live=w=>w.nodes.filter(n=>n.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='seed')
const local=a=>!a.rival&&!a.visiting
const nurse=a=>local(a)&&a.inside&&a.auto&&!a.haul&&a.role==='nurse'
const served=s=>{
  const proof=s.lineage.economy.keptBy
  return proof&&proof.started===s.pathStarted?proof.number:null
}
const earned=s=>s.pathId==='keepers'&&s.pathEarned
const attending=(s,t)=>t.keeper!=null&&s.ants.find(a=>a.id===t.keeper&&nurse(a))
const tended=(s,t)=>t.startDuty===s.pathStarted&&t.tended>=8-1e-7

// Tending represents finding newly split seed coats in the damp stores.
// The faster preparation is a game rule, not accelerated germination.
export function fastShelf(s,n){
  return !!(earned(s)&&s.sugar>1+n/3&&s.ants.some(nurse))
}
export function shelfPace(s,t){
  return t.quick&&earned(s)&&s.ants.some(nurse)?2:1
}
export function tendShelf(s,t,dt){
  if(s.pathId!=='keepers'||s.pathEarned){
    delete t.keeper
    t.tended=0
    return
  }
  if(t.startDuty!==s.pathStarted){
    delete t.keeper
    t.startDuty=s.pathStarted
  }
  const worker=attending(s,t)||s.ants.find(nurse)
  if(!worker||worker.id!==t.keeper)t.tended=0
  t.keeper=worker?.id
  if(worker)t.tended+=dt
}
export function keeperMeal(s,t){
  if(s.pathId!=='keepers'||s.pathEarned||!tended(s,t))return
  const worker=attending(s,t)
  if(worker&&!served(s))s.lineage.economy.keptBy={number:worker.number,started:s.pathStarted}
}

// A runner's memory travels with her career through adoption. It does not
// become a trait of the queen or of future workers. Timely trips count as
// practice even when the granary is full, but never award surplus grain.
export function pathDelivery(s,l,trip,a){
  if(l.species!=='seed'||s.pathId!=='runners'||!trip.runner||a?.role!=='carrier'||!local(a)||!grainReady(s,a))return
  const f=s.foods[trip.source]
  if(!f||s.mode==='natoma'&&muddy(f.x,f.y))return
  const e=l.economy
  if(s.pathEarned){
    if(trip.kind==='sugar'&&s.sugar>6&&e.reserve+(e.tray?.n||0)<8+4*s.rooms){
      s.sugar--
      e.reserve++
      e.grain++
      e.extraSeeds=(e.extraSeeds||0)+1
    }
    return
  }
  const r=a.career.runner?.started===s.pathStarted?a.career.runner:null
  if(r?.qualified){
    if(s.habitat!==r.site)s.seedProof={...r,arrival:a.number}
  }else if(!r||s.habitat!==r.site||s.seed!==r.seed){
    a.career.runner={started:s.pathStarted,site:s.habitat,seed:s.seed,first:f.id,food:f.name,number:a.number}
  }else if(f.id!==r.first)r.qualified=true
}

// Keep the best next action visible if several sisters are training.
function leader(w,nests,p){
  let first,ready,inTransit,settled
  const consider=(a,where)=>{
    const r=a.career?.runner
    if(!r||r.started!==p.started)return
    const home=nests.find(n=>n.id===r.site&&n.sim.seed===r.seed)
    if(!home)return
    const name=home.name+' #'+r.number
    if(!r.qualified){
      if(where===home)first??=name+' returned from '+r.food+' '+(r.first+1)+'. Try a different patch.'
    }else if(!where)inTransit??=name+' traveling to her new nest.'
    else if(where===home)ready??=name+' ready. Switch to another sister and use Atlas → Choose which sister to send. The destination needs a chamber and a vacancy.'
    else settled??=name+' arrived at '+where.name+' as #'+a.number+'. Deliver a dry load as a Carrier during her gathering hours here.'
  }
  for(const n of nests)for(const a of n.sim.ants)if(local(a))consider(a,n)
  for(const t of w.trips)if(t.kind==='move')for(const a of t.party)consider(a)
  return settled||inTransit||ready||first||'Assign a Carrier in Workers. Return fruit or prey during her gathering hours. She can practice even with full stores.'
}
export function stepPath(w,p){
  if(p.completed!=null||w.species!=='seed')return
  const nests=live(w)
  if(p.id==='keepers'){
    const proof=nests.filter(n=>served(n.sim))
    if(proof.length<2)return
    p.story=proof.slice(0,2).map(n=>n.name+' #'+served(n.sim)).join(' and ')+' served sprouted seeds.'
  }else{
    for(const n of nests){
      const r=n.sim.seedProof
      if(!r||r.started!==p.started)continue
      const home=nests.find(h=>h.id===r.site&&h.sim.seed===r.seed)
      if(!home)continue
      p.story=home.name+' #'+r.number+' delivered at '+n.name+' as #'+r.arrival+'.'
      break
    }
    if(!p.story)return
  }
  p.completed=w.time
}
export function describePath(w,p){
  if(p.story)return p.story
  const nests=live(w)
  if(p.id==='keepers'){
    const notes=[]
    for(const n of nests){
      const s=n.sim,e=s.lineage.economy,t=e.tray
      if(served(s))notes.push(n.name+' #'+served(s)+' served')
      else if(t){
        const a=attending(s,t)
        const status=t.ripe?!tended(s,t)?'try another shelf':a?'waiting for a meal':'bring the same Nurse back':
          a?'#'+a.number+' tending '+Math.floor(t.tended)+'s':'needs a Nurse'
        notes.push(n.name+' · '+status)
      }
    }
    return notes.slice(0,2).join(' · ')||'At each nest assign a Nurse in Workers, then move three seeds to a damp shelf in Lineage.'
  }
  return leader(w,nests,p)
}
