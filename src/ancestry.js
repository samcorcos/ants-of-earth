import {familyHistory} from './parentage.js'
import {finalReport} from './fall.js'
import {migrationTime} from './shoreline.js'
import {adjacent,site} from './campaign.js'
import {cost,founders} from './lineage.js'
import {readiness} from './migration.js'
import {residentClimate} from './adaptation.js'
import {biasOf} from './worker-traits.js'
import {grainClock,grainTiming} from './grain-window.js'
import {frameLoad} from './descent.js'
import {gardenTrace} from './cultivar.js'

const pct=n=>(n>0?'+':'')+n+'%'
const stamp=t=>t>=3600?Math.floor(t/3600)+'h '+stamp(t%3600):Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const names={sun:'Sun runners',shade:'Canopy walkers',mixed:'Valley foragers'}
const localNames={sun:'Local warmer',shade:'Local cooler',mixed:'Local middle'}
const mate=e=>(e.local?localNames:names)[e.choice]||'Founding flight'
const searches={classic:'Roam',fan:'Fan out',return:'Retrace',adapt:'Adapt'}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const page=(action,id,label)=>'<button data-act="'+action+':'+id+'">'+label+'</button>'

// Read a branch's own selection events. Its inherited history also contains
// every ancestral flight and every era before the most recent flight.
function changes(row){
  const history=row.lineage.history||[]
  let first=history.length
  while(first&&history[first-1].breeding)first--
  const flight=history[first-1]
  const eras=history.slice(first)
  const origin=row.parent?'From '+row.parent+(flight?.choice?' · '+mate(flight):''):'Founding queen'
  const since=row.born==null?'':' · '+stamp(row.born)
  const local=eras.map(h=>'<li>Model Gen '+h.generation+' · '+(h.breeding==='canopy'?'Wet canopy':'Dry ridge')+
    ' · '+pct(cost(h.climate,row.id))+(h.split?' · Flight seasons split':'')+'</li>').join('')
  return '<p>'+origin+since+(row.special?' · '+row.special:'')+'</p>'+
    (local?'<ol>'+local+'</ol><p>Selection here used '+4*eras.length+' sugar and '+eras.length+' protein.</p>':'')
}

// An incomplete record may still have a generation gap. Never estimate
// the parent's climate using an earlier generation or a current occupant.
function flightEstimate(history,f){
  const prior=history[history.indexOf(f)-1]
  const baseline=f.generation===1?0:prior?.generation===f.generation-1?prior.climate:null
  if(Number.isFinite(baseline)&&typeof f.local==='boolean')
    return founders({lineage:{genes:{climate:baseline},corridor:!f.local}},f.habitat).find(m=>m.id===f.choice)
}

// Only the active colony's own first adult can carry this founding draw.
// A bud brings adults from another nest. They have their own histories.
function foundingWorker(n,f){
  const s=n.sim
  if(s.founding?.adults!==1||!f?.choice||f.habitat!==n.id||!Number.isFinite(f.climate))return
  return s.ants.find(a=>a.number===1&&a.health>0&&!a.rival&&!a.visiting&&!a.origin&&a.career?.homeSeed==null&&
    f.climate===biasOf(s,a)&&f.generation===(a.career?.inherited?.generation??s.lineage.generation))
}
export function founderLink(w,n){
  const l=w.ledger?.find(r=>r.id===n.id&&r.seed===n.sim.seed&&!r.ended)?.lineage
  if(!l)return ''
  const history=familyHistory(w,l),f=history.at(-1)
  const a=foundingWorker(n,f)
  if(!a)return ''
  const estimate=flightEstimate(history,f)
  if(!estimate)return ''
  return page('inspect',a.id,'Inspect Worker 01 · '+estimate.name+'<br>Climate upkeep · '+
    pct(estimate.upkeep)+' expected · '+pct(cost(f.climate,n.id))+' for her')
}

function foundingTrace(w,row){
  const history=familyHistory(w,row.lineage)
  const route=history.filter(h=>h.successor||h.choice&&Number.isFinite(h.climate))
  const f=route.findLast(h=>h.choice)
  if(!f)return ''
  const estimate=flightEstimate(history,f)
  const place=id=>esc(site(w,id)?.name||id)
  const steps=route.map(h=>
    '<li><b>'+place(h.habitat)+'</b><span>Gen '+h.generation+' · '+
    (h.successor?'New queen · '+esc(h.queen)+(h.cross?'<br>'+esc(h.cross):''):mate(h))+'</span></li>').join('')
  const a=!row.lost&&row.node===site(w)&&foundingWorker(row.node,f)
  const size=a?.career?.frame?.size
  const work=size===-1?' · slower with food':size===1?' · lifts beetles alone':''
  const inspect=a&&estimate?page('inspect',a.id,'Inspect Worker 01 · '+pct(cost(f.climate,row.id))+' climate upkeep'+work):''
  const title=route.some(h=>h.successor)?'FOUNDING FLIGHTS AND SUCCESSION':'FOUNDING FLIGHTS'
  return '<div class="founding-trace"><small>'+title+'</small><ol><li><b>'+place('home')+'</b><span>Original queen</span></li>'+steps+'</ol>'+
    '<p>Founding climate cost at '+place(f.habitat)+'<br>'+
    (estimate?'Expected '+pct(estimate.upkeep)+' · sampled '+pct(cost(f.climate,f.habitat)):
      'Sampled '+pct(cost(f.climate,f.habitat))+' · parent estimate unavailable')+
    '. Chance affects the founding draw. Later selection affects new eggs.</p>'+inspect+'</div>'
}

