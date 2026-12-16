import {supplyRoute,supplyTime} from './supply.js'
import {shareMin,aidBelow} from './relief.js'
import {pantryStatus} from './pantry.js'
import {scentBarrier} from './scent.js'

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button=(key,label)=>'<button data-act="'+key+'">'+esc(label)+'</button>'
const nest=(w,id)=>w.nodes.find(n=>n.id===id)

// Planning uses quiet roads. Keep a backup available even while a convoy
// occupies a shared lane. Each donor has one relief order.
// Harvest pledges can coexist. Packed loads are already out of pantry stock.
const legs=route=>route.slice(1).map((id,i)=>route[i]+'>'+id)
function reserves(w,source,target,to){
  const graph={...w,trips:[]}
  const options=[]
  const claimed=new Set()
  for(const n of w.nodes)if(live(n)){
    for(const destination of [n.aid,n.sim.pledge?.to]){
      const route=destination&&supplyRoute(graph,n.id,destination)
      if(route)for(const leg of legs(route))claimed.add(leg)
    }
  }
  for(const n of w.nodes){
    if(!live(n)||n===source||n===target||n.aid||n.respond||
        n.sim.sugar<shareMin||n.sim.climate?.closed)continue
    const route=supplyRoute(graph,n.id,to.id)
    if(!route)continue
    const now=supplyRoute(w,n.id,to.id)
    const shared=legs(route).some(leg=>claimed.has(leg))
    options.push({n,eta:supplyTime(route),shared,cargo:scentBarrier(w,route)?4:6,
      busy:!now||now.some((id,i)=>id!==route[i])})
  }
  return options.sort((a,b)=>a.eta-b.eta||b.n.sim.sugar-a.n.sim.sugar)
}

function destination(w,n){
  const {left,empty,loss,incoming,sprouts}=pantryStatus(w,n)
  const scout=n.sim.ants.filter(a=>!a.rival&&!a.visiting&&!a.inside&&!a.load&&!a.haul&&
    a.task==='scout'&&a.health<=.5).sort((a,b)=>a.health-b.health)[0]
  const dedicated=w.nodes.filter(a=>live(a)&&a.aid===n.id)
  const count=n.sim.ants.filter(a=>!a.rival&&!a.visiting).length
  const timing=empty?'Risk of loss in ~'+loss+'s':'~'+left+'s at base upkeep'+(sprouts?' + sprouts':'')
  const heat=n.id==='desert'&&!empty?'<br>Noon travel costs extra.':''
  return '<div class="relief-site"><b>'+esc(n.name)+'</b><span>'+
    count+(count===1?' worker':' workers')+' · '+n.sim.sugar+' sugar<br>'+timing+heat+
    (incoming?'<br>+'+incoming.sugar+' due in ~'+incoming.seconds+'s':'')+
    dedicated.map(a=>'<br>'+esc(a.name)+' dedicated').join('')+'</span>'+
    button((n.sim.incubation?'inspectSite:':'visit:')+n.id,n.sim.incubation?'View site':'Visit '+n.name)+
    button('pantries::'+n.id,'Review sugar aid')+
    (scout?button('watchScout:'+n.id+':'+scout.id,'Follow Worker '+scout.number+' · '+Math.round(scout.health*100)+'% strength')+
      '<span>Retreat with R to rest at home.</span>':'')+'</div>'
}

function dispatch(w,source,target,feeders,options){
  const donors=new Set([...feeders,...options].map(v=>v.n))
  if(!donors.size)return ''
  const send=(n,to,paths)=>{
    const offer=paths.find(v=>v.n===n)
    if(!offer)return '<span>Route closed</span>'
    const {busy,shared,eta,cargo}=offer
    return button('relief:'+source.id+':'+n.id+':'+to.id,'To '+to.name+
      ' · '+eta+'s'+(busy?' · lane busy':shared?' · shared lane':'')+(cargo<6?' · scent gap costs 2':''))
  }
  let html='<p>Dedicate one route per donor. A donor with '+shareMin+'+ sugar sends six when the receiver has fewer than '+aidBelow+
    '. Travel times assume a clear route. Convoys sharing a lane must wait for one another.</p>'
  for(const n of donors){
    const pledge=n.sim.pledge&&nest(w,n.sim.pledge.to)
    const note=pledge?' · also packs for '+pledge.name:''
    html+='<b>'+esc(n.name+' · '+n.sim.sugar+' stored'+note)+'</b>'+send(n,source,feeders)+send(n,target,options)
  }
  return html
}

function advice(source,known){
  const s=source.sim
  if(!known.length){
    if(s.climate?.closed)return 'No known fruit at '+source.name+'. Exposed fruit cannot survive the peak. Review sugar aid for both nests.'
    return 'No fresh fruit reported at '+source.name+'. Review sugar aid to send a convoy or let a donor choose the most urgent nest. Visit to scout.'
  }
  const safe=known.filter(f=>!(f.alarm>s.time))
  if(!safe.length)return 'Every known sweet trail at '+source.name+' has a rival alarm. Check the trail before sending more workers.'
  const fresh=safe.find(f=>!f.taught)
  return fresh?'At '+source.name+', bring one load from '+fresh.name+' #'+(fresh.id+1)+' home to teach the trail.':
    'Visit '+source.name+' to carry a load or find a new sweet trail. Both nests need sugar.'
}

export function shortage(w,source,full=false){
  const s=source.sim,p=s?.pledge
  if(!live(source)||p?.kind!=='sugar'||s.sugar>14||p.state==='full')return
  const target=nest(w,p.to)
  if(!live(target)||target.sim.sugar>10)return
  if(!target.sim.climate?.closed&&p.state!=='dry'&&s.sugar>6)return
  const known=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount)
  const trails=known.filter(f=>f.id===p.source||f.taught)
  if(trails.length>1||trails[0]?.amount>8)return
  const covered=n=>w.nodes.some(a=>live(a)&&a!==source&&a!==target&&a.aid===n.id&&a.sim.sugar>=shareMin)
  if(!full&&s.sugar>=aidBelow&&target.sim.sugar>=aidBelow&&covered(target))return
  const options=full?reserves(w,source,target,target):[]
  const feeders=full?reserves(w,source,target,source):[]
  const trail=trails.length?trails[0].name+' · '+trails[0].amount+' loads left':known.length?'No proven trail':'No known fruit'
  return {kind:'shortage',id:source.id,priority:1,
    title:'Last trail · '+source.name,
    status:s.sugar+' sugar · '+trail+' · '+target.name+' has '+target.sim.sugar+' sugar',
    detail:advice(source,known),
    actions:full?destination(w,source)+destination(w,target)+dispatch(w,source,target,feeders,options):'',
    options,feeders}
}

export function addRelief(w,sourceId,reserveId,destinationId){
  const source=nest(w,sourceId)
  const alert=source&&shortage(w,source,true)
  const to=destinationId??source?.sim?.pledge?.to
  const options=to===sourceId?alert?.feeders:to===source?.sim?.pledge?.to?alert?.options:null
  const option=options?.find(o=>o.n.id===reserveId)
  if(!option)return 'No open relief order here'
  option.n.aid=to
  return option.n.name+' now shares with '+nest(w,to).name+'. Change this in the Atlas from '+option.n.name+'.'
}
