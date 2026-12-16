import {digTime} from './tunnels.js'
import {harvestHTML} from './harvest.js'
import {migrationTime,shoreNote} from './shoreline.js'
import {raidFor,raiding,raidClock,timeLeft} from './raids.js'
// A receiver's view of migration. All constraints and transfers use the
// ordinary expedition rules. Opening this panel never changes either worker.
import {adjacent,site,order,workers} from './campaign.js'
import {freeSpaces,readiness,travelRisk} from './migration.js'
import {returnedHome} from './descent.js'
import {plumAfterMove} from './migrant-plum.js'
import {eggWindow} from './brood.js'
import {icon} from './icons.js'

const esc = text=>String(text??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const control=(key,label,disabled=false)=>'<button data-act="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const local = s=>s.ants.filter(a=>!a.rival)
const digging = s=>local(s).find(a=>a.task==='dig'||(['tunnel','home'].includes(a.task)&&a.job==='dig')||a.afterDrop?.type==='dig')
const moving = (w,n)=>w.trips.filter(t=>t.kind==='move'&&t.to===n.id&&t.destSeed===n.sim.seed)
const eta = t=>Math.ceil((1-t.progress)*t.duration)
const donors = (w,n)=>w.nodes.filter(a=>a.owner==='us'&&a.sim&&!a.sim.over&&adjacent(a.id,n.id))
  .sort((a,b)=>Number(b.id===n.parent)-Number(a.id===n.parent))
const number = a=>String(a.number??a.id+1).padStart(2,'0')
const count = n=>n+(n===1?' worker':' workers')
const spaces = n=>n+(n===1?' space':' spaces')

export function invitationLesson(w){
  const n=site(w)
  if(!n.parent||!n.sim.rooms||!donors(w,n).some(a=>!readiness(a,n,1)))return
  return ['SUPPLY ROUTES','Room for sisters. Atlas also lets you send food or grant independence.','welcome','Invite sisters','workers']
}

export function inviteSisters(w,amount,from){
  const n=site(w)
  if(!n?.sim||n.owner!=='us'||n.sim.over||![1,3].includes(amount))return 'That invitation is unavailable.'
  const donor=donors(w,n).find(a=>a.id===(from??n.parent))
  if(!donor)return 'Only an occupied neighboring nest can send sisters.'
  // Scope the origin just for this command. The trips, log and nests remain
  // the live campaign objects, but no visit or worker handover takes place.
  return order({...w,active:donor.id},'move'+amount,n.id)
}

function chamber(s){
  const digger=digging(s)
  const player=local(s).find(a=>a.id===s.player)
  if(digger)return '<p>Worker '+number(digger)+' is '+(digger.task==='dig'?'digging · '+Math.floor(digger.progress*100)+'%':'heading to the dig site')+'. Finish the chamber for three more spaces.</p>'
  if(s.rooms&&freeSpaces(s)>=3)return ''
  if(s.rooms>=4)return '<p>All chambers are open. Free space before inviting another worker.</p>'
  if(!s.sugar)return '<p>Bring one sugar home to excavate three more spaces.</p>'
  if(!player||player.load||['feed','shaft','deposit','flee'].includes(player.task))return '<p>Finish the current task before starting a chamber.</p>'
  const action=player.auto?'Take control of Worker '+number(player):'Send Worker '+number(player)
  const context=player.task==='idle'?'':'. This replaces her current task'
  return '<div class="welcome-dig">'+control('dig','Dig here · 1 sugar')+
    '<span>'+action+context+'. A chamber adds three spaces after '+digTime(s)+'s of digging.</span></div>'
}

function danger(w,n){
  // Older journeys have only a theft deadline. Field raiders enter
  // earlier, and can still be here after their home has fallen.
  const raid=raidFor(w,n.id)||w.trips.find(t=>t.kind==='theft'&&t.to===n.id&&!t.field&&t.progress<1&&raiding(w,t))
  if(raid){
    if(!raiding(w,raid))return '<p class="welcome-risk">Red still at '+esc(n.name)+' · '+raidClock(n.sim,raid)+'. No theft possible. Workers can still be hurt.</p>'
    const clock=raid.field?'Raid · '+raidClock(n.sim,raid):'Raid in '+timeLeft(raid)+'s'
    return '<p class="welcome-risk">'+clock+' · '+n.defense+' guard posts · '+(n.sim.shaft?'two entrances':'one entrance')+'.</p>'
  }
  if(w.nodes.some(a=>a.owner==='red'&&adjacent(a.id,n.id)))return '<p class="welcome-risk">Red holds a neighboring site. Keep workers to defend the pantry.</p>'
  return ''
}

function choice(w,a,n,amount){
  const reason=readiness(a,n,amount)
  const left=workers(a.sim)-amount, sugar=a.sim.sugar-amount
  const projected=workers(n.sim)+(n.sim.incoming||0)+amount
  const opportunity=projected>=6?' · enough workers to found':projected>=4?' · enough workers to raid':''
  const threats=[]
  const risk=!reason&&travelRisk(a.sim,amount,migrationTime(a,n))
  if(risk)threats.push(risk)
  // The place is reserved now, even if the worker arrives after laying.
  let space=''
  if(!reason&&n.sim.firstClutch&&!n.sim.firstClutch.batch){
    const free=eggWindow(n.sim).free-amount
    if(free>=3)space=' · room for 3 eggs'
    else threats.push(free<1?'No space left for eggs':'Room left for '+free+(free===1?' egg':' eggs'))
  }
  const gain='<span class="welcome-gain">'+projected+' here'+opportunity+space+'</span>'
  if(left<4)threats.push('Raids need 4 workers')
  else if(sugar<5)threats.push('Raids need 5 sugar')
  const plum=!reason&&plumAfterMove(w,a,amount)
  if(left<6)threats.push(plum?'Regular flights need 6 workers':'Founding needs 6 workers')
  if(plum&&!plum.open)threats.push(plum.detail)
  if(sugar<1)threats.push('Pantry empty')
  const hint=reason?esc(reason.replace('workers here','workers there').replace('1 spaces','1 space')):
    count(left)+' and '+sugar+' sugar stay behind'+(plum?.open?'. '+plum.detail:'')
  return '<div>'+control('invite:'+amount+':'+a.id,'Invite '+amount+' · '+amount+' sugar',!!reason)+
    (reason?'':gain)+'<span>'+hint+'</span>'+(!reason&&threats.length?'<span class="welcome-risk">'+threats.join('. ')+'.</span>':'')+'</div>'
}
function inbound(w,n){
  return moving(w,n).map(t=>{
    const names=t.party.map(b=>'#'+number(b)+' '+esc(b.role??'general')).join(' · ')
    return '<div class="welcome-party"><strong>From '+esc(site(w,t.from).name)+' · '+eta(t)+'s</strong>'+
      '<progress value="'+t.progress+'" max="1"></progress>'+names+'</div>'
  }).join('')
}

export function welcomeHTML(w,notice=''){
  const n=site(w),s=n.sim,free=freeSpaces(s)
  const neighbors=donors(w,n)
  const arrived=local(s).filter(b=>b.origin)
  const hatch=s.brood.filter(b=>b.stage==='pupa').map(b=>Math.ceil((1-b.progress)*240))
  const stake=!s.harvestSeat&&free===1?'The next egg can take this space. An invitation reserves it immediately.':''
  return `<div class="welcome">
    ${notice?'<p role="status">'+esc(notice)+'</p>':''}
    <p class="welcome-time">Time stops here. Close to let workers finish their jobs. If paused, press Space after closing.</p>
    <small>RECEIVING · ${esc(n.name)}</small>
    <h2>${count(workers(s))} · ${spaces(free)} free</h2>
    <div class="detail">${s.capacity} places · ${s.brood.length} brood · ${(s.incoming||0)+(s.outgoing||0)} held for journeys${hatch.length?' · Worker in ~'+Math.min(...hatch)+'s':''}</div>
    ${stake?'<p class="welcome-risk">'+stake+'</p>':''}
    ${danger(w,n)}${inbound(w,n)}
    ${harvestHTML(w,n)}
    ${chamber(s)}
    ${neighbors.length?'<p>Each sister moves permanently, bringing her job and experience. The selected worker stays behind.</p>':'<p>Connect a neighboring nest you control to bring workers here.</p>'}
    ${neighbors.map(a=>`<section>
      <small>${a.id===n.parent?'PARENT':'NEIGHBOR'} · ${esc(a.name)}</small>
      <b>${count(workers(a.sim))} · ${a.sim.sugar} sugar · ${migrationTime(a,n)}s away</b>
      ${shoreNote(a,n)?'<p>'+shoreNote(a,n)+'</p>':''}
      ${danger(w,a)}
      <div class="welcome-options">${choice(w,a,n,1)}${choice(w,a,n,3)}</div>
    </section>`).join('')}
    ${arrived.length?'<h2>Settled here</h2>'+arrived.map(a=>'<div class="list"><span>Worker '+number(a)+' · '+esc(a.role)+(returnedHome(s,a)?' · returned home':' from '+esc(a.origin))+'</span>'+control('inspect:'+a.id,'Inspect')+'</div>').join(''):''}
    <footer>${control('workers','Workers')}</footer>
  </div>`
}

// Show a single invitation while the daughter is young, then only for an
// active crossing. The Workers panel remains available after dismissal.
const dismissed=new WeakSet()
let ui
export function drawWelcome(w,hidden=false){
  const n=site(w),s=n.sim
  const trips=moving(w,n)
  const young=n.parent && w.time-n.born<240 && workers(s)<6
  if(hidden||document.getElementById('handoff')||(!trips.length&&(!young||dismissed.has(s)||!donors(w,n).length))){
    ui?.root.remove()
    return
  }
  if(!ui){
    const root=document.createElement('aside')
    root.id='welcome'
    root.className='glass'
    root.innerHTML='<button data-act="welcome">'+icon('workers')+'<span></span></button><button title="Hide invitation" aria-label="Hide invitation">'+icon('close')+'</button>'
    ui={root,label:root.querySelector('span'),close:root.lastElementChild}
    ui.close.onclick=()=>{dismissed.add(ui.sim);root.remove()}
  }
  ui.sim=s
  ui.close.hidden=!!trips.length
  if(!ui.root.isConnected)document.getElementById('shade').before(ui.root)
  const digger=digging(s)
  let label
  if(trips.length)label='Incoming · '+s.incoming+' · '+Math.min(...trips.map(eta))+'s'
  else if(digger)label=digger.task==='dig'?'Chamber · '+Math.floor(digger.progress*100)+'%':'Opening a chamber'
  else if(!s.rooms)label='Make room for sisters'
  else if(freeSpaces(s)<1)label='Invite sisters · nest full'
  else if(freeSpaces(s)===1 && donors(w,n).some(a=>!readiness(a,n,1)))label='Last space · invite or grow?'
  else if(donors(w,n).some(a=>!readiness(a,n,3)))label='Ready to invite 3 sisters'
  else if(donors(w,n).some(a=>!readiness(a,n,1)))label='Ready to invite 1 sister'
  else label='Invite sisters · waiting'
  if(ui.label.textContent!==label)ui.label.textContent=label
}
