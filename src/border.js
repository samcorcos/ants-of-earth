import {inboundSugar} from './cargo.js'
export {inboundSugar}
import {dist} from './terrain.js'

// One contested shortcut, with a scent at the food and independent testimony
// at each nest. The public map knows the occupied sites, never rival stores.
export function initBorder(s){
  if(s.time===0&&s.mode==='oak'&&!s.border)s.border={food:17,marks:0}
}

export function stamp(s,a,f){
  const b=s.border
  delete a.crossed
  if(!b||b.done||a.visiting||f.id!==b.food)return
  const step=a.rival?-1:1
  b.marks=Math.max(-3,Math.min(3,b.marks+step))
  a.crossed={strength:b.marks*step,at:s.time,number:a.number}
}

export function witness(s){
  const b=s.border
  if(!b||b.done)return
  const f=s.foods[b.food]
  if(f.fell){b.done=true;return}
  if(!f.seen)return
  if(s.ants.some(a=>!a.rival&&!a.inside&&dist(a,f)<180)){
    if(!b.view)b.view={}
    b.view.at=s.time
    b.view.marks=b.marks
  }
  // One optional introduction after the worker handoff. A loaded scout's
  // first contact takes precedence over either phase of this opportunity.
  if(b.view&&!busy(s)&&(!s.history?.handoff||s.history.handoff.dismissed)&&roster(s)>=3){
    b.intro??=s.time
    if(b.ours?.strength===3)b.review??=s.time
  }
}
const busy=s=>s.track?.offer||s.track?.mission||s.track?.report||s.opening?.active||s.incursion
const roster=s=>s.ants.filter(a=>!a.rival).length

export function recount(s,a){
  const b=s.border
  const note=a.crossed
  delete a.crossed
  if(!b||b.done||a.visiting||a.source!==b.food||a.load!=='sugar'||!note)return
  const side=a.rival?'red':'ours'
  if(!b[side]||note.at>b[side].at){
    if(!a.rival){
      if(s.stats.delivered===1)b.farFirst=true
      note.returned=s.time
    }
    b[side]=note
  }
}

export function challenge(w){
  const home=w.nodes[0],s=home.sim,b=s.border
  if(!b||b.done||s.over||home.owner!=='us')return
  const target=w.nodes.find(n=>n.id==='house')
  if(target.owner!=='wild'||w.trips.some(t=>t.to==='house'&&(t.kind==='red'||t.kind==='found'))){
    b.done=true
    return
  }
  if(b.red?.strength!==3)return
  const r=s.rival,residents=s.ants.filter(a=>a.rival&&!a.visiting).length
  if(!residents&&!r.brood.some(b=>b.stage==='pupa'))delete b.red
  return residents>=6&&(w.unlocked||r.seen)
}

export function trailPermit(w){
  const n=w.nodes[0],s=n.sim,b=s.border
  if(!b||b.done||b.ours?.strength!==3||n.owner!=='us'||s.over||w.active!=='home')return false
  return roster(s)>=4&&s.sugar>=10&&s.protein>=2&&
    !(n.ready>w.time)&&!w.trips.some(t=>(t.kind==='found'||t.kind==='red')&&t.to==='house')&&
    w.nodes.find(m=>m.id==='house').owner==='wild'
}

// Three returned marks preserve the option. A small nest can still use
// this visit to prepare the workers and stores needed for an actual flight.
// Only use the local roster and pantry, never the hidden ring or rival.
export function pantryStep(s){
  if(s.border?.ours?.strength!==3||s.border.done)return
  const short=roster(s)<4
  const brood={action:'stores',label:'Check brood',chip:'3/3 · Brood'}
  const food=s.rooms?{action:'orders',label:'Open Orders',chip:'3/3 · Orders'}:brood
  if(short&&s.larvae)return s.protein?
    {...brood,tip:'Feed a larva to raise another worker.'}:
    {...food,tip:'Find protein to feed a larva.'}
  if(s.sugar<10)return {...food,tip:'Bring sugar home for the flight.'}
  if(s.protein<2)return {...food,tip:'Bring home protein for the flight.'}
  if(short)return {...brood,tip:'Check when your next worker emerges.'}
}

export function passText(s){
  const b=s.border
  if(!b?.view||b.done||busy(s))return
  if(b.ours?.strength===3)return pantryStep(s)?.chip??'Review Pantry flight'
  if(!s.foods[b.food].amount)return
  const c=b.view.marks
  const where=s.time-b.view.at>2?'Last seen · ':''
  return where+(c===0?'Open':(c>0?'Us ':'Red ')+Math.abs(c)+'/3')+' · '+(s.focus===b.food?'Release':'Focus carriers')
}

// A worker can see a changed ring before a load reaches the pantry.
// Only returned reports qualify for flight. Never read b.marks from Orders.
export function plumReport(s){
  const b=s.border
  if(!b?.view||b.done||!s.foods[b.food]?.seen)return
  const count=b.ours?.at>b.view.at?b.ours.strength:b.view.marks
  const flight=b.ours?.strength===3
  const marks=(count<0?'Red ':'')+Math.abs(count)+'/3'
  const title='Border plum #'+(b.food+1)
  let next
  if(flight){
    const step=pantryStep(s)
    next='Flight needs 4 workers, 10 sugar, 2 protein.'+(step?' '+step.tip:'')
  }
  else if(s.ants.some(a=>!a.rival&&a.load==='sugar'&&a.crossed?.strength===3))
    next='Bring the marked load home to open the Pantry Lane shortcut.'
  else if(!s.foods[b.food].amount)
    next='Picked clean. The regular queen flight is still possible.'
  else if(count<0)next='Each pickup erases one Red mark. Then build three of yours.'
  else if(count===3)next='Bring a load home with all three marks for the shortcut.'
  else next=(count===2?'One more pickup':'Pick this plum '+(count?'twice more':'three times'))+' for a Pantry Lane shortcut at 4 workers.'
  return {food:b.food,title,marks,next,flight}
}

