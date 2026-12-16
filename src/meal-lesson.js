// Nursery stops are learned from the actual delivery and its nurse,
// never from an unrelated portion in the pantry or an unserved load.
import {workTime,pantryPath,nursePath} from './tunnels.js'
import {dist} from './terrain.js'
import {nursedAfter} from './meal-trace.js'

const nursery=nursePath.slice(pantryPath.length-1)
const walk=nursery.slice(1).reduce((ticks,p,i)=>ticks+Math.ceil(30*dist(p,nursery[i])/95),0)
const cost=s=>Math.round(workTime(s,'feed')+(2*walk+1)/30)
const key=(id,on)=>'teachMeals:'+id+':'+(on?'on':'off')

export function mealProof(s,n){
  const r=s.firstTrip
  return r?.repeat&&!r.blocked?servedMeal(s,n,s.foods[r.source]):undefined
}
export function servedMeal(s,n,f){
  if(s.over||s.issued!==1||s.habitat!=='home'||s.mode!=='oak'||s.stats.lost||
    s.searchNest||n?.id!=='home'||n.sim!==s||
    !s.brood.some(b=>b.stage==='pupa'))return
  if(!f?.seen||!f.taught||!f.amount||f.heavy||f.kind!=='protein'||f.alarm>s.time)return
  // Memories use the source coordinates at pickup. A later fall at the
  // same spot cannot stand in for the load that earned the lesson.
  return n.memories?.find(m=>m.worker===1&&m.seed===s.seed&&m.habitat===n.id&&
    m.start>=(f.fell??0)&&m.name===f.name&&m.source?.x===f.x&&m.source?.y===f.y&&
    !m.fromCache&&s.brood.some(b=>nursedAfter(b,m)))
}

export function mealLesson(s,n,a){
  const r=s.firstTrip
  if(!r||r.meals||!s.rooms||s.sugar<=1||!a.haul||!a.auto||a.haul.source===r.source||
    a.haul.feedOnce||a.nextJob||a.afterDrop||a.rival||a.number!==1||a.id!==s.player||!mealProof(s,n))return
  return ['Teach 02 the nursery stop?',
    'After each '+r.name+' load, she can feed one hungry larva. A stop delays her next trip by about '+cost(s)+'s.',
    key(r.source,true)]
}

export function mealOption(s,n){
  const r=s.firstTrip
  if(!r?.meals&&!mealProof(s,n))return ''
  return '<button data-act="'+key(r.source,!r.meals)+'" aria-pressed="'+!!r.meals+'" class="'+(r.meals?'active':'')+'">'+
    (r.meals?'Skip nursery stops':'Teach nursery stop · ~'+cost(s)+'s')+'</button>'
}

export function teachMeals(s,n,action){
  const r=s.firstTrip
  if(!s.over&&s.issued===1&&r?.meals&&action===key(r.source,false)){
    delete r.meals
    return '02 will keep hauling. You handle feeding.'
  }
  if(!r||r.meals||action!==key(r.source,true)||!mealProof(s,n))return 'The lesson changed. Check Brood.'
  r.meals=true
  return '02 will feed a hungry larva after unloading. Change this in Brood.'
}
