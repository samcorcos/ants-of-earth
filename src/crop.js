// An appetite signal. No extra units of food. Use real pantry encounters
// rather than scanning the landscape or counting workers elsewhere.
import {pantryPath} from './tunnels.js'
const bin=pantryPath.at(-1)
const atBin=a=>a.inside&&Math.hypot(a.ux-bin.x,a.uy-bin.y)<20&&!a.rival&&!a.visiting
const wood=s=>s.lineage?.species==='guard'
export function cropOrder(s){
  if(!wood(s)||s.over)return 'Choose an active wood ant colony'
  if(s.crop){
    for(const a of s.ants){delete a.tasted;delete a.cropMeal}
    delete s.crop
    return 'Free workers follow Focus even after the reserve fills'
  }
  s.crop={contacts:0}
  return 'At a full pantry, returning workers can switch tasks'
}
export function cropReceipt(s,a){
  if(!s.crop||!wood(s)||s.pledge?.state==='packing'||a.load!=='sugar'||!atBin(a))return
  // A recent sweet meal stands in for a full crop. Food already counted
  // by the pantry is never duplicated in this short-lived observation.
  const b=s.ants.find(b=>a!==b&&atBin(b)&&(b.load==='sugar'||b.cropMeal>s.time))
  a.cropMeal=s.time+90
  if(!b||s.sugar<(s.reserve||12)||s.focus!==a.source||!a.auto||a.haul||a.errand||a.afterDrop||s.satellite?.inner===a.id)return
  a.tasted={source:a.source,until:s.time+90,peer:b.number}
  const r=s.crop
  r.contacts++
  r.last={number:a.number,peer:b.number,at:s.time,source:a.source}
}
export function cropPause(s,a){
  if(!s.crop||!a.tasted||!wood(s)||a.errand||s.pledge?.state==='packing')return false
  if(s.focus!==a.tasted.source||s.sugar<(s.reserve||12)||a.tasted.until<=s.time){
    delete a.tasted
    return false
  }
  return true
}
export function cropHTML(s){
  if(!wood(s))return ''
  const r=s.crop,k=r?.last
  return '<details'+(r?' open':'')+'><summary>Full crops · '+(r?'Respond':'Keep gathering')+'</summary>'+
    '<p>A crop holds liquid food inside an ant. In studied carpenter ants, full nestmates can slow the next trip. Our wood ants borrow this rule.</p>'+
    '<button data-act="lineage:wood-crop" aria-pressed="'+!!r+'">'+(r?'Keep gathering':'Respond to full crops')+'</button>'+
    '<p>At '+(s.reserve||12)+' sugar, two returning foragers meeting at the pantry can pause their sugar Focus for up to 90s. They rest or gather protein. Repeat and exports continue.</p>'+
    (r?'<p>'+(k?'Worker '+k.number+' met #'+k.peer+' · '+Math.floor(s.time-k.at)+'s ago · '+r.contacts+' pauses':'No full sisters met yet.')+'</p>':'')+'</details>'
}
