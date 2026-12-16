import {onRelay} from './relay-duty.js'
import {liftCue} from './lift-call.js'
import {dist} from './terrain.js'

export {relayPicker,onRelay} from './relay-duty.js'

const candidate=a=>a.auto&&!a.haul&&(!a.role||a.role==='general'||a.role==='carrier')
export const freeTender=(s,a)=>candidate(a)&&!onRelay(s,a)&&!a.inside&&!a.load&&['idle','scout','forage'].includes(a.task)
const number=a=>'#'+String(a.number??a.id+1).padStart(2,'0')
const local=s=>s.ants.filter(a=>!a.rival)

// A scout warning must offer the same backup the Call command can send.
export const canAnswerHelp=(s,a)=>a.id!==s.player&&a.auto&&!a.haul&&!a.rival&&!a.load&&!onRelay(s,a)&&
  !['feed','dig','shaft'].includes(a.task==='home'||a.task==='tunnel'?a.job:a.task)

// A tie goes to the first eligible worker in colony order, just as
// for the original stable distance sort. Previewing never assigns her.
export function helpResponder(s,caller){
  let nearest,distance=Infinity
  for(const a of s.ants)if(canAnswerHelp(s,a)){
    const d=dist(caller,a)
    if(d<distance){nearest=a;distance=d}
  }
  return nearest
}

// Match Call's live eligibility. A sister may finish a meal just after
// the automatic carrier would leave an unpaired beetle.
export function liftBlock(s,a){
  if(a.rival||a.id!==s.player||helpResponder(s,a))return
  const others=s.ants.filter(b=>!b.rival&&b!==a)
  if(!others.length)return
  if(others.length>1)return 'No free sister can answer'
  const b=others[0],job=b.task==='tunnel'||b.task==='home'?b.job:b.task
  const why=onRelay(s,b)?'on the fruit relay':b.haul?'on Repeat':b.load?'carrying '+b.load:job==='feed'?'feeding a larva':
    job==='dig'||job==='shaft'?'digging':'off Auto'
  return 'Worker '+String(b.number).padStart(2,'0')+' is '+why
}

export function waitForHelp(s,a){
  if(a.task!=='waiting')return
  const cue=liftCue(s,a,helpResponder(s,a))
  if(cue)return cue
  const why=liftBlock(s,a)
  if(!why)return
  if(a.auto&&!a.haul&&!a.grip)return ['Wait for a partner?',
    why+'. Auto moves on soon. Press T to wait longer. You’ll direct the next trip.','take:'+a.id]
  return ['Waiting at the beetle',why+'. Call with C when a sister is free or leave the beetle for later.']
}

// An assigned tender keeps her underlying role. Don't count her as a
// forager again until she is released. A new player order can supersede
// her errand before the next habitat update clears the old assignment.
export const onErrand=a=>a.auto&&a.errand&&(a.reason===a.errand||a.errand==='marker')
export const autoForager=a=>candidate(a)&&!a.visiting&&!onErrand(a)
export const freeForager=(s,a)=>autoForager(a)&&!onRelay(s,a)

export function roseCost(s){
  if(s.habitat!=='garden')return ''
  const ants=local(s)
  if(ants.length<2)return ''
  const tender=ants.find(a=>a.id===s.ecology.staff&&onErrand(a))
  const hands=ants.filter(a=>freeForager(s,a))
  if(tender&&!hands.length)return 'No free forager. Release the tender or give another worker General duty.'
  if(!tender&&hands.length===1)return 'Tending takes your last free forager ('+number(hands[0])+'). Keep another General on Auto or gather food yourself.'
  return ''
}

export function roseDuty(s){
  const ants=local(s),a=ants.find(a=>a.id===s.ecology.staff)
  if(ants.length<2)return {waiting:true,text:'Tender queued · needs 2 workers. '+(s.rooms?
    'Raise a sister or use Workers → Invite sisters.':'Wait for brood or dig first via Workers → Invite sisters.')}
  if(a?.errand&&a.auto&&!a.inside&&a.reason===a.errand){
    if(a.task==='guard')return {text:'Tender '+number(a)+' at the stem.'}
    if(a.task==='move')return {text:'Tender '+number(a)+' heading to the stem.'}
  }
  const text=ants.some(a=>freeTender(s,a))?'A free worker can leave when play resumes.':
    ants.some(a=>candidate(a)&&!onRelay(s,a))?'Waiting for a General or Carrier to go outside with empty jaws.':
    'Set a free General or Carrier to Auto in Workers.'
  return {waiting:true,text:'Tender queued · '+text}
}

export function chamberStatus(s){
  const ants=local(s)
  const a=ants.find(a=>a.task==='dig'||(['home','tunnel'].includes(a.task)&&a.job==='dig'))
  if(a)return 'Chamber · '+number(a)+(a.task==='dig'?' digging '+Math.floor(a.progress*100)+'%.':' going to dig.')
  if(ants.some(a=>a.afterDrop?.type==='dig'))return 'Chamber · digging after delivery.'
  const reason=ants.length<2?'needs 2 workers. For an early start, dig manually.':
    s.sugar<5?'store 5 sugar first.':
    ants.length+s.brood.length<s.capacity-1?'starts with one nursery space left or less.':
    !ants.some(a=>a.role==='general'&&a.auto&&!a.haul&&!a.errand&&!onRelay(s,a))?
      'free a General on Auto.':'next available General will dig.'
  return 'Chamber queued · '+reason
}
