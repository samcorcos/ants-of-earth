import {heat} from './terrain.js'
import {grainCrew,grainOutlook} from './grain-window.js'

// Flooded stores are carried out of two granaries. Grain recovered elsewhere
// cannot refill them. The baseline is attached to the founding population.
const dry=n=>n.sim.lineage.economy.reserve
const button=(id,label,off=false)=>'<button data-act="ending:'+id+'"'+(off?' disabled':'')+'>'+label+'</button>'

export function coolSeconds(s){
  let cool=0
  for(let i=1;i<=120;i++)if(heat(s.time+i)<.4)cool++
  return cool
}
const ready=n=>dry(n)>=4
const details=n=>dry(n)+' dry seeds · '+coolSeconds(n.sim)+'s cool · '+n.sim.ants.filter(a=>!a.rival&&!a.visiting&&a.role==='carrier').length+' Carriers<br>'+grainOutlook(n.sim)
const goal='Floodwater reaches two stores. Carry four wet seeds out of each. Each crew must gather four fresh seeds within 120 seconds.'
const tip='Check Workers. Each sister must unload from dry ground during her own gathering hours. Use Send colony on fruit or Shift-click Send me to repeat. A trained runner can bring two seeds back at once.'
export function rescueChoice(w,sites){
  const anchor=sites.find(n=>n.id===w.firstStore&&ready(n))
  return '<p>'+goal+' Choose the two nests whose workers will save the stores.</p><p>'+tip+'</p>'+
    (anchor?'<strong>'+anchor.name+' selected · choose the other store to begin</strong>':'<strong>Choose the first store · no cost until both are selected</strong>')+
    '<div class="ending-ledger">'+sites.map(n=>{
      const action=anchor===n?button('store-clear','Change'):anchor?
        button('sow-'+anchor.id+'-'+n.id,'Begin here',!ready(n)):button('store-'+n.id,'Select',!ready(n))
      return '<div><span>'+n.name+'<small>'+details(n)+'</small></span>'+action+'</div>'
    }).join('')+'</div>'
}
export function selectStore(w,sites,id){
  if(id==='clear'){
    delete w.firstStore
    return 'Choose two stores'
  }
  const n=sites.find(n=>n.id===id&&ready(n))
  if(!n)return 'Choose a living nest with four dry seeds'
  w.firstStore=id
  return n.name+' · choose one more granary'
}
export function readyStores(action,sites){
  const pair=action.split('-').slice(1).map(id=>sites.find(n=>n.id===id&&ready(n)))
  if(pair.length!==2||!pair.every(Boolean)||pair[0]===pair[1])return
  return pair
}
export function rescueStatus(f,rows){
  const pair=f.stores.map(s=>rows.find(r=>r.n.id===s.id&&r.n.sim.seed===s.seed))
  const lost=f.stores.find((_,i)=>!pair[i])
  if(lost)return {lost:lost.name+' lost its granary'}
  const label=pair.map(r=>r.n.name+' '+r.count+'/4').join(' · ')
  return {label,pair,ready:pair.every(r=>r.count>=4)}
}
export function rescueBoard(w,rows){
  const f=w.finale,{pair,lost,label}=rescueStatus(f,rows)
  if(lost)return '<p>'+lost+'</p>'
  return '<strong>'+label+'</strong><p>'+goal+'</p><progress value="'+f.elapsed+'" max="120"></progress>'+
    '<div class="ending-ledger">'+pair.map(({n,count})=>'<div><span>'+n.name+' · '+count+'/4<small>'+
      grainCrew(n.sim)+' · '+dry(n)+' dry seeds</small></span>'+
      (w.active===n.id?'<button data-act="orders">Orders</button>':'<button data-act="visit:'+n.id+'">Visit</button>')+'</div>').join('')+
    '</div><p>'+tip+'</p>'+button('withdraw','Withdraw and regroup')
}
