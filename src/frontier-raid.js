// Both panels pass their visible hostile arrivals, earliest first. Describe
// thresholds at impact, never forecast a rival's next move or the next harvest.
export function raidCue(s,n,attacks){
  if(n.owner!==s.me.id||![3,4].includes(n.guard))return ''
  const raid=attacks.find(a=>a.to===n.id)
  if(raid?.type!=='raid')return ''
  const claim=attacks.find(a=>a.to===n.id&&a.type==='claim')
  const trail=n.detour
  const relief=trail?.taught&&!trail.freight?.run&&!trail.freight?.auto&&trail.readyAt<=raid.arrival&&
    !(trail.path[1]===4&&trail.rootClosedUntil>raid.arrival)&&s.me.stock>=trail.cost
  return 'At impact, 4+ guards repel the raid but lose 2 guards and risk a 75s siege. Below 4, risk up to 5 stock instead. '+
    (relief?'Relief may spend '+trail.cost+' stock for '+trail.guards+' guards, then rest 75s. ':'')+
    (claim?'Claim in '+(claim.arrival-s.tick)+'s. Hold with 5 guards.':'No claim visible here yet.')
}
