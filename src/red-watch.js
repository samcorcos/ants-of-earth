import {dist} from './terrain.js'
import {freeForager} from './staffing.js'

export const sightRange=185,retention=90
export const recent=(s,mark)=>s.time-mark.at<retention

export function localRaidNote(s,record=false){
  const mark=s.redWatch
  if(!mark||!recent(s,mark))return ''
  const origin='Red saw Worker '+mark.number+' on a fruit run. '
  if(mark.repeat)return 'Two fruit runs exposed. Post a guard in Atlas or rally at the entrance (P).'
  if(mark.patch){
    // A recorded report should still make sense after the ring fades.
    const clock=record?'Sightings last '+retention+'s.':
      'Sighting fades in '+Math.ceil(retention-(s.time-mark.at))+'s.'
    return 'Red spotted Worker '+mark.number+' at '+mark.patch+
      '. Focus another source (O) for free haulers. '+clock
  }
  return origin+'Detour around the red ring. A second load could draw a raid.'
}

export function drawLocalWatch(ctx,s,zoom){
  const mark=s.redWatch
  if(!mark||!recent(s,mark))return
  ctx.save()
  ctx.strokeStyle='#ff8964'
  ctx.lineWidth=2/zoom
  ctx.setLineDash([6/zoom,7/zoom])
  ctx.beginPath()
  ctx.arc(mark.x,mark.y,sightRange,0,2*Math.PI)
  ctx.stroke()
  ctx.restore()
}

// Show a carrier still approaching the patch of a visible encounter. No
// knowledge of the scout’s destination, memory or return to Red’s nest.
const name=a=>'Worker '+String(a.number).padStart(2,'0')
export function spottedFruit(s){
  const mark=s.redWatch
  if(!mark?.patch||mark.repeat||!recent(s,mark))return
  return s.foods.find(f=>f.seen&&f.amount&&f.kind==='sugar'&&
    f.name+' #'+(f.id+1)===mark.patch&&(f.fell??0)<=mark.at)
}

function approaching(s){
  const f=spottedFruit(s)
  if(!f)return
  let carrier
  for(const a of s.ants){
    if(a.rival||a.inside||a.load||a.visiting||a.task!=='forage'||a.source!==f.id)continue
    if(!carrier||dist(a,f)<dist(carrier,f))carrier=a
  }
  return carrier
}

export function sightingGoal(s){
  const note=localRaidNote(s)
  if(!note)return
  const a=approaching(s)
  if(!a)return ['Your trail was spotted',note,s.redWatch.repeat?'groupPanel':'orders']
  const action=freeForager(s,a)?'Redirect free workers in Orders.':'Inspect her in Orders.'
  return ['Your trail was spotted','Red saw Worker '+s.redWatch.number+' at '+s.redWatch.patch+
    '. '+name(a)+' is heading there. '+action,'orders']
}

export function sightingOrders(s,button){
  const mark=s.redWatch
  if(!mark||!recent(s,mark))return ''
  const seconds=Math.ceil(retention-(s.time-mark.at))
  const a=approaching(s)
  const line=mark.repeat?'Two runs exposed. A guard at the entrance can help.':
    'Another sighting here could draw a raid.'
  const action=a?(freeForager(s,a)?
    'Use Send colony elsewhere to turn her and other free workers. Loads stay on course.':
    (a.haul?'Repeat keeps her on this trail.':'She has her own orders.')+' Sending the colony elsewhere leaves her on course.'):''
  return '<div class="detail"><b>Dashed ring · '+seconds+'s left</b> '+line+
    (a?'<br>'+name(a)+' is heading to '+mark.patch+'. '+action+
      button('inspect:'+a.id,'Inspect '+name(a),'inspect'):'')+'</div>'
}
