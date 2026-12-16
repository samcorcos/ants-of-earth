// Only use a shared patch the player can already enter. In particular, a
// distant scout seeing a guard count does not get access to worker orders.
export function cropSight(s,n,origin){
  if(!n?.owner)return
  const f=[s.field,s.shore,...(s.grounds??[])].find(p=>p?.sites.includes(n.id))
  if(!f)return
  const i=f.sites.indexOf(n.id),a=f.workers[i]
  if(!a?.away||a.owner!==n.owner||!a.leg)return
  const entries=f.sites.map(id=>s.nodes.find(site=>site.id===id)).filter(site=>site?.owner===s.me.id)
  const home=entries.find(site=>site.id===origin?.id)??entries[0]
  if(!home)return
  const crop=f.crops[0],gate=f.gates[i],leg=a.leg
  const left=leg.end-s.tick
  if(left<=0)return
  const name=crop.name.toLowerCase()
  if(leg.wait){
    const earlier=f.workers.some(other=>other?.leg?.wait&&other.leg.start<leg.start)
    const tied=f.workers.some(other=>other!==a&&other?.leg?.wait&&other.leg.start===leg.start)
    const place=earlier?'behind another worker':tied?'tied for first pick':'first in line'
    return {home,waiting:true,label:'Waiting · '+left+'s',
      detail:'Worker '+place+' at the '+name+'. '+left+'s until the next crop.'}
  }
  if(!leg.blocked&&leg.to.x===gate.x&&leg.to.y===gate.y){
    const food=a.ration?'a spilled ration':a.load===1?name:a.load?'a seed':''
    return {home,label:'Gate · '+left+'s',detail:'Worker heading for the gate '+(food?'with '+food:'empty-handed')+
      '. '+left+'s to reach home.'+(!food&&crop.ready>s.tick?' The '+name+' ripens in '+(crop.ready-s.tick)+'s.':'')}
  }
  if(a.ration)return {home,label:'Carrying',detail:'A worker took the spilled ration. She still has to get home.'}
  if(a.load===1)return {home,label:'Carrying',detail:'A worker is carrying the '+name+'. She still has to get home.'}
}