function workerStory(a,row){
  const s=a.sim
  const residents=s.ants.filter(b=>!b.rival&&!b.visiting&&b.origin===row.name&&
    b.career?.homeSeed===row.seed&&Number.isFinite(b.career?.inherited?.climate))
  if(!residents.length)return ''
  const r=s.harvestPair
  const b=residents.find(b=>b.id===s.player)||residents.find(b=>b.id===r?.guest.id)||residents[0]
  const c=b.career,tr=c.inherited,climate=cost(biasOf(s,b),a.id)
  const total=climate+Math.round(100*frameLoad(c.frame?.size||0))
  const pair=r?.seed===row.seed&&r.guest.id===b.id&&r.guest.number===b.number?r:null
  const reason={wet:'wet patch',stored:'stored grain',closed:'outside her gathering hours',full:'granary full'}
  const receipt=line=>'#'+line.number+' · '+line.sugar+' sugar'+
    (s.lineage.species==='seed'?' · '+line.seeds+(line.seeds===1?' seed':' seeds'):'')+
    (reason[line.grain]?' · last return '+reason[line.grain]:'')
  const evidence=pair?'<p>Assigned to '+esc(s.foods[pair.source].name)+' #'+(pair.source+1)+' together<br>'+
    'Migrant '+receipt(pair.guest)+'<br>Local '+receipt(pair.host)+'<br>The counts cannot tell us which route she would have chosen.</p>':''
  const search=searches[tr.search]||'Roam'
  const action=b.haul?'Repeat fixes her route until she is free.':!b.auto?'Manual orders take priority.':
    b.task==='scout'&&b.reason?'Scouting now · '+esc(b.reason):''
  const next=s.searchPolicy?'Your '+searches[s.searchPolicy]+' order sets her next search.':'Her preference applies when she scouts.'
  return '<div class="branch-worker"><small>SETTLED AT '+esc(a.name.toUpperCase())+'</small>'+
    '<b>'+(c.originNumber?'#'+c.originNumber+' at '+esc(row.name)+' → ':'')+'Worker '+b.number+' · Gen '+tr.generation+'</b>'+
    '<p>Local climate '+pct(climate)+' · with body size '+pct(total)+'<br>Inherited '+search+'. '+next+(action?'<br>'+action:'')+'</p>'+
    (s.lineage.species==='seed'?'<p>'+grainClock(s,b)+'<br>'+grainTiming(tr.climate)+'.</p>':'')+
    evidence+'<div class="branch-actions">'+page('inspect',b.id,'Inspect #'+b.number)+
    (pair?'<button data-act="welcome">Review shared route</button>':'')+
    '<button data-act="orders">Review orders</button></div></div>'
}

function compareCrews(a,n){
  if(n.owner!=='us')return ''
  const row=origin=>'<tr><th scope="row">'+esc(origin.name)+'</th>'+
    [a,n].map(target=>{
      const crew=residentClimate(origin.sim,target.id)
      return '<td>'+(crew.workers?pct(crew.upkeep):'—')+'</td>'
    }).join('')+'</tr>'
  return '<table class="branch-cost"><caption>Climate upkeep of living workers</caption>'+
    '<thead><tr><th scope="col">Crew</th><th scope="col">'+esc(a.name)+'</th><th scope="col">'+esc(n.name)+'</th></tr></thead>'+
    '<tbody>'+row(a)+row(n)+'</tbody></table><p>Each crew on both grounds. Includes migrants, before body size and weather.</p>'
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
  return '<p>'+comparison+'</p>'+compareCrews(a,n)+'<p>'+scent+'<br>'+exchange+'</p>'+
    '<div class="branch-actions">'+page('site',n.id,n.owner==='kin'?'Trade or reunite':'Atlas orders')+
    (n.owner==='us'?page('visit',n.id,'Visit nest'):'')+'</div>'
}

function branch(w,a,row){
  const {lineage:l,node:n}=row
  if(row.lost&&(!l?.genes||!Number.isFinite(l.generation))){
    return '<details class="branch"><summary>'+esc(row.name||n?.name||row.id)+' · Lost</summary>'+
      '<div class="branch-body"><p>Lost at '+stamp(row.ended)+'. Family record unavailable.</p>'+finalReport(row)+'</div></details>'
  }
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
    '<div class="branch-body">'+changes(row)+(queens?'<p>Local queen succession · '+l.replacements+'</p><ol>'+queens+'</ol>':'')+
    details+foundingTrace(w,row)+gardenTrace(row)+(n===a&&!row.lost?'':workerStory(a,row))+'</div></details>'
}

export function ancestryHTML(w){
  const a=site(w)
  if(!a?.sim?.lineage)return ''
  const living=[],lost=[]
  for(const n of w.nodes){
    if(!n.sim?.lineage)continue
    const record=w.ledger.find(l=>l.id===n.id&&l.seed===n.sim.seed)
    const row={...record,id:n.id,name:n.name,node:n,seed:n.sim.seed,lineage:n.sim.lineage,founded:record?.lineage,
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
      lost.push({...record,node:site(w,record.id),lineage:record.lastLineage??record.lineage,founded:record.lineage,lost:true,archive:!record.lastLineage})
    }
  }
  if(living.length<2&&!lost.length)return ''
  return '<section class="ancestry"><h2>Compare branches</h2>'+
    '<p>Divergence tracks climate preference and one neutral marker since founding. Size genes are separate. Scent governs adoption. Both score out of 100. Isolation measures the shift from ancestral flight dates. At 100%, those seasons no longer overlap. Upkeep shows the local energy change.</p>'+
    living.map(row=>branch(w,a,row)).join('')+
    (lost.length?'<details class="branch-archive"><summary>Lost nests · '+lost.length+'</summary>'+
      lost.sort((x,y)=>(y.ended||0)-(x.ended||0)).map(row=>branch(w,a,row)).join('')+'</details>':'')+
    '</section>'
}
