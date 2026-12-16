// Local coaching only. No ID, route, timing or stock enters a public order.
export function yardHabit(s){
  if(s.gateWatch?.size)return 'watch'
  if(s.lastHaul?.loads>=2||s.ants?.some(a=>!a.rival&&a.haul?.loads>=2))return 'repeat'
}

// Always read the live control. A hint never changes a player's order.
export function teachOrder(select){
  const plan=select?.hidden?null:select?.value
  return plan==='crop'||plan==='recall'?{action:'teach',plan}:{action:'teach'}
}

export const guardCue='Guard recalls her for a hostile raid, claim or siege here before pickup. She walks back and can arrive late.'

export function lesson(n,habit,plan,guard){
  const who=n.name+' worker · '
  if(plan==='recall')return who+'Wait at the crop with one fewer guard home. '+guardCue+' A feint can cost the crop.'
  if(plan==='crop')return who+'Wait at the crop for first pick. One fewer guard home, even if a claim is coming.'
  const cue=habit==='watch'?'You set a gate watch at home. Try Crop + recall.':
    habit==='repeat'?'You repeated loads at home. Try Wait at crop for first pick.':'Waiting at the crop leaves one fewer guard home.'
  return who+'Wait at home until ripe. '+cue+(guard?'':' Switch to Guard for recall.')
}

// The server commits only the current leg. A bend or a newly flooded
// segment may still change the return, even when the path is familiar.
export function returnClock(worker,gate,tick){
  const leg=worker?.leg
  if(!worker?.returning||!leg||leg.end<=tick)return ''
  if(leg.blocked)return 'Trail breaks in '+(leg.end-tick)+'s. '
  const final=!worker.queue?.length&&leg.to.x===gate.x&&leg.to.y===gate.y
  return (final?'Gate in ':'Next turn in ')+(leg.end-tick)+'s. '
}
