import {supplyRoute,supplyTime} from './supply.js'

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const button=(key,label)=>'<button data-act="'+key+'">'+label+'</button>'
const nest=(w,id)=>w.nodes.find(n=>n.id===id)

// Plan against the stable graph. A shipment currently crossing a bridge can
// delay a backup, but it must not make the order disappear from the menu.
function reserves(w,source,target){
  const graph={nodes:w.nodes,trips:[]}
  const options=[]
  for(const n of w.nodes){
    if(!live(n)||n===source||n===target||n.aid||n.respond||n.sim.sugar<16||n.sim.climate?.closed)continue
    const route=supplyRoute(graph,n.id,target.id)
    if(route)options.push({n,eta:supplyTime(route)})
  }
  return options.sort((a,b)=>a.eta-b.eta||b.n.sim.sugar-a.n.sim.sugar)
}

export function shortage(w,source,full=false){
  const s=source.sim,p=s?.pledge
  if(!live(source)||p?.kind!=='sugar'||s.sugar>14||p.state==='full')return
  const target=nest(w,p.to)
  if(!live(target)||target.sim.sugar>10)return
  if(!target.sim.climate?.closed&&p.state!=='dry'&&s.sugar>6)return
  const trails=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount&&
    (f.id===p.source||f.taught))
  if(trails.length>1||trails[0]?.amount>8)return
  const helped=w.nodes.find(n=>n!==source&&live(n)&&n.aid===p.to)
  if(helped&&helped.sim.sugar>=16&&!full)return
  const options=full?reserves(w,source,target):[]
  const trail=trails.length?trails[0].name+' · '+trails[0].amount+' loads left':'No taught fruit left'
  const dispatch=options.map(({n,eta})=>button('relief:'+source.id+':'+n.id,
    'Share from '+n.name+' · '+n.sim.sugar+' stored · '+eta+'s')).join('')
  return {kind:'shortage',id:source.id,priority:1,
    title:'Last trail · '+source.name,
    status:trail+' · '+target.name+' has '+target.sim.sugar+' sugar',
    detail:source.name+' needs fruit for its own '+s.ants.filter(a=>!a.rival).length+
      ' workers and for '+target.name+'. Visit to find and deliver another sweet load.'+
      (helped?' '+helped.name+' already shares surplus.':'')+
      (options.length?' Or dedicate another nest’s relief route. Each shipment costs six sugar, sent with at least 16 stored when '+target.name+' has fewer than seven. Traffic can delay departure.':''),
    actions:button('visit:'+source.id,'Search for fruit')+dispatch,
    options}
}

export function addRelief(w,sourceId,reserveId){
  const source=nest(w,sourceId)
  const option=source&&shortage(w,source,true)?.options.find(o=>o.n.id===reserveId)
  if(!option)return 'No open relief order here'
  const target=nest(w,source.sim.pledge.to)
  option.n.aid=target.id
  return option.n.name+' now shares with '+target.name+'. Change this in the Atlas from '+option.n.name+'.'
}
