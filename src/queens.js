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
const active=n=>['us','kin'].includes(n.owner)&&n.sim&&!n.sim.over
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')

export function successors(s){
  const l=s.lineage
  // Investment for a founding flight stays reserved for that flight.
  const parent={...l,investment:undefined,history:[]}
  const serial=1+(l.replacements||0)
  return founders.map((choice,i)=>{
    const seed=(s.seed^Math.imul(0x6c8e9cf5,serial)^Math.imul(i+1,0x27d4eb2d))>>>0
    const candidate=inherit(parent,s.habitat,choice,seed)
    const isolated=l.speciated||l.corridor===false
    if(isolated){
      // In a closed population even the nominally different mating grounds
      // draw from local variation. Access to extreme immigrants is lost.
      candidate.genes.climate=Math.max(-1,Math.min(1,l.genes.climate+
        .07*((seed>>>8)%201-100)/100))
      candidate.divergence=Math.round(48*Math.abs(candidate.genes.climate)+26*Math.abs(candidate.genes.marker-l.origin))
    }
    // A simplified inherited tendency, never a memory of a particular path.
    const paternal=isolated?l.search||'classic':search[(seed>>>8)%3]
    candidate.search=(seed>>>12)%2?paternal:l.search||'classic'
    return {i,candidate,upkeep:cost(candidate.genes.climate,s.habitat),
      gap:Math.abs(candidate.recognition-l.recognition),
      title:isolated?'Local daughter '+(i+1):names[i]}
  })
}
function install(w,n,option){
  const s=n.sim,l=s.lineage
  if(!ready(s))return 'Raise four workers and feed ten larvae here first'
  if(!budget(s))return 'Keep at least ten sugar and three protein before succession'
  const {candidate:c,title,upkeep}=option
  const from=cost(l.genes.climate,s.habitat)
  for(const a of s.ants)retainTraits(s,a)
  s.sugar-=4
  s.protein-=2
  s.replacedAt=s.stats.fed
  const record={queen:title,generation:c.generation,time:w.time,upkeep,from,search:c.search,
    previousRecognition:l.recognition,recognition:c.recognition,climate:c.genes.climate,
    marker:c.genes.marker,local:c.family.local}
  // Preserve the colony's work and the current workers' inherited sizes.
  // Only newly emerged workers are sampled from the replacement family.
  for(const k of ['genes','generation','family','divergence','recognition','search'])l[k]=c[k]
  l.replacements=(l.replacements||0)+1
  l.successionLog??=[]
  l.successionLog.push(record)
  if(l.successionLog.length>10)l.successionLog.splice(1,1)
  return title+' · generation '+l.generation+' at '+n.name+' · upkeep '+pct(from)+' → '+pct(upkeep)
}
export function queenOrder(w,action){
  const n=w.nodes.find(n=>n.id===w.active)
  if(!n||n.owner!=='us'||!active(n))return 'Visit a living nest'
  const s=n.sim
  if(action==='local'||action==='choose'){
    s.queenPlan=action
    return action==='local'?'Favor locally efficient daughters':'You will choose the next queen'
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
    if(n.owner==='us'&&s.queenPlan!=='local')log(w,n.name+' raised a cohort · compare daughter queens in Lineage',n.id)
  }
  if(n.owner!=='kin'&&s.queenPlan!=='local')return
  if(!budget(s)||s.sugar<16||s.protein<4||s.climate?.closed)return
  const options=successors(s)
  options.sort((a,b)=>a.upkeep-b.upkeep||a.gap-b.gap)
  log(w,install(w,n,options[0]),n.id)
}
export function queenHTML(w,n){
  const s=n.sim,l=s.lineage
  if(!l||s.stats.fed<4&&!l.replacements)return ''
  const automatic=s.queenPlan==='local'||n.owner==='kin'
  const control=n.owner==='kin'?'':automatic?
    '<button data-act="queen:choose">Choose future queens myself</button>':
    '<button data-act="queen:local">Delegate to the colony</button>'
  const current=cost(l.genes.climate,n.id)
  const veterans=s.ants.filter(a=>!a.rival&&!a.visiting&&a.career?.inherited)
  const retained=veterans.length?'<p>'+veterans.length+' of '+adults(s)+' workers still follow an earlier family. Inspect one to see her inherited scouting and climate costs. Orders can change how she scouts.</p>':''
  const text=automatic?'At 16 sugar and 4 protein, sisters back the lowest local upkeep. Ties favor familiar scent. They wait out closures.':
    'Keep the current queen as long as you like. Replacing her costs 4 sugar and 2 protein and keeps at least 6 sugar and 1 protein here.'
  const line=ready(s)&&n.owner==='us'?successors(s).map(({title,i,candidate:c,upkeep})=>
    '<button data-act="queen:'+i+'" '+(budget(s)?'':'disabled')+'><b>'+title+' · '+pct(upkeep)+' here</b>'+
      '<span>Dry desert '+pct(cost(c.genes.climate,'desert'))+' · Wet grove '+pct(cost(c.genes.climate,'forest'))+
      '<br>'+labels[c.search]+' · scent '+c.recognition+' · sire '+c.family.sires[0].toString(2).padStart(4,'0')+'</span></button>').join('')+
    (budget(s)?'':'<p>Need 10 sugar and 3 protein before replacement.</p>'):''
  const history=l.successionLog?.map(r=>'<li>'+clock(r.time)+' · Gen '+r.generation+' · '+r.queen+
    '<span>'+pct(r.from)+' → '+pct(r.upkeep)+' here · '+labels[r.search]+' · scent '+r.previousRecognition+' → '+r.recognition+'</span></li>').join('')
  return '<section class="lineage-pane"><h2>Next queen · '+Math.min(cohort,fed(s))+'/'+cohort+' larvae fed</h2>'+
    '<p>'+text+' A cohort needs ten meals and four adult workers. New daughters now '+pct(current)+
    ' · scent '+l.recognition+'. A scent gap above 18 slows group adoption. It does not establish a new species.</p>'+retained+
    '<div class="lineage-policies">'+line+'</div>'+control+
    (history?'<details><summary>'+l.replacements+' replacements here · first and latest queens</summary><ol>'+history+'</ol></details>':'')+
    '<p>One generation passes for the breeding population. Living workers keep their size, climate tolerance and scouting tendency. New sisters inherit the new family. Orders override inherited scouting. Queen replacement varies by species and is simplified here.</p></section>'
}
