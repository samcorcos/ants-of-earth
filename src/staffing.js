// Match the existing habitat staffing rules without reassigning a worker.
const candidate=a=>a.auto&&!a.haul&&(!a.role||a.role==='general'||a.role==='carrier')
export const freeTender=a=>candidate(a)&&!a.inside&&!a.load&&['idle','scout','forage'].includes(a.task)
const number=a=>'#'+String(a.number??a.id+1).padStart(2,'0')
const local=s=>s.ants.filter(a=>!a.rival)

export function roseDuty(s){
  const ants=local(s),a=ants.find(a=>a.id===s.ecology.staff)
  if(ants.length<2)return {waiting:true,text:'Tender queued · needs 2 workers. '+(s.rooms?
    'Raise a sister or use Workers → Invite sisters.':'Wait for brood or dig first via Workers → Invite sisters.')}
  if(a?.errand&&a.auto&&!a.inside&&a.reason===a.errand){
    if(a.task==='guard')return {text:'Tender '+number(a)+' at the stem.'}
    if(a.task==='move')return {text:'Tender '+number(a)+' heading to the stem.'}
  }
  const text=ants.some(freeTender)?'A free worker can leave when play resumes.':
    ants.some(candidate)?'Waiting for a General or Carrier to go outside with empty jaws.':
    'Set a free General or Carrier to Auto in Workers.'
  return {waiting:true,text:'Tender queued · '+text}
}

export function chamberStatus(s){
  const ants=local(s)
  const a=ants.find(a=>a.task==='dig'||(['home','tunnel'].includes(a.task)&&a.job==='dig'))
  if(a)return 'Chamber · '+number(a)+(a.task==='dig'?' digging '+Math.floor(a.progress*100)+'%.':' going to dig.')
  if(ants.some(a=>a.afterDrop?.type==='dig'))return 'Chamber · digging after delivery.'
  const reason=ants.length<2?'needs 2 workers. For an early start, dig manually.':
    s.sugar<5?'store 5 sugar first.':
    ants.length+s.brood.length<s.capacity-1?'starts with one nursery space left or less.':
    !ants.some(a=>a.role==='general'&&a.auto&&!a.haul&&!a.errand)?
      'free a General on Auto.':'next available General will dig.'
  return 'Chamber queued · '+reason
}
