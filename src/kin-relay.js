// A familiar worker who emigrated before independence can vouch for
// through traffic from her birth nest. This is a game rule about social
// contact, separate from breeding, the climate model and nest odor.
import {ageInfo} from './cohorts.js'

const alive=n=>n?.sim&&!n.sim.over
export function host(n,a){
  if(!alive(n)||!alive(a)||a===n||a.owner!=='us')return
  return n.sim.ants?.find(b=>!b.rival&&!b.visiting&&b.health>0&&b.career?.homeSeed===a.sim.seed&&b.career?.originNumber!=null)
}
export function transit(w,id,from,to){
  const n=w.nodes.find(n=>n.id===id)
  if(!alive(n))return false
  if(n.owner==='us')return true
  if(n.owner!=='kin'||!from||!to)return false
  return w.nodes.some(a=>(a.id===from||a.id===to)&&host(n,a))
}

export function relayNotice(w,n,preview=false){
  if(!alive(n))return ''
  const rows=[]
  for(const a of w.nodes){
    const b=host(n,a)
    if(!b)continue
    const {early,late}=ageInfo(n.sim,b)
    rows.push('Worker '+b.number+' from '+a.name+' can guide convoys between that nest and another neighbor when no managed route is open. About '+Math.floor(early/60)+'–'+Math.ceil(late/60)+' min left in her life.')
  }
  if(!rows.length)return preview?'<p>Through routes close. To keep one open, first settle a sister from a neighboring nest here.</p>':''
  return '<p><b>Familiar guides</b><br>'+rows.join('<br>')+'</p><p>Only traffic passing through can use the route. If the last guide dies, a shipment on that route can be lost. A guide does not prevent a scent refusal.</p>'
}
