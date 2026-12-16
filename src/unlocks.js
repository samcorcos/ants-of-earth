import {lidRisk} from './kitchen.js'
import {visibleWeb} from './webs.js'
import {raiding,inField} from './raids.js'

const linked=n=>n.id!=='home'&&n.owner==='us'&&n.sim?.rooms

// Share the same milestones between controls and shortcuts.
// Record milestones on the campaign so a death or a visit can't take tools away.
export function unlocks(s,w){
  const home=w.nodes.find(n=>n.id==='home')?.sim
  const frontier=!!home?.history?.won
  const all=w.showEverything??frontier
  const seen=w.lessons||{}
  const earned={
    workers:!!(seen.workers||home?.history?.firsts.sister||s.issued>=2),
    orders:!!(seen.orders||home?.rooms||s.rooms),
    rival:!!(seen.rival||home?.contact||s.contact||s.sighting||s.rival?.seen||s.clash||s.incursion),
    atlas:!!w.unlocked,
    network:!!(seen.network||w.nodes.some(linked)),
    summer:!!(seen.summer||frontier||s.history?.won),
    frontier:frontier&&!globalThis.document?.documentElement?.hasAttribute('data-solo')
  }
  const view={...earned,all,earned}
  if(all)for(const key in earned)if(key!=='frontier')view[key]=true
  // Border scent can buy one early departure. Do not strand a daughter
  // away from home or withhold control while her queen is flying.
  if(w.achieved?.flight||w.trips.some(t=>t.kind==='found'))view.atlas=true
  return view
}

export function initLessons(s,w){
  const {earned}=unlocks(s,w)
  if(!w.lessons){
    w.lessons={...earned}
    // A returning summer winner already knows the colony tools. The experiment
    // is new, so still offer it once, including for saves from older builds.
    delete w.lessons.frontier
  }
}

export const lessons={
  atlas:['ATLAS OPEN','Six workers can support a queen’s flight to a neighboring site.','campaign','Compare sites','map'],
  network:['SUPPLY ROUTES','A daughter dug her first chamber. Send food, move workers or grant independence.','campaign','View routes','map'],
  orders:['FIRST CHAMBER','The map icon in Orders sets the path for everyone’s future trips.','orders','Open Orders','order'],
  frontier:['SHARED FRONTIER','Try experimental site-level play from the menu.','frontier','Explore','map']
}

// Auto can finish the first room while the player is still at home.
// Open that daughter's page without changing who the player controls.
export function lessonFor(w,id){
  const lesson=lessons[id]
  if(id!=='network')return lesson
  const daughters=w.nodes.filter(linked)
  const n=daughters.find(n=>n.id===w.active)??daughters[0]
  if(!n)return lesson
  const [title,text,,label,icon]=lesson
  return [title,text,'site:'+n.id,label,icon]
}

// Local site pins, flight traffic and dispatch list all use the same view.
// Never mutate the campaign or hide an occupied settlement that needs help.
export function atlasView(w,view){
  // A canceled theft can stay on the campaign clock until withdrawal.
  // Only live attackers or the surviving visitors warrant a warning.
  const trips=w.trips.filter(t=>t.kind!=='theft'||t.progress<1&&(raiding(w,t)||inField(w,t)))
  if(view.network)return trips.length===w.trips.length?w:{...w,trips}
  const nodes=w.nodes.filter(n=>n.index<3||n.owner==='us'||n.owner==='kin')
  const shown=id=>nodes.some(n=>n.id===id)
  return {...w,localOnly:true,nodes,trips:trips.filter(t=>shown(t.from)&&shown(t.to))}
}

