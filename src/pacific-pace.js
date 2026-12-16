// Experimental gameplay curve. The station normal supplies the input, not a
// forecast or a measured ant locomotion coefficient.
export function inBand({band},x,y){
  for(let i=1;i<band.length;i++){
    const p=band[i-1],q=band[i],dx=q.x-p.x,dy=q.y-p.y
    const t=Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy)))
    if((x-p.x-t*dx)**2+(y-p.y-t*dy)**2<130**2)return true
  }
  return false
}
export function pacificPace(p,a){
  return inBand(p,a.x,a.y)?1/(1+p.mm/(a.load?270:420)):1
}

// A one-tide watch, or the unpaid cost of habitat recovery. The linked
// people and resources are a game convention, not ant travel over water.
export function pacificWatch(s,e,t){
  const watch=s.pacificWatch
  if(t!==0||!watch)return
  if(watch.credit){
    e.secured=true
    watch.credit=false
    watch.secured=(watch.secured||0)+1
  }
  const paid=Math.min(watch.debt,Math.max(0,s.sugar-2))
  watch.debt-=paid
  watch.paid+=paid
  s.sugar-=paid
}

export default {
  id:'pacific',applies:s=>!!s.pacific,overlayPace:(s,a)=>pacificPace(s.pacific,a)
}
