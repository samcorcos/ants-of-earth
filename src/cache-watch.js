// A watch commits one Guard's time. Scouting, theft and combat depend on
// where she actually walks. An unseen loss never cancels her journey.
import {dist,route} from './terrain.js'
import {gate} from './entrances.js'
import {onWatch} from './mesquite.js'
import {onCacheWatch} from './relay-duty.js'

const number=a=>'#'+String(a.number??a.id+1).padStart(2,'0')
const worker=(s,id)=>id!=null&&s.ants.find(b=>!b.rival&&b.id===id)
const free=(s,a)=>a&&!a.rival&&!a.visiting&&a.auto&&a.role==='guard'&&a.health>0&&
  !a.load&&!a.haul&&!a.errand&&!a.grip&&!a.inspecting&&!a.nextJob&&!a.afterDrop&&!a.resumeWork&&
  a.id!==s.wood?.id&&a.id!==s.satellite.outer&&a.id!==s.satellite.inner&&
  !s.group?.members.some(b=>b.id===a.id)&&!onWatch(s,a)
const resting=(s,a)=>a.health<=.35||a.cooldown>s.time
const ready=(s,a)=>free(s,a)&&!resting(s,a)&&['idle','escort'].includes(a.task)
const defending=s=>s.incursion?.ends>s.time

export function checkCacheGuard(s){
  const r=s.satellite
  if(r?.guard!=null&&!free(s,worker(s,r.guard)))delete r.guard
}

export function cacheOrder(s,key){
  const r=s.satellite
  if(s.lineage?.species!=='guard'||!r||s.over)return 'Choose an active wood ant relay'
  const m=/^(guard|release)-(0|[1-9]\d*)$/.exec(key)
  if(!m)return 'Choose a Guard'
  const id=Number(m[2]),a=worker(s,id)
  if(m[1]==='release'){
    if(r.guard!==id||!a)return 'That watch has ended'
    delete r.guard
    if(['idle','escort'].includes(a.task))a.reason='Returning to roving patrol'
    a.refresh=s.time
    return 'Guard '+number(a)+' returns to roaming'
  }
  if(r.guard!=null)return 'Release the current Guard first'
  if(!ready(s,a))return 'Choose a free Guard on Auto'
  r.guard=id
  a.reason=cacheDuty(s,a)
  a.wait=0
  a.refresh=s.time
  return 'Guard '+number(a)+' will watch the fruit cache'
}

export function cacheDuty(s,a){
  if(a.task==='flee')return 'Retreating'
  if(resting(s,a))return a.inside||dist(a,gate(s,a))<70?'Recovering at the entrance':'Returning to rest'
  if(defending(s))return 'Answering the entrance alarm'
  return a.inside||dist(a,s.satellite.cache)>=110?'Walking to the cache':'Guarding the cache'
}

// Use the ordinary Guard refresh and paths, including the tunnel exit.
// Keep the same Guard through an injury or a raid.
export function watchCache(s,a,surface){
  if(!onCacheWatch(s,a))return false
  const r=s.satellite,rest=resting(s,a)
  const target=rest?gate(s,a):defending(s)?s.incursion.entry:r.cache
  const label=cacheDuty(s,a)
  a.escortId=null
  if(rest&&a.inside){
    a.wait=.4
    a.reason=label
    return true
  }
  if(a.task!=='escort'||!a.target||dist(a.target,target)>1||a.reason!==label){
    const via=target===r.cache&&(a.inside||dist(a,s.home)<70)?
      (a.inside?[]:route(s,a,s.home)).concat(r.innerPath.slice(1)):null
    surface(s,a,target,'escort',label,via)
  }
  a.refresh=s.time+.4
  return true
}

export function watchHTML(s,button){
  if(s.lineage?.species!=='guard')return ''
  const r=s.satellite,a=worker(s,r.guard)
  if(a)return '<p>Cache guard '+number(a)+' · '+cacheDuty(s,a)+'</p><div class="choices">'+
    button('watch:'+a.id,'Follow '+number(a))+button('satellite:release-'+a.id,'Release guard')+'</div>'
  const guards=s.ants.filter(b=>ready(s,b))
  if(!guards.length){
    const patrol=s.wood||s.mesquite?.posts
    const hint=patrol?'Free a Guard from patrol or assign another.':'Assign a Guard on Auto or wait for one to be free.'
    return '<p>Watch the cache · '+hint+'</p>'+button('workers','Choose a Guard')
  }
  const options=guards.map(b=>{
    const ward=b.task==='escort'&&worker(s,b.escortId)
    return button('satellite:guard-'+b.id,'Guard cache · '+number(b)+(ward?' (leaves '+number(ward)+')':''))
  })
  return '<p>A Guard at the cache deters scouts but gives up escort duty. Passing rivals can still steal. A raid or injury draws her home.</p>'+
    '<div class="choices">'+options.join('')+'</div>'
}
