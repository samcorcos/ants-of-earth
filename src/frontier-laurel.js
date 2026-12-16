// The crop, guard counts and current visit are public to a neighboring
// resident. Rival stores and plans are private. A richer plot can make a
// target attractive, but the player never gets a future order here.
export function lastLayer(s,n,f,a){
  const {me,tick}=s,g=n.ground
  if(n.name!=='Laurel'||f.region!=='American River'||n.owner!==me.id||
     n.yield!==2||g?.base!==3||g.sown||g.pending||!a||a.ration||a.leg?.blocked)return
  const same=(p,q)=>p?.x===q.x&&p.y===q.y
  const seed=f.crops[1],carry=a.load===2&&same(a.leg?.to,f.gates[0])
  if(!carry){
    if(seed.until||a.load||a.returning||!a.scatter)return
    if(a.away?!same(a.leg?.to,seed):!a.auto||a.duty||a.retry>tick||n.guard<=5||
      n.siegeUntil>tick||!same(a.route?.at(-1),seed))return
  }
  // Allow a whole rain cycle for an unconfirmed return. The last
  // loaded leg has an actual arrival second, including at a rise.
  const back=carry?a.leg.end:tick
  const natural=g.until<=(carry?back+120-(back+60)%120:tick+120)
  if(natural)return
  const full=me.stock>=80-(me.pledge??0)
  if(!a.scatter)return full?'Scattering off. No room to store this seed while the pantry is full. Yield stays at 2 for now.':undefined
  const rival=o=>o.guard>5&&o.owner!==me.id&&s.players.some(p=>p.id===o.owner&&p.ai)&&
    !s.deals.some(d=>d.accepted&&(d.from===o.owner||d.to===o.owner))&&
    !(me.returnSite?.host===o.owner&&me.returnSite.until>tick)&&
    !(me.harvest?.signed!=null&&me.harvest.people.includes(o.owner))
  const neighbors=s.nodes.filter(o=>n.links.includes(o.id)&&rival(o))
  if(!neighbors.length)return
  const gates=neighbors.slice(0,2).map(o=>o.name+' '+o.guard).join(' · ')
  const clock=carry?' She unloads in '+(back-tick)+'s.':''
  return 'Yield 2 → 3 may draw raids. Nearby guards · '+gates+'.'+clock+
    ' Stop scattering to delay recovery.'+(full?' Pantry full.':'')
}

// Keep active trip reports. At the gate, offer a shift only when the
// player can cover the 12 start, one 5-stock call and the 12 reserve.
export function nurseWatch(s,n,f,a,attacks){
  const {me,tick}=s
  if(n.name!=='Laurel'||f.region!=='American River'||n.owner!==me.id||n.ground||
     !a?.runs||a.away||n.readyAt>tick||me.duty||me.dutyReady>tick||
     me.policy!=='guard'||me.stock<29)return
  if(!['Returning to guard duty.','Defending the nest. Five guards must stay.',
     'Pantry full. Waiting at the nest.'].includes(a.report))return
  const raids=attacks.filter(r=>r.to===n.id&&r.type==='raid')
  if(!raids.length||raids.length===1&&!(n.siegeUntil>tick&&n.guard<9))return
  const pressure=raids.length>1?raids.length+' raids approaching.':'Under siege.'
  return pressure+' Back to region → Call nurses for 12 stock. Below 9 guards in a siege, each pair costs 5 more.'
}
