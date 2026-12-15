// Search governs only the next scouting leg. Successful home deliveries
// leave a directional preference. Offspring may inherit the preference for
// this tactic, never a map or a record of another colony's deliveries.
import {dist,point} from './terrain.js'

const names={classic:'Roam',fan:'Fan out',return:'Retrace'}
const policy=s=>s.searchPolicy??s.lineage?.search??'classic'
const bearings=['east','southeast','south','southwest','west','northwest','north','northeast']
function bearing(s,p){
  return (8+Math.round(Math.atan2(p.y-s.home.y,p.x-s.home.x)*4/Math.PI))%8
}
function weight(record,time){
  return record?record.strength*2**((record.at-time)/180):0
}

export function recordSearch(s,a){
  if(a.rival||!a.load)return
  const source=s.foods[a.source]
  if(!source)return
  const book=s.searchBook??={sugar:{},protein:{}}
  const slot=book[a.load],key=bearing(s,source)
  // Nearer trips earn more per unit of travel. Saturation lets a competing
  // route take over as the old signal fades, even after a large harvest.
  const gain=1000/(400+dist(s.home,source))
  slot[key]={strength:Math.min(6,weight(slot[key],s.time)+gain),at:s.time}
}

function scent(s,a,kind,team){
  if(a.inside)return
  let best,score=Infinity
  for(const f of s.foods){
    const d=dist(a,f)
    if(d>=530||f.seen||!f.amount)continue
    if(f.kind!==kind&&a.role!=='scout')continue
    // Follow a real odor, without using stock size to rank remote patches.
    const value=d+(team.some(b=>dist(b.target,f)<120)?300:0)+(f.kind===kind?0:120)
    if(value<score){best=f;score=value}
  }
  if(best)return {point:point(best),why:best.kind==='sugar'?'Closing on a sweet scent':'Following a savory scent'}
}

export function searchTarget(s,a,kind='sugar'){
  const mode=policy(s)
  if(a.rival||!a.auto||mode==='classic'||!Object.hasOwn(names,mode))return
  const team=s.ants.filter(b=>b!==a&&!b.rival&&b.task==='scout'&&b.target)
  const local=scent(s,a,kind,team)
  if(local)return local
  const book=s.searchBook?.[kind]
  let best,score=Infinity
  // Ground coverage comes from perceive(). No hidden patch positions enter
  // this sweep. Stagger destinations to leave other scouts their own area.
  for(let i=0;i<70;i++){
    const p={x:160+320*(i%10),y:155+315*Math.floor(i/10)}
    const age=s.time-(s.surveyed?.[i]??-3600)
    const repeat=Math.max(0,240-age)*10
    const crowd=team.some(b=>dist(p,b.target)<445)?1650:0
    const heading=bearing(s,p)
    const signal=mode==='return'?weight(book?.[heading],s.time):0
    const value=dist(a,p)+repeat+crowd-Math.min(1200,signal*370)
    if(value<score){
      const why=signal>.25?'Rechecking a productive direction':'Sweeping unvisited ground'
      best={point:p,why:why+' · '+bearings[heading]}
      score=value
    }
  }
  return best
}

export function searchOrder(s,id){
  if(s.over||!(id==='inherit'||Object.hasOwn(names,id)))return 'Choose a search pattern'
  if(id==='inherit')delete s.searchPolicy
  else s.searchPolicy=id
  return names[policy(s)]+' · next search legs'
}

export function searchHTML(s){
  const inherited=s.lineage?.search??'classic'
  if(s.ants.filter(a=>!a.rival).length<4&&!s.searchPolicy&&inherited==='classic')return ''
  const choices={inherit:'Follow queen',...names}
  const searching=s.ants.filter(a=>!a.rival&&a.task==='scout').length
  const menu=Object.entries(choices).map(([id,label])=>{
    const active=(s.searchPolicy??'inherit')===id
    return '<button data-act="search:'+id+'" aria-pressed="'+active+'"'+(active?' class="active"':'')+'>'+label+'</button>'
  }).join('')
  const best=Object.entries(s.searchBook?.sugar??{}).sort((a,b)=>weight(b[1],s.time)-weight(a[1],s.time))[0]
  const hint=best&&weight(best[1],s.time)>.25?'Recent fruit deliveries favor '+bearings[best[0]]+'.':'No strong fruit bearing yet.'
  const dry=s.pledge?.state==='dry'
  return '<details'+(policy(s)==='classic'&&!dry?'':' open')+'><summary>Search · '+names[policy(s)]+'</summary>'+
    (dry?'<p>Export trail empty. Fan out to find fresh ground or try a successful bearing.</p>':'')+
    '<div class="row">'+menu+'</div><p>'+searching+' searching now. The next search uses this pattern. Roam sends spare foragers on local loops. Fan out spreads them over new ground. Retrace checks bearings that paid off before, risking a long detour if food has moved.</p>'+
    '<p>'+hint+' Memories halve in three minutes. Orders stay here. This queen favors '+names[inherited]+'.</p></details>'
}
