import {dist,point,passable} from './terrain.js'
import {beach} from './locality.js'

export const wrack={x:1380,y:1425}
export const stamp=e=>e.age%150+(e.fraction||0)
export const submerges=(e,p)=>!e.secured&&beach({x:p.x,y:p.y-210*Math.min(1,Math.max(0,(90-stamp(e))/30))})
const ready=(s,a)=>s.habitat==='coast'&&a&&!a.load&&!a.inside&&a.task!=='flee'&&!a.errand
const approach='Investigating the kelp'
const pursue='Chasing the sandhopper'

export function prompt(s,a){
  if(!ready(s,a))return
  const e=s.ecology,h=e.hopper
  if(!h&&dist(a,wrack)<440&&!submerges(e,wrack)&&stamp(e)<90)
    return {p:wrack,text:'Rustling kelp'}
  if(h?.to&&!h.gone&&!h.caught&&!h.chase&&h.id===a.id)
    return {p:h.to,text:'Catch · '+Math.ceil(7-h.flight)+'s'}
}
export function flush(s,a,command){
  const item=prompt(s,a)
  if(!item)return
  const e=s.ecology
  command(s,{type:'move',...point(item.p)})
  if(!e.hopper){
    e.hopper={id:a.id}
    a.reason=approach
  }else{
    e.hopper.chase=true
    a.reason=pursue
  }
}

export function hopStep(s,dt,report,command){
  const e=s.ecology,h=e.hopper
  if(!h)return
  if(h.caught){
    const remains=s.foods[h.source]
    if(remains?.amount&&submerges(e,remains)){
      remains.amount=0
      if(s.focus===remains.id)s.focus=-1
      report(s,'Surf washed away the remaining sandhopper')
    }
    return
  }
  if(h.gone){if(stamp(e)<1)delete e.hopper;return}
  const a=s.ants.find(a=>a.id===h.id)
  function escape(reason){
    h.gone=reason
    if(a&&a.id===s.player&&!a.auto&&(a.reason===pursue||a.reason===approach))command(s,{type:'cancel'})
    report(s,reason)
  }
  if(!h.to){
    if(!a||a.reason!==approach||a.auto||a.id!==s.player){delete e.hopper;return}
    if(submerges(e,wrack))return escape('The kelp went underwater')
    if(dist(a,wrack)>68)return
    const dir=Math.atan2(wrack.y-a.y,wrack.x-a.x)
    h.to=passable(s,{x:wrack.x+132*Math.cos(dir),y:wrack.y+132*Math.sin(dir)})
    h.flight=0
    h.dir=dir
    report(s,'Sandhopper! Follow its jump before it burrows.')
    return
  }
  h.flight+=dt
  if(h.chase&&(!a||a.id!==s.player||a.auto||a.reason!==pursue))h.chase=false
  if(h.flight<1.1)return
  if(submerges(e,h.to))return escape('Sandhopper reached the surf · approach from the sea next time')
  if(h.flight>=7)return escape('Sandhopper burrowed in the sand')
  if(!a||!h.chase||a.id!==s.player||a.auto||dist(a,h.to)>9||a.reason!==pursue)return
  h.at=s.time;h.caught=true
  const f={...point(h.to),id:s.foods.length,amount:2,max:2,kind:'protein',heavy:false,seen:true,name:'Sandhopper',hopper:true}
  s.foods.push(f)
  h.source=f.id
  report(s,beach(f)?'Beach catch · get both loads home before high tide':'Dry catch · above the wrack, no tide bonus')
  command(s,{type:'food',id:f.id})
}


export default {
  id:'hopper',
  applies:s=>s.habitat==='coast'&&!!s.ecology,
  commands:{flush:(s,a,c,notify,command)=>flush(s,a,command)},
  step:hopStep
}
