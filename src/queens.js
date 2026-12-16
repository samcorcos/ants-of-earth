import {grainTiming} from './grain-window.js'
import {unlocks} from './unlocks.js'
import {livingFamilies} from './family-track.js'
import {eggWindow} from './brood.js'
import {invitations,canInvite,payInvitation,pedigree} from './kin-males.js'
import {rememberBrood} from './natal.js'
import {broodOdds} from './descent.js'
import {retainTraits} from './worker-traits.js'
// Managed replacement stands in for succession in one local population.
// Workers never turn into queens. A cohort unlocks choices among related
// reproductives, independently of buying eras or sending a new founder.
import {inherit,cost} from './lineage.js'

const cohort=10
const founders=['sun','shade','mixed']
const search=['classic','fan','return']
const labels={classic:'Roam',fan:'Fan out',return:'Retrace'}
const names=['Sun runners','Canopy walkers','Valley foragers']
const pct=value=>value>0?'+'+value+'%':value+'%'
const fed=s=>Math.max(0,(s.stats.fed||0)-(s.replacedAt??0))
const adults=s=>s.ants.filter(a=>!a.rival&&!a.visiting).length
const ready=s=>!s.over&&fed(s)>=cohort&&adults(s)>=4
const budget=s=>s.sugar>=10&&s.protein>=3
const autoBudget=s=>s.sugar>=16&&s.protein>=4&&!s.climate?.closed
const preferred=(options,key)=>options.slice().sort((a,b)=>a[key]-b[key]||a.gap-b.gap)[0]
const active=n=>['us','kin'].includes(n.owner)&&n.sim&&!n.sim.over
const clock=t=>{
  const seconds=Math.floor(t+1e-6)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

export function successors(s){
  const l=s.lineage
  // Investment for a founding flight stays reserved for that flight.
  const parent={...l,investment:undefined,history:[]}
  const serial=1+(l.replacements||0)
  return founders.map((choice,i)=>{
    const seed=(s.seed^Math.imul(0x6c8e9cf5,serial)^Math.imul(i+1,0x27d4eb2d))>>>0
    const candidate=inherit(parent,s.habitat,choice,seed)
    const isolated=l.speciated||l.corridor===false
    let mixed=Math.imul(seed^(seed>>>16),0x7feb352d)
    mixed=Math.imul(mixed^(mixed>>>15),0x846ca68b)
    mixed=(mixed^(mixed>>>16))>>>0
    if(isolated){
      // In a closed population even the nominally different mating grounds
      // draw from local variation. Access to extreme immigrants is lost.
      candidate.genes.climate=Math.max(-1,Math.min(1,l.genes.climate+
        .07*((mixed>>>8)%201-100)/100))
      candidate.divergence=Math.round(48*Math.abs(candidate.genes.climate)+26*Math.abs(candidate.genes.marker-l.origin))
    }
    // A simplified inherited tendency, never a memory of a particular path.
    const paternal=isolated?l.search||'classic':search[(mixed>>>8)%3]
    candidate.search=(mixed>>>12)%2?paternal:l.search||'classic'
    const odds=broodOdds(candidate.family)
    const upkeep=cost(candidate.genes.climate,s.habitat)
    return {i,candidate,upkeep,odds,expected:upkeep+odds.adjustment,
      gap:Math.abs(candidate.recognition-l.recognition),
      title:isolated?'Local daughter '+(i+1):names[i]}
  })
}
function install(w,n,option){
  const s=n.sim,l=s.lineage
  if(!ready(s))return 'Raise four workers and feed ten larvae here first'
  if(!budget(s))return 'Keep at least ten sugar and three protein before succession'
  const {candidate:c,title,upkeep}=option
  if(option.donor){
    if(!canInvite(s))return 'Keep twelve sugar and three protein before inviting a male'
    payInvitation(s,option.donor)
  }
  const from=cost(l.genes.climate,s.habitat)
  rememberBrood(s)
  for(const a of s.ants)retainTraits(s,a)
  s.sugar-=4
  s.protein-=2
  s.replacedAt=s.stats.fed
  const record={queen:title,generation:c.generation,time:w.time,upkeep,from,search:c.search,
    previousRecognition:l.recognition,recognition:c.recognition,climate:c.genes.climate,
    marker:c.genes.marker,local:c.family.local}
  if(c.family.source)record.cross=pedigree(c.family)
  if(l.speciated&&!c.speciated){
    // Intermediate timing restores overlap. Keep the ancestral corridor
    // closed until the player deliberately opens it.
    l.speciated=false
    l.corridor=false
    delete l.neighbors
    record.cross+=' · ancestral flight overlap restored'
  }
  // Preserve the colony's work and the current workers' inherited sizes.
  // Only newly emerged workers are sampled from the replacement family.
  for(const k of ['genes','generation','family','divergence','recognition','search','season','isolation'])l[k]=c[k]
  l.replacements=(l.replacements||0)+1
  l.successionLog??=[]
  l.successionLog.push(record)
  if(l.successionLog.length>10)l.successionLog.splice(1,1)
  return title+' · model generation '+l.generation+' at '+n.name+' · upkeep '+pct(from)+' → '+pct(upkeep)
}
export function queenOrder(w,action){
  const n=w.nodes.find(n=>n.id===w.active)
  if(!n||n.owner!=='us'||!active(n))return 'Visit a living nest'
  const s=n.sim
  if(['local','frugal','choose'].includes(action)){
    s.queenPlan=action
    return action==='frugal'?'Favor low sugar needs, including size':action==='local'?'Favor local climate fit':'You will choose the next queen'
  }
  if(action?.startsWith('kin-')){
    const offer=invitations(w,n,successors(s)[2]).find(o=>o.i===action)
    return offer?install(w,n,offer):'This mating flight is no longer available'
  }
  if(!['0','1','2'].includes(action))return 'Choose a daughter'
  return install(w,n,successors(s)[Number(action)])
}

export function successionStep(w,n,log){
  if(!active(n))return
  const s=n.sim
  if(!s.lineage||!ready(s))return
  if(s.announcedCohort!==(s.replacedAt??0)){
    s.announcedCohort=s.replacedAt??0
    if(n.owner==='us'&&!['local','frugal'].includes(s.queenPlan))log(w,n.name+' raised a cohort · compare daughter queens in Lineage',n.id)
  }
  if(n.owner!=='kin'&&!['local','frugal'].includes(s.queenPlan))return
  if(!autoBudget(s))return
  const metric=n.owner!=='kin'&&s.queenPlan==='frugal'?'expected':'upkeep'
  log(w,install(w,n,preferred(successors(s),metric)),n.id)
}

// Free transfers can span a whole-second succession check. Show the
// changed choice before release, using only the existing public offers.
export function releaseQueen(w,n){
  const s=n.sim
  if(n.owner!=='us'||!s.lineage||!autoBudget(s)||!ready(s)||s.queenPlan==='local')return ''
  const options=successors(s),kin=preferred(options,'upkeep')
  const current=s.queenPlan==='frugal'&&preferred(options,'expected')
  if(current===kin)return ''
  const observer=w.nodes.find(b=>b.id===w.active)?.sim
  const name=o=>o.title+' ('+pct(Math.round(o.expected))+' sugar)'
  const details=observer&&unlocks(observer,w).summer?
    ' Climate fit favors '+name(kin)+'.'+(current?' Your order favors '+name(current)+'.':'')+
    ' Estimates apply to new workers on average.'+
    (w.active===n.id?' Choose in Lineage before release.':' Visit and choose in Lineage before release.'):''
  return '<p class="alarm">Independent workers could spend 4 sugar and 2 protein on a new queen within one game second.'+details+'</p>'
}
export function queenHTML(w,n){
  const s=n.sim,l=s.lineage
  if(!l||s.stats.fed<4&&!l.replacements)return ''
  const frugal=n.owner==='us'&&s.queenPlan==='frugal'
  const automatic=frugal||s.queenPlan==='local'||n.owner==='kin'
  const control=n.owner==='kin'?'':'<div class="lineage-policies">'+
    (automatic?'<button data-act="queen:choose">Choose future queens myself</button>':'')+
    (s.queenPlan==='local'?'':'<button data-act="queen:local">Delegate · best climate fit</button>')+
    (frugal?'':'<button data-act="queen:frugal">Delegate · least sugar per worker</button>')+'</div>'
  const current=cost(l.genes.climate,n.id)
  const retained=livingFamilies(w,n)
  const text=automatic?'At 16 sugar and 4 protein, sisters choose '+(frugal?'the lowest average sugar demand, including body size':'the best climate fit, ignoring size')+'. Ties favor familiar scent. They wait out closures. Replacement costs 4 sugar and 2 protein.':
    'Keep the current queen as long as you like. Replacing her costs 4 sugar and 2 protein and keeps at least 6 sugar and 1 protein here.'
  const options=ready(s)&&n.owner==='us'?successors(s):[]
  const offers=options.length?invitations(w,n,options[2]):[]
  const line=options.length?[...options,...offers].map(({title,i,candidate:c,upkeep,expected,odds,donor})=>
    '<button data-act="queen:'+i+'" '+((donor?canInvite(s):budget(s))?'':'disabled')+'><b>'+title+' · '+pct(Math.round(expected))+' sugar</b>'+
      '<span>Climate here '+pct(upkeep)+' · '+Math.round(odds.small*100)+'% small · '+Math.round(odds.large*100)+'% large'+
      '<br>'+labels[c.search]+' · scent '+c.recognition+
      (l.species==='seed'?'<br>'+grainTiming(c.genes.climate):'')+
      (l.isolation||c.isolation?' · ancestral flight offset '+c.isolation+'%'+(c.season>0?' early':c.season<0?' late':''):'')+
      (donor&&l.speciated&&!c.speciated?'<br>Restores overlap with ancestral flights':'')+
      (donor?'<br>'+pedigree(c.family)+'<br>6 sugar and 2 protein here · 1 protein there':'')+'</span></button>').join('')+
    (budget(s)?'':'<p>Need 10 sugar and 3 protein before replacement.</p>'):''
  const history=l.successionLog?.map(r=>'<li>'+clock(r.time)+' · Model Gen '+r.generation+' · '+r.queen+(r.cross?'<span>'+r.cross+'</span>':'')+
    '<span>'+pct(r.from)+' → '+pct(r.upkeep)+' here · '+labels[r.search]+' · scent '+r.previousRecognition+' → '+r.recognition+'</span></li>').join('')
  const invite=offers.length?'<p>Compare the daughter from '+options[2].title+' with the same daughter mated to a neighboring male. A son carries a single set from his queen, from an unfertilized egg. His nest must feed five more larvae before its next flight. Keep at least 12 sugar and 3 protein here to invite him.</p>':
    options.length&&w.nodes.some(d=>d.owner==='kin')?'<details><summary>Why no males from independent nests?</summary><p>A neighbor needs six adults, five meals since its last flight, 16 sugar, 5 protein and no launch planned. Both nests need overlapping flights and clear weather. Allow gene flow at each nest, or allow neighbor flights after a split.</p></details>':''
  return '<section class="lineage-pane"><h2>Next queen · '+Math.min(cohort,fed(s))+'/'+cohort+' larvae fed</h2>'+
    '<p>'+text+' A cohort needs ten meals and four adult workers. Climate cost for new eggs '+pct(current)+
    ' · scent '+l.recognition+'.</p>'+retained+
    (line&&eggWindow(s).full?'<p><b>Full chambers</b> · The new family must wait for a vacancy. Existing brood keep their parents.</p>':'')+
    (line?'<p>Average sugar per new worker includes climate and size. Small sisters carry food more slowly. Large sisters can lift beetles alone. Each birth is a new draw.</p><div class="lineage-policies">'+line+'</div>':'')+invite+control+
    (history?'<details><summary>Queen replacements here · '+l.replacements+' total</summary><ol>'+history+'</ol></details>':'')+
    '<p>An outside mate shifts flight timing halfway toward his population’s season. A scent gap above 18 slows group adoption. It does not establish a new species.</p>'+
    '<p>Each succession adds one generation to the model. Living workers keep their size, climate tolerance and scouting tendency. Only eggs laid after succession inherit the new family. Orders override inherited scouting. Queen replacement varies by species and is simplified here.</p></section>'
}