// Counters, deadlines and alternative methods stay in Habitat orders.
export function habitatGoal(s){
  const e=s.ecology,t=e.age%150
  switch(s.habitat){
    case 'garden':
      if(e.rose?.fresh)return 'Carry the white-ringed honeydew home. A fresh drop secures the garden.'
      if(t>=105)return 'Guard the rose before the next bloom. Your workers can keep ladybirds away from the aphids.'
      if(e.policy)return 'Watch the rose for a white ring. Carry that fresh honeydew home to secure the garden.'
      return 'Bring home four peach loads before rain. If time runs short, guard the rose for fresh honeydew.'
    case 'house':
      if(e.swept||t>=115)return 'Plan a quieter trail for the next breakfast. Busy trails draw attention.'
      if(e.kitchen?.coveredJam)return 'The diner covered the jam. Loaded workers can still finish. The lid comes off in '+(115-t)+'s.'
      if(e.policy&&t>=47&&t<115)return 'Auto jam trips pause for breakfast. Give a worker a direct order to risk a run.'
      if(lidRisk(s)&&!e.policy&&!e.kitchen.singleFile)return 'Two ants at the rim can alert the diner. Try Single file in Habitat Orders and steer clear of the watched edge.'
      if(e.harvest>=3||e.breakfast)return 'Keep workers off exposed tiles until breakfast ends. Cleaning would wipe away the jam.'
      return 'Bring home three jam loads or one during breakfast (65–115s). Stick to the edges to avoid a cleanup.'
    case 'creek':
      if(e.secured)return 'Keep sugar on the high bank through the flood. Even one unit will save the pantry.'
      if(t>=100)return 'Mark both ends of the log and deliver northward before the flood recedes. The log keeps your load dry.'
      return 'Build a dam or assign a porter before the flood. Keep at least one sugar safe on the high bank.'
    case 'desert':return 'Rest the workers through noon to avoid hot sand. Reach dusk with three workers and five sugar.'
    case 'forest':return 'Clear the vent during the spore bloom. Fresh air keeps mold out of the protein stores.'
    case 'coast':return 'Bank two beach loads before high tide. Seaweed marks the flood line.'
  }
}

// The nursery normally sends a hungry colony straight outside. During a
// manual dig the same click would throw away the worker's progress.
export const diggingChamber=a=>a?.task==='dig'||(a?.task==='tunnel'||a?.task==='home')&&a.job==='dig'

export function firstWorkerGoal(s,a,scents,pendingFood){
  if(s.habitat!=='home'||s.issued!==1||a.load)return
  if(diggingChamber(a)&&a.haul)return ['Making room','Digging costs 1 sugar for three more spaces. She’ll return to her food run when the chamber opens.']
  if(a.auto)return
  if(a.task==='home'&&a.job==='dig')return ['Returning to dig','Walking back empty. Digging costs 1 sugar for three spaces. A new food order cancels the dig.']
  if(diggingChamber(a))return ['Making room',
    'Finish digging to spend one sugar on three more spaces. '+(a.nextJob==='feed'?'Feeding comes next.':'Leaving now cancels the dig.')]
  if(!s.stats.delivered&&a.task==='move'&&pendingFood!=null)
    return ['Following the scent','Your worker will try to collect food when she reaches it. Click elsewhere to change course.']
  if(!scents&&a.task==='idle'&&!a.inside){
    if(!s.stats.delivered)return ['Find the first meal','Turn Scents back on with Q. Gold trails lead to sugar for your workers.']
    if(!s.stats.fed&&s.larvae&&!s.protein&&s.sugar>1)
      return ['A different appetite','Turn Scents back on with Q. A savory trail leads to protein for the larva.']
  }
}

export function goalText(text){
  const plain=text.replace(/\s*·\s*/g,', ').trim()
  if(plain.length<=140)return plain
  const first=plain.slice(0,140)
  const stop=first.lastIndexOf('. ')
  return stop>30?first.slice(0,stop+1):first.slice(0,first.lastIndexOf(' ')).trimEnd()+'…'
}

// Camera recovery, retreat from a beetle, and release from a job must
// remain possible even before the matching controls have been introduced.
export function lockedHint(s,w,type,a,{returning=false,backtrack=false}={}){
  const view=unlocks(s,w)
  switch(type){
    case 'campaign':
      if(!view.atlas)return 'Raise six workers to open the Atlas.'
      break
    case 'orders':case 'repeat':case 'plan':
      if(!view.orders&&!s.searchNest&&!visibleWeb(s)&&s.mode!=='natoma')
        return 'Dig a chamber to unlock Orders.'
      break
    case 'lens':case 'workers':case 'inspect':case 'help':case 'auto':case 'follow':
      if(type==='follow'&&returning||type==='help'&&backtrack||type==='auto'&&(a.auto||a.inspecting))break
      if(!view.workers)return 'The second worker unlocks '+({lens:'Macro view',workers:'worker duties',inspect:'Inspect',help:'Call',auto:'Auto',follow:'Follow'})[type]+'.'
      break
    case 'retreat':case 'groupPanel':
      if(!view.rival&&!s.group&&!s.gateWatch&&!w.trips.some(t=>t.kind==='theft'&&t.to===w.active))return 'Spot a rival to unlock Retreat and Field party.'
      break
    case 'missions':case 'lineages':case 'turns':
      if(!view.summer)return 'Survive the summer challenge to unlock '+({missions:'Missions',lineages:'Lineage',turns:'Turning points'})[type]+'.'
      break
  }
}
