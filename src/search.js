// Search governs only the next scouting leg. Successful home deliveries
// leave a directional preference. Offspring may inherit the preference for
// this tactic, never a map or a record of another colony's deliveries.
import {dist,point} from './terrain.js'

const names={classic:'Roam',fan:'Fan out',return:'Retrace',adapt:'Adapt'}
const policy=(s,a)=>s.searchPolicy??a?.career?.inherited?.search??s.lineage?.search??'classic'
const followingPrey='Following a savory scent'
export const atGate=(s,a)=>a.inside||dist(s.home,a)<88||s.shaft&&dist(s.shaft,a)<88

// A newly fallen fruit can reuse a patch. The player's map knows about
// other visits, but an independent worker has only her own or gate news.
export function knowsSite(s,a,f,here){
  const own=s.recruit.memory[a.id]?.[f.id],heard=here&&s.recruit.reports[f.id]
  return own?.time>=(f.fell||0)||heard?.time>=(f.fell||0)
}
export const fansOut=(s,a)=>policy(s,a)==='fan'
export const sweepingGeneral=a=>a.task==='scout'&&a.auto&&a.role==='general'&&
  !a.haul&&!a.load&&a.reason!==followingPrey
const bearings=['east','southeast','south','southwest','west','northwest','north','northeast']
function bearing(s,p){
  return (8+Math.round(Math.atan2(p.y-s.home.y,p.x-s.home.x)*4/Math.PI))%8
}
function weight(record,time){
  return record?record.strength*2**((record.at-time)/180):0
}

// A carrier can bring back an outdated report. Sample just after pickup
// and never refresh it from the remote patch on arrival.
export function observeHarvest(s,a,f){
  a.searchSample=policy(s)==='adapt'&&!a.rival&&!a.visiting?
    {key:bearing(s,f),at:s.time,left:f.amount,worker:a.number??a.id+1}:null
}

function share(s,a){
  const report=a.searchSample
  if(!report)return
  a.searchSample=null
  const ledger=s.harvestReports??{sugar:{},protein:{}}
  const notes=ledger[a.load],old=notes[report.key]
  if(!old||old.at<report.at||old.at===report.at&&old.left>report.left)
    s.harvestReports={...ledger,[a.load]:{...notes,[report.key]:report}}
}

// Treat an empty patch as weak evidence against the whole direction.
// Later windfalls in the same direction are the cost of this assumption.
function advice(s,kind,a){
  // Take an immutable snapshot when choosing a search near either gate.
  // A new home delivery cannot redirect a scout already out in the field.
  if(a&&atGate(s,a))a.briefing=s.harvestReports
  const scores=[],reports=(a?a.briefing:s.harvestReports)?.[kind]
  let latest
  for(const r of Object.values(reports??{})){
    const age=s.time-r.at
    if(age>=180)continue
    const strength=1-age/180
    scores[r.key]=(r.left?900:-1150)*strength
    if(!latest||latest.at<r.at)latest=r
  }
  return {scores,latest}
}

export function recordSearch(s,a){
  if(a.rival||!a.load)return
  if(a.searchSample)share(s,a)
  const source=s.foods[a.source]
  if(!source)return
  const book=s.searchBook??={sugar:{},protein:{}}
  const slot=book[a.load],key=bearing(s,source)
  // Nearer trips earn more per unit of travel. Saturation lets a competing
  // route take over as the old signal fades, even after a large harvest.
  const gain=1000/(400+dist(s.home,source))
  slot[key]={strength:Math.min(6,weight(slot[key],s.time)+gain),at:s.time}
}

function scent(s,a,kind,team,independent,avoidAlarm=false){
  if(a.inside)return
  const here=independent&&atGate(s,a)
  let best,score=Infinity
  for(const f of s.foods){
    const d=dist(a,f)
    if(d>=530||avoidAlarm&&f.alarm>s.time)continue
    if(independent){
      if(f.alarm>s.time||knowsSite(s,a,f,here))continue
    }else if(f.seen)continue
    if(!f.amount)continue
    if(f.kind!==kind&&a.role!=='scout')continue
    // Follow a real odor, without using stock size to rank remote patches.
    const value=d+(team.some(b=>dist(b.target,f)<120)?300:0)+(f.kind===kind?0:120)
    if(value<score){best=f;score=value}
  }
  if(best)return {point:point(best),why:best.kind==='sugar'?'Closing on a sweet scent':followingPrey}
}

export const emptySearch='Empty pantry · following a sweet scent'

// Even a roaming worker can smell food at the entrance. Do not give
// her a name or an amount. The surface scout still has to find the fruit.
export function hungryScent(s,a){
  if(a.inside||!atGate(s,a))return
  return scent(s,a,'sugar',[],s.recruit?.mode==='gate',true)
}

