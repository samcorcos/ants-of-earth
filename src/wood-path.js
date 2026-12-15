import {roseDuty} from './staffing.js'
import {dist} from './terrain.js'

// A player can reuse an assignment across branches. These rules don't
// change heritable traits or bypass the normal scent limits on migration.
export const paths=[
  {id:'stem',title:'Stem keepers',ending:'guard',
    goal:'In Rose Garden, protect aphids and put a second worker beside the tender to drive off a pair of ladybirds.',
    reward:'A Guard posted on the rose or Mojave stem can face two ladybirds alone. Each posted Guard eats for two while there.'},
  {id:'traveling',title:'Traveling guard',ending:'escort',
    goal:'At the rose, house or creek, make a settled migrant a Guard. Have her meet a laden sister out on the trail. Bring that load home.',
    reward:'A Guard alongside a laden sister covers other carriers close to her too. She eats for two while accompanying a load.'}
]

const resident=a=>!a.rival&&!a.visiting
const field=a=>resident(a)&&!a.inside&&a.task!=='flee'
const guard=g=>field(g)&&g.auto&&!g.load&&g.role==='guard'&&g.task==='escort'
const migrant=(s,g)=>resident(g)&&g.origin&&g.career?.homeSeed!=null&&g.career.homeSeed!==s.seed
const local=n=>n.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='guard'&&
  ['garden','house','creek'].includes(n.id)
const number=a=>'#'+String(a.number).padStart(2,'0')

// Capture workers when an event actually happens. A relief Guard may
// already have left the rose by the next regional update.
export function repelPair(s,stem){
  if(s.pathId!=='stem'||s.pathEarned||s.habitat!=='garden')return
  const near=a=>field(a)&&!a.load&&dist(a,stem)<90
  const tender=s.ants.find(a=>a.id===s.ecology.staff&&a.errand&&near(a))
  const other=s.ants.find(a=>a!==tender&&near(a))
  if(tender&&other)s.woodProof={id:'stem',started:s.pathStarted,text:'Tender '+number(tender)+' and '+number(other)+' drove off both ladybirds.'}
}

export function traceEscort(s,a){
  if(!['garden','house','creek'].includes(s.habitat)||!field(a)||dist(a,s.home)<110)return
  if(a.tripRecord.escort&&a.tripRecord.escort.started===s.pathStarted)return
  const g=s.ants.find(g=>g.escortId===a.id&&guard(g)&&migrant(s,g)&&dist(a,g)<110)
  if(g)a.tripRecord.escort={started:s.pathStarted,guard:number(g),carrier:number(a)}
}
export function escortedHome(s,trip){
  if(!trip.escort||trip.escort.started!==s.pathStarted||s.pathId!=='traveling'||s.pathEarned)return
  const {guard,carrier}=trip.escort
  s.woodProof={id:'traveling',started:s.pathStarted,text:'Migrant '+guard+' escorted '+carrier+' with '+trip.kind+'.'}
}
export function stepPath(w,p){
  if(w.species!=='guard'||p.completed!=null)return
  for(const n of w.nodes)if(local(n)&&n.sim.woodProof?.id===p.id&&n.sim.woodProof.started===p.started){
    p.completed=w.time
    p.story=n.name+' · '+n.sim.woodProof.text
    delete n.sim.woodProof
    return
  }
}

export function describePath(w,p){
  if(p.completed!=null)return p.story||'The colony uses this practice.'
  if(p.id==='stem'){
    const s=w.nodes.find(n=>n.id==='garden'&&local(n))?.sim
    if(!s)return 'Establish Rose Garden. Send or raise a second worker there.'
    const e=s.ecology,r=e.rose
    if(!e.policy)return 'Enable aphid protection in Rose Garden habitat orders.'
    const duty=roseDuty(s)
    if(duty.waiting)return duty.text
    if(r?.beetle?.pair&&!r.beetle.retreat)return 'Pair at the rose! Stand beside the tender with empty jaws.'
    return 'Leave honeydew to build up. Focus other fruit. Post a Guard on Honeydew in Workers → Wood ant patrol.'
  }
  let choice
  for(const n of w.nodes){
    if(!local(n))continue
    const cargo=n.sim.ants.find(a=>resident(a)&&a.tripRecord?.escort)
    if(cargo&&cargo.tripRecord.escort.started===p.started)return n.name+' · '+cargo.tripRecord.escort.guard+' met the carrier. Bring the load to the pantry.'
    for(const g of n.sim.ants)if(migrant(n.sim,g)){
      if(g.role==='guard'&&g.auto)return n.name+' · '+number(g)+' is a Guard. Send a sister for food and leave her escort free to roam.'
      if(!choice)choice=n.name+' · Set migrant '+number(g)+' to Guard in Workers.'
    }
  }
  return choice||'Bud a colony or move a worker to Rose Garden, Pantry Lane or Willow Creek.'
}

function posted(g,f){
  return guard(g)&&g.escortId==null&&g.target&&dist(g.target,f)<90&&dist(g,f)<90
}
function accompanying(s,g){
  return g.escortId!=null&&s.ants.some(a=>a.id===g.escortId&&field(a)&&a.load&&dist(a,g)<110)
}
export function holdPair(s,stem){
  return s.pathEarned&&s.pathId==='stem'&&s.lineage?.species==='guard'&&s.ants.some(g=>posted(g,stem))
}
export function coversOthers(s,g){
  return s.pathEarned&&s.pathId==='traveling'&&s.lineage?.species==='guard'&&guard(g)&&accompanying(s,g)
}
export function woodDues(s){
  if(!s.pathEarned||s.lineage?.species!=='guard')return 0
  const stem=s.habitat==='garden'?s.foods[3]:s.mesquite&&s.foods[s.mesquite.id]
  let extra=0
  for(const g of s.ants){
    if(s.pathId==='stem'?stem&&posted(g,stem):coversOthers(s,g))extra++
  }
  return extra
}
