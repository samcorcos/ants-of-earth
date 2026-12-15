import {nextFamilySeed,broodOdds,foundFamily,varying,scoutOffer,scoutNote} from './descent.js'
import {lineageOrder} from './lineage.js'

// The family, including the candidate males, is fixed for this queen.
// Preview Mendelian probabilities. No worker or food draw is examined.
export function preview(s,investment){
  const child={history:[]}
  foundFamily({...s.lineage,investment},child,nextFamilySeed(s))
  const f=child.family,odds=broodOdds(f)
  return {small:Math.round(100*odds.small),large:Math.round(100*odds.large),loci:varying(f),before:f.before}
}

const names={single:'One sire · free',light:'Light sires',strong:'Heavy sires',many:'Three sires'}
export function mateHTML(s,flightCost){
  const paid=s.lineage.investment
  const key=paid||'single'
  const offer=scoutOffer(s)
  const choice=preview(s,key)
  const available=paid||s.protein>=flightCost+2
  const options=['light','strong','many'].map(id=>{
    const p=preview(s,id)
    return '<button data-act="mates:'+id+'" '+(!available||paid===id?'disabled':'')+'>'+
      '<b>'+names[id]+'</b> · '+p.small+'% small · '+p.large+'% large · '+p.loci+'/4</button>'
  }).join('')
  const title=key==='scout'?offer.label:names[key]+(paid||offer.closed?'':' · Size & scouting')
  return '<details class="sire"><summary>'+title+' · '+choice.large+'% large · '+choice.small+'% small</summary>'+
    '<p class="detail">The queen and sire set size odds for new workers. Large sisters lift beetles alone (+22% sugar use). Small sisters save 22% but carry more slowly. Variable loci in this model · '+choice.before+'/4 → '+choice.loci+'/4.</p>'+
    (paid?'Paid · switch freely before takeoff':available?'Choose for 2 protein now · launch costs extra':'Need '+(flightCost+2)+' protein including the flight')+options+
    '<button data-act="mates:scout" '+(!available||offer.closed||paid==='scout'?'disabled':'')+'><span><b>'+offer.label+'</b><br>'+offer.detail+'</span></button>'+
    '<p class="detail">'+scoutNote+'</p>'+
    '</details>'
}

export function chooseSire(s,id,flightCost){
  if(!s.lineage.investment&&s.protein<flightCost+2)return 'Keep protein for the flight'
  return lineageOrder(s,'mate-'+id)
}
