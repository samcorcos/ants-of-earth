// The story follows the living branch. Moving our camera or giving up
// command of its workers does not kill them. Only a local birth counts.
export function roseResult(run,n,elapsed){
  const s=n?.sim
  const same=s&&s.seed===run.seed
  if(same&&!run.emerged){
    const birth=s.events.find(e=>e.kind==='birth'&&e.time>run.localStart)
    if(birth)run.emerged=birth.number
  }
  if(!same||s.over||!['us','kin'].includes(n.owner)){
    return run.emerged?'Worker '+run.emerged+' emerged, but Rose Garden fell afterward.':
      'Rose Garden fell before a sister emerged. Try digging and sending a younger worker while the brood grows.'
  }
  if(elapsed<360-1e-6)return
  const alive=s.ants.filter(a=>!a.rival&&!a.visiting).length
  const branch=n.owner==='kin'?'Independent Rose Garden':'Rose Garden'
  const growth=run.emerged?'Worker '+run.emerged+' emerged.':'No new sister yet.'
  return branch+' · '+alive+' adult'+(alive===1?'':'s')+' alive at six minutes · '+
    (s.stats.fed-run.meals)+' fed · '+s.larvae+' waiting. '+growth
}
