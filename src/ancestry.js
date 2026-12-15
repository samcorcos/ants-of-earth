import {finalReport} from './fall.js'
import {migrationTime} from './shoreline.js'
import {adjacent,site} from './campaign.js'
import {cost} from './lineage.js'
import {readiness} from './migration.js'

const pct=n=>(n>0?'+':'')+n+'%'
const stamp=t=>t>=3600?Math.floor(t/3600)+'h '+stamp(t%3600):Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const names={sun:'Sun runners',shade:'Canopy walkers',mixed:'Valley foragers'}
const page=(action,id,label)=>'<button data-act="'+action+':'+id+'">'+label+'</button>'

// Read a branch's own selection events. Its inherited history also contains
// every ancestral flight and every era before the most recent flight.
function changes(row){
  const history=row.lineage.history||[]
  let first=history.length
  while(first&&history[first-1].breeding)first--
  const flight=history[first-1]
  const eras=history.slice(first)
  const origin=row.parent?'From '+row.parent+(flight?.choice?' · '+names[flight.choice]:''):'Founding queen'
  const since=row.born==null?'':' · '+stamp(row.born)
  const local=eras.map(h=>'<li>Model Gen '+h.generation+' · '+(h.breeding==='canopy'?'Wet canopy':'Dry ridge')+
    ' · '+pct(cost(h.climate,row.id))+(h.split?' · Flight seasons split':'')+'</li>').join('')
  return '<p>'+origin+since+(row.special?' · '+row.special:'')+'</p>'+
    (local?'<ol>'+local+'</ol><p>Selection here used '+4*eras.length+' sugar and '+eras.length+' protein.</p>':'')
}

function comparison(a,n){
  const donor=a.sim,recipient=n.sim
  const gap=Math.abs((donor.lineage.recognition??100)-(recipient.lineage.recognition??100))
  const met=donor.familiar?.[n.id]===recipient.seed&&recipient.familiar?.[a.id]===donor.seed
  const scent='Scent gap '+gap+(met?' · Familiar after adoption':'')
  const climate=cost(donor.lineage.genes.climate,n.id)
  const comparison='With traits from '+a.name+', this habitat would mean '+pct(climate)+' upkeep.'
  let exchange
  if(n.owner==='kin')exchange='Reunite for 12 sugar along an open trail. Only neighbors can share workers.'
  else if(!adjacent(a.id,n.id))exchange='Adoption needs neighboring nests.'
  else{
    const one=readiness(a,n,1),three=readiness(a,n,3)
    const duration=migrationTime(a,n)+'s'
    exchange=one||(three?'Send 1 sister · 1 sugar · '+duration+'<br>'+three:'Send 1 or 3 sisters · 1 sugar each · '+duration)
  }
  return '<p>'+comparison+'</p><p>'+scent+'<br>'+exchange+'</p>'+
    '<div class="branch-actions">'+page('site',n.id,n.owner==='kin'?'Trade or reunite':'Atlas orders')+
    (n.owner==='us'?page('visit',n.id,'Visit nest'):'')+'</div>'
}

function branch(a,row){
  const {lineage:l,node:n}=row
  const state=row.lost?'Lost':n===a?'Here':n.owner==='kin'?'Independent':''
  const upkeep=l.generation?cost(l.genes.climate,row.id):0
  const stat=(label,value)=>'<span>'+label+'<b>'+value+'</b></span>'
  const queens=(l.successionLog||[]).map(r=>'<li>Model Gen '+r.generation+' · '+r.queen+' · upkeep '+pct(r.from)+' → '+pct(r.upkeep)+
    ' · scent '+r.previousRecognition+' → '+r.recognition+'</li>').join('')
  const details=row.lost?(row.ended!=null?'<p>Lost at '+stamp(row.ended)+'.</p>':'')+
    (row.archive?'<p>Only the founding record survives.</p>':'')+finalReport(row):
    n===a?'':comparison(a,n)
  return '<details class="branch"><summary><span class="branch-title">'+row.name+
    ' <em>'+state+'</em></span><span class="branch-generation">Model Gen '+l.generation+'</span>'+
    '<span class="branch-stats">'+stat('Divergence',l.divergence??0)+stat('Scent',l.recognition??100)+
    stat('Isolation',(l.isolation??0)+'%'+(l.season>0?' early':l.season<0?' late':''))+stat('Upkeep',pct(upkeep))+'</span></summary>'+
    '<div class="branch-body">'+changes(row)+(queens?'<p>Local queen succession · '+l.replacements+'</p><ol>'+queens+'</ol>':'')+details+'</div></details>'
}

export function ancestryHTML(w){
  const a=site(w)
  if(!a?.sim?.lineage)return ''
  const living=[],lost=[]
  for(const n of w.nodes){
    if(!n.sim?.lineage)continue
    const record=w.ledger.find(l=>l.id===n.id&&l.seed===n.sim.seed)
    const row={...record,id:n.id,name:n.name,node:n,lineage:n.sim.lineage,
      parent:record?.parent||(n.parent&&site(w,n.parent)?.name)}
    if(n.sim.over)lost.push({...row,lost:true})
    else if(n.owner==='us'||n.owner==='kin'){
      if(n===a)living.unshift(row)
      else living.push(row)
    }
  }
  // A second settlement replaces node.sim. Preserve the old identity and
  // report only the data the flight ledger actually recorded.
  for(const record of w.ledger){
    if(record.ended!=null&&site(w,record.id)?.sim?.seed!==record.seed){
      lost.push({...record,node:site(w,record.id),lineage:record.lastLineage??record.lineage,lost:true,archive:!record.lastLineage})
    }
  }
  if(living.length<2&&!lost.length)return ''
  return '<section class="ancestry"><h2>Compare branches</h2>'+
    '<p>Divergence tracks climate preference and one neutral marker since founding. Size genes are separate. Scent governs adoption. Both score out of 100. Isolation measures the shift from ancestral flight dates. At 100%, those seasons no longer overlap. Upkeep shows the local energy change.</p>'+
    living.map(row=>branch(a,row)).join('')+
    (lost.length?'<details class="branch-archive"><summary>Lost nests · '+lost.length+'</summary>'+
      lost.sort((x,y)=>(y.ended||0)-(x.ended||0)).map(row=>branch(a,row)).join('')+'</details>':'')+
    '</section>'
}
