// A change in who leads a colony doesn't replace the workers at its gate.
// Existing parties know the nest they left. A new colony at the same site
// doesn't inherit their defenses, promises or returning relatives.
import {raiding,timeLeft,raidClock} from './raids.js'
import {partyNames} from './foray.js'

export const livingBranch=n=>!!n?.sim&&!n.sim.over&&(n.owner==='us'||n.owner==='kin')
const returnHome=(a,t)=>livingBranch(a)&&a.sim.seed===t.sourceSeed
export function migrationRecipient(a,n,t){
  if(livingBranch(n)&&n.owner==='us'&&n.sim.seed===t.destSeed)return n
  return returnHome(a,t)?a:null
}

// Same warning before committing and in Alerts while kin can still be backed.
export function independentArrival(w,n,t){
  if(!livingBranch(n)||t.to!==n.id||t.destSeed!=null&&n.sim.seed!==t.destSeed)return
  if(t.kind!=='move'&&t.kind!=='theft')return
  const seconds=timeLeft(t)
  if(t.kind==='theft'&&raiding(w,t)){
    const amount=n.sim.shaft?12:8
    return {priority:0,timing:t.field&&!t.raiders?raidClock(n.sim,t)+' · ends in '+seconds+'s':'Ends in '+seconds+'s',seconds,
      title:'Red raid · '+n.name,
      status:'The raid continues. Up to '+amount+' sugar at risk.',
      detail:'Local workers and guard posts still defend the entrance. Back this branch to lead them.'}
  }
  if(t.kind!=='move')return
  const a=w.nodes.find(b=>b.id===t.from)
  return {priority:2,seconds,title:partyNames(t.party)+' · '+n.name,
    status:returnHome(a,t)?'Due back at '+a.name+' if '+n.name+' stays independent.':
      'No home to return to. The party will be lost if '+n.name+' stays independent.',
    detail:'Back this branch before arrival to let the newcomers settle.'}
}

const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function releaseRisk(w,n){
  let html=''
  for(const t of w.trips){
    const risk=independentArrival(w,n,t)
    if(!risk){
      if(t.kind==='move'&&t.from===n.id&&returnHome(n,t)){
        const dest=w.nodes.find(b=>b.id===t.to)
        const stop=migrationRecipient(n,dest,t)
        html+='<p>'+escape(partyNames(t.party))+' · still due at '+escape(stop.name)+' in '+timeLeft(t)+'s.</p>'
      }
      continue
    }
    html+='<p class="alarm"><strong>'+escape(risk.title)+'</strong> · '+(risk.timing||risk.seconds+'s')+'. '+escape(risk.status)+' '+
      (t.kind==='move'?'Wait for arrival before release to let the newcomers settle.':risk.detail)+'</p>'
  }
  return html
}
