// The yard can preset an ordinary public choice. A flight never carries
// a worker ID, a local site or a trace to the server or into shared saves.
const repeats=new WeakMap()
export const repeatFor=flight=>repeats.get(flight)
export function rememberRepeat(w,flight){
  if(!flight.summer)return flight
  const s=w.nodes.find(n=>n.id===w.active)?.sim
  const a=s?.ants?.find(a=>a.id===s.player&&!a.rival&&!a.visiting)
  const loads=a?.haul?.loads
  if(Number.isSafeInteger(a?.number)&&a.number>0&&Number.isSafeInteger(loads)&&loads>=2)
    repeats.set(flight,{worker:a.number,loads,guard:!!s.gateWatch?.size})
  return flight
}

export function rotation(s,n,f,a,repeat){
  if(!f.cover||!a?.auto||!a.returning||!a.load||!Number.isInteger(a.picked)||
    n.owner!==s.me.id||a.owner!==s.me.id)return
  const sourceOf=path=>{
    const end=path?.at(-1)
    return end?f.crops.findIndex(c=>Math.hypot(c.x-end.x,c.y-end.y)<1):-1
  }
  const source=sourceOf(a.paths?.[1])
  if(source<0||source===a.load-1||sourceOf(a.route)!==a.load-1)return
  const food=source===0?f.crops[0].name.toLowerCase():source===1?'west seed':'east seed'
  const guard=s.me.policy==='guard'
  const plan=source||!repeat?'home':repeat.guard&&guard?'recall':'crop'
  const memory=!source&&repeat?'Solo worker '+repeat.worker+' repeated '+repeat.loads+' loads. '+
    (plan==='recall'?'Gate watch also set. ':''):''
  return {source,picked:a.picked,food,guard,plan,memory}
}

// Keep the plan and the same controls across polls of a loaded leg.
// Starting a different return resets the local suggestion.
export function rotationPanel(holder,send,repeat){
  const select=holder.querySelector('select'),button=holder.querySelector('button')
  const detail=holder.querySelector('p')
  let trip
  button.onclick=()=>{
    if(trip)send({action:'switch',source:trip.source,picked:trip.picked,plan:select.value})
  }
  return (s,n,f,a)=>{
    const option=rotation(s,n,f,a,repeat)
    holder.hidden=!option
    if(!option){trip=null;return}
    if(option.picked!==trip?.picked||option.source!==trip?.source)select.value=option.plan
    trip=option
    select.hidden=!!trip.source
    select.options[2].disabled=!trip.guard
    button.textContent='Switch to '+trip.food+' · 1 stock'
    select.onchange=()=>{
      button.disabled=s.me.stock<1||select.selectedOptions[0]?.disabled
      const plan=select.value==='recall'?'Guard can recall her before pickup.':
        select.value==='crop'?'Wait through a missed pickup, even under attack.':'Return on a miss. Wait at home for ripening.'
      detail.textContent=trip.memory+n.name+' · From next harvest if free. '+plan+
        ' One guard leaves. Lost cargo keeps the plan. Capture cancels it. No refund.'
    }
    select.onchange()
  }
}
