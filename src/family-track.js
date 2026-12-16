// Compare historical climate preferences on the SAME ground. Preserved worker
// traits can also belong to immigrants, so don't infer their parentage from
// matching generation numbers alone.
import {familyHistory} from './parentage.js'
import {cost} from './lineage.js'
import {biasOf} from './worker-traits.js'
import {frameLoad} from './descent.js'

const names={sun:'Sun runners',shade:'Canopy walkers',mixed:'Valley foragers'}
const localNames={sun:'Local warmer',shade:'Local cooler',mixed:'Local middle'}
const pct=x=>(x>0?'+':'')+x+'%'
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

function track(w,n){
  const l=n.sim.lineage
  const place=id=>w.nodes.find(b=>b.id===id)?.name||id
  const events=[{generation:0,climate:0,name:place('home'),mate:'First queen'}]
  for(const e of familyHistory(w,l)){
    const mate=e.breeding?(e.breeding==='canopy'?'Wet canopy':'Dry ridge'):(e.local?localNames:names)[e.choice]
    events.push({...e,name:place(e.habitat),mate:e.queen||mate||'Flight'})
  }
  for(const e of l.successionLog??[])events.push({...e,name:n.name,mate:e.queen})
  events.sort((a,b)=>a.generation-b.generation)
  if(events.at(-1).generation!==l.generation)events.push({generation:l.generation,name:n.name,mate:'Current queen',climate:l.genes.climate})
  const recent=events.length>5?[events[0],...events.slice(-4)]:events
  const rows=recent.map(({generation,climate,name,mate},i)=>{
    const y=38+i*26,upkeep=cost(climate,n.id)
    const latest=i===recent.length-1
    const gap=i>0&&generation-recent[i-1].generation>1
    const x=308+Math.round(42*climate)
    return (i?'<path d="M6 '+(y-26)+'v26" stroke="#94b38c" '+(gap?'stroke-dasharray="2 3"':'')+'/>':'')+
      '<circle cx="6" cy="'+y+'" r="'+(latest?4.5:3)+'" fill="'+(latest?'#ffd182':'#b1d49d')+'"/>'+
      '<g transform="translate(0 '+y+')" fill="'+(latest?'#ffe1a1':'#eaeada')+'">'+
      '<text x="16">'+generation+'</text><text x="53">'+esc(name)+'</text><text x="151"'+
      (mate.length>15?' textLength="104" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(mate)+'</text>'+
      '<path d="M266 0h84" stroke="#405149" stroke-width="3"/><path d="M308 0H'+x+'" stroke="'+(climate<0?'#8cced5':'#eabe73')+'" stroke-width="3"/>'+
      '<circle cx="'+x+'" r="4" fill="'+(climate<0?'#8cced5':'#eabe73')+'"/>'+
      '<text x="420" text-anchor="end">'+pct(upkeep)+'</text></g>'
  })
  return '<small>'+esc(n.name.toUpperCase())+' · MODEL GENERATIONS · CLIMATE COST HERE</small>'+
    '<svg viewBox="0 0 426 '+(29+rows.length*26)+'" role="img" aria-label="Founding queen and recent generations. Climate cost on '+esc(n.name)+' ground">'+
    '<g fill="#b1c7b3" font-size="12"><text x="16" y="13">Gen</text><text x="53" y="13">Nest</text><text x="151" y="13">Mate or habitat</text>'+
    '<text x="263" y="13">Wet</text><text x="352" y="13" text-anchor="end">Dry</text><text x="420" y="13" text-anchor="end">Sugar</text></g>'+rows.join('')+'</svg>'
}
export function livingFamilies(w,n){
  // Inspect addresses the current nest. An independent nest in Atlas can
  // have workers with the same ids and numbers as the local crew.
  if(n.id!==w.active||n.owner!=='us')return ''
  const s=n.sim,l=s.lineage
  const all=s.ants.filter(a=>!a.rival&&!a.visiting)
  const migrant=a=>a.origin&&a.career?.homeSeed!==s.seed
  const arrivals=all.filter(a=>migrant(a)&&a.career?.inherited)
  const veterans=all.filter(a=>!migrant(a)&&a.career?.inherited?.generation<l.generation)
  if(!veterans.length&&!arrivals.length)return ''
  const size=a=>a.career?.frame?.size||0
  const climate=a=>cost(biasOf(s,a),n.id)
  const total=a=>Math.round(climate(a)+100*frameLoad(size(a)))
  const strongest=list=>list.sort((a,b)=>size(b)-size(a)||total(a)-total(b))[0]
  const cheapest=list=>list.sort((a,b)=>total(a)-total(b))[0]
  const recent=all.filter(a=>!migrant(a)&&(a.career?.inherited?.generation??l.generation)===l.generation)
  const left=strongest(veterans.length?veterans:arrivals)
  const right=recent.length?(size(left)>0?cheapest(recent):strongest(recent)):
    veterans.length&&arrivals.length?strongest(arrivals):
    [...veterans,...arrivals].find(a=>a.career.inherited.generation!==left.career.inherited.generation)
  function card(a){
    const gen=a.career?.inherited?.generation??l.generation
    const detail=size(a)>0?'Lifts beetles alone':size(a)<0?'Slower with food':'Ordinary pace'
    return '<button data-act="inspect:'+a.id+'"><b>Inspect #'+String(a.number).padStart(2,'0')+' · Model Gen '+gen+'</b>'+
      '<span>'+(migrant(a)?'From '+esc(a.origin)+'<br>':'')+detail+'<br>'+pct(climate(a))+' climate · '+pct(total(a))+' total</span></button>'
  }
  const previous=!veterans.length?'':veterans.length===1?'One worker still follows an earlier family.':
    veterans.length+' of '+all.length+' workers still follow an earlier family.'
  const moved=!arrivals.length?'':arrivals.length===1?'One migrant keeps her birth family’s traits.':
    arrivals.length+' migrants keep their birth families’ traits.'
  return '<div class="living-family">'+track(w,n)+
    '<div class="detail">'+[previous,moved].filter(Boolean).join(' ')+' Sugar totals include body size, before weather.</div>'+
    '<div class="lineage-policies">'+card(left)+(right?card(right):'<span>New eggs inherit the current family.</span>')+'</div></div>'
}