export function searchTarget(s,a,kind='sugar'){
  const mode=policy(s,a)
  if(a.rival||!a.auto||mode==='classic'||!Object.hasOwn(names,mode))return
  const learned=mode==='adapt'?advice(s,kind,a):null
  const team=learned?[]:s.ants.filter(b=>b!==a&&!b.rival&&b.task==='scout'&&b.target)
  const local=scent(s,a,kind,team,learned&&s.recruit?.mode==='gate')
  if(local)return local
  const book=s.searchBook?.[kind]
  let best,score=Infinity
  // Ground coverage comes from perceive(). No hidden patch positions enter
  // this sweep. Stagger destinations to leave other scouts their own area.
  for(let i=0;i<70;i++){
    const p={x:160+320*(i%10),y:155+315*Math.floor(i/10)}
    const age=s.time-((learned?a.sweep:s.surveyed)?.[i]??-3600)
    const repeat=Math.max(0,240-age)*10
    const crowd=team.some(b=>dist(p,b.target)<445)?1650:0
    const heading=bearing(s,p)
    const signal=mode==='return'?weight(book?.[heading],s.time):0
    // Independent scouts cannot read the targets of distant sisters.
    // A modest individual preference breaks ties near the entrance.
    const bias=learned?((a.id*13+i*17)%23)*9:0
    const value=dist(a,p)+repeat+crowd+bias-Math.min(1200,signal*370)-(learned?.scores[heading]??0)
    if(value<score){
      const why=learned?(learned.scores[heading]>0?'Following a harvest report':
        learned.latest&&!learned.latest.left?'Searching beyond a drained patch':'Checking fresh ground'):signal>.25?'Rechecking a productive direction':'Sweeping unvisited ground'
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

function reportText(s,kind){
  const {latest:r}=advice(s,kind)
  if(!r)return ''
  const place=bearings[r.key]
  return 'Worker '+r.worker+' saw '+r.left+' '+kind+' load'+(r.left===1?'':'s')+' left '+place+' '+Math.floor(s.time-r.at)+'s ago. '+
    (r.left?'Favor '+place+'.':'Look beyond '+place+'.')
}

export function searchHTML(s){
  const inherited=s.lineage?.search??'classic'
  if(s.ants.filter(a=>!a.rival).length<4&&!s.searchPolicy&&inherited==='classic')return ''
  const choices={inherit:'Inherited scouting',...names}
  const consequences={
    inherit:'Each family follows its inherited search pattern.',
    classic:'Explore nearby in short loops.',
    fan:'Spread out to cover more ground, delaying revisits.',
    return:'Revisit successful directions, missing fresh ground.',
    adapt:s.recruit?.mode==='gate'?'Trust nearby scents. Several workers can chase the same find.':'Avoid depleted areas, even if fruit falls there again.'
  }
  const mixed=!s.searchPolicy&&s.ants.some(a=>!a.rival&&policy(s,a)!==inherited)
  const searching=s.ants.filter(a=>!a.rival&&a.task==='scout').length
  const menu=Object.entries(choices).map(([id,label])=>{
    const active=(s.searchPolicy??'inherit')===id
    return '<button data-act="search:'+id+'" aria-pressed="'+active+'"'+(active?' class="active"':'')+'>'+label+'<span class="detail">'+consequences[id]+'</span></button>'
  }).join('')
  const best=Object.entries(s.searchBook?.sugar??{}).sort((a,b)=>weight(b[1],s.time)-weight(a[1],s.time))[0]
  const hint=best&&weight(best[1],s.time)>.25?'Recent fruit deliveries favor '+bearings[best[0]]+'.':'No strong fruit bearing yet.'
  const dry=s.pledge?.state==='dry'
  const guidance=policy(s)==='adapt'&&['sugar','protein'].map(k=>reportText(s,k)).filter(Boolean).join(' ')
  const description=policy(s)==='adapt'?
    '<p>'+(guidance||'No recent reports. Scouts will try fresh ground.')+'</p><p>Scouts learn from deliveries at the gate. Reports fade in three minutes. New fruit near an empty patch can be missed. Recruitment still chooses known food.</p>':
    '<p>'+hint+' Memories halve in three minutes.</p>'
  return '<details'+(policy(s)==='classic'&&!dry?'':' open')+'><summary>Search · '+(mixed?'Mixed families':names[policy(s)])+'</summary>'+
    (dry?'<p>Export trail empty. Fan out to find fresh ground or try a successful bearing.</p>':'')+
    '<div class="policyChoices">'+menu+'</div><p>'+searching+' searching now. New routes start next leg. New sisters favor '+names[inherited]+'.'+(mixed?' Older sisters still follow their family’s pattern.':'')+'</p>'+
    description+'</details>'
}