export function borderCard(s){
  const b=s.border
  if(!b?.view||b.hidden||b.done||busy(s))return ''
  const close='<button class="short-close" aria-label="Dismiss shortcut" data-act="hidePass">×</button>'
  // While she is the only forager, Focus needs Auto. Give her the direct
  // route back once she has actually banked the first load.
  if(b.farFirst&&s.time-b.ours?.returned<40&&roster(s)===1){
    const a=s.ants.find(a=>!a.rival)
    if(!a.auto&&a.task==='idle'){
      const r=plumReport(s)
      if(r&&(r.flight||s.foods[b.food].amount))return '<small>Border plum · '+r.marks+'</small>'+close+
        '<p>'+r.next+'</p>'+(r.flight?'<button data-act="site:house">Review flight</button>':
        '<button data-act="orders">Orders → Send me #'+(b.food+1)+'</button>')
    }
  }
  if(b.ours?.strength===3&&s.time-b.review<(b.shown?120:75)){
    const step=pantryStep(s)
    if(step)return '<small>Pantry Lane · 3/3 marks</small>'+close+
      '<p>'+step.tip+' Flight needs 4 workers, 10 sugar and 2 protein.</p>'+
      '<button data-act="'+step.action+'">'+step.label+'</button>'
    return '<small>Pantry Lane · 26s</small>'+close+
      '<p>A carrier reported three marks. Fly with four workers at home for 10 sugar and 2 protein.</p>'+
      '<button data-act="site:house">Review flight</button>'
  }
  if(!b.shown&&s.time-b.intro<55&&s.foods[b.food].amount)
    return '<small>Border plum #'+(b.food+1)+'</small>'+close+
      '<p>Each pickup erases one rival mark or adds yours. Bring three home for a Pantry Lane shortcut at 4 workers. Red can too.</p>'+
      '<button data-act="seePass">See plum</button>'
  return ''
}

export function borderHTML(w,n){
  if(n.id!=='house')return ''
  const s=w.nodes[0].sim,b=s.border
  if(!b)return ''
  // Use the worker's number at delivery. She may have died or been
  // renumbered in another nest by the time the queen takes off.
  const r=b.ours
  const named=r?.strength===3&&Number.isInteger(r.number)&&r.number>0&&r.number<=s.issued&&
    Number.isFinite(r.at)&&r.at>=0&&r.at<=r.returned&&Number.isFinite(r.returned)&&r.returned<=s.time
  const report=named?'At Oak Hollow, Worker '+String(r.number).padStart(2,'0')+' reported three plum marks.':''
  if(b.redLaunch!=null&&b.took!=null)return '<p>Both queens took the 26s shortcut. '+(report||'Each colony acted on its last report of three plum marks.')+'</p>'
  if(b.redLaunch!=null)return '<p>Red opened a shortcut here. A carrier brought word of three marks from the border plum. Each of your pickups could erase one.</p>'
  if(b.took!=null)return '<p>'+(report?report+' Your valley queen took that route.':'Your valley queen took the route opened by three plum marks at Oak Hollow.')+'</p>'
  if(b.done||!b.view||w.active!=='home'||n.owner!=='wild'||w.trips.some(t=>t.to===n.id&&t.kind==='found'))return ''
  if(b.ours?.strength!==3){
    const r=plumReport(s)
    if(!r)return ''
    return '<p>'+r.title+' · Last seen '+r.marks+'. '+r.next+'</p>'+
      (s.foods[b.food].amount?'<button data-act="orders">Open Orders</button>':'')
  }
  const ready=trailPermit(w)
  return '<section class="habitat"><small>Border plum · 3/3 · 26 seconds</small>'+
    '<p>'+(report||'The last load carried three marks.')+' A newer delivery can close the shortcut. At least four workers must stay home. Valley foragers soften strong specializations.</p>'+
    (ready?'<p'+(s.sugar<16?' class="alarm"':'')+'>'+(s.sugar<16?'Low reserve · '+inboundSugar(s):'')+'After flight · '+(s.sugar-10)+' sugar and '+(s.protein-2)+' protein.</p>'+
      '<button class="primary" data-act="flyPass">Send queen · 10 sugar + 2 protein</button>':
      '<p>'+(w.nodes[0].ready>w.time?'Next queen in '+Math.ceil(w.nodes[0].ready-w.time)+'s.':'Needs 4 workers, 10 sugar and 2 protein.')+'</p>')+
    '</section><small>Regular flights</small>'
}

// An unusually ripe plum on the first outing. Its faint scent reaches the
// entrance, but the colony learns nothing about the patch until a visit.
export function openingFork(s,a){
  return s.border&&!s.border.done&&!s.stats.delivered&&a?.number===1&&
    !a.load&&!a.inside&&dist(a,s.home)<140&&!s.foods[s.border.food].seen
}

export function farSweet(s,f,a){
  if(!s.border||s.border.food!==f.id||f.seen||a.inside||a.load)return false
  return openingFork(s,a)||!s.stats.delivered&&a.number===1&&
    a.task==='move'&&a.target&&dist(a.target,f)<1
}

export default {
  id:'border',habitat:'home',applies:s=>!!s.border,
  beforeSample:witness,
  beforePickup(s,a,f){
    if(s.border)stamp(s,a,f)
  },
  deposit(s,a){
    if(s.border&&a.crossed)recount(s,a)
  }
}
