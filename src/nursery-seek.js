import {mealScent} from './meal-scent.js'

// Only the manual starter without another order can volunteer to seek
// protein at the gate. The nursery has no advance knowledge of a patch.
const free=(s,a)=>mealScent.eligible(s,a)&&!a.load&&!a.auto&&!a.outbound&&!a.haul&&
  !a.errand&&!a.visiting&&!a.inspecting&&!a.grip&&!a.afterDrop&&!a.nextJob&&!s.searchNest
export const canSeek=(s,a)=>free(s,a)&&a.inside&&
  (a.task==='idle'||a.task==='tunnel'&&a.job==='exit')

let request
function cancel(){request=undefined}
function begin(s,a,scents,following,act,toast){
  if(!canSeek(s,a))return
  if(!following)return toast('Follow your worker before choosing a scent.')
  if(!scents)return toast('Turn Scents on with Q to follow a savory scent.')
  if(a.task!=='tunnel')act('exit')
  if(a.task!=='tunnel'||a.job!=='exit'||a.outbound)return
  request={s,a}
  toast('At the gate, follow a northwest savory scent for one trip if she finds it.')
}
// The yard reports only the badges that were actually drawn and accessible
// on this frame. Do not choose a hidden patch or reuse the pre-dig memory.
function observe(s,a,f){
  if(request?.s===s&&request.a===a&&!a.inside)request.food=f
}
function finish(s,a,scents,following,choose,toast){
  if(!request)return
  if(s!==request.s||a!==request.a||!following||!scents||!free(s,a))return cancel()
  if(a.inside&&a.task==='tunnel'&&a.job==='exit')return
  const f=request.food
  cancel()
  if(a.inside||a.task!=='idle')return
  if(!f)return toast('No northwest scent in view. Pick a trail for protein.')
  choose(f.id,false)
}
export const nurserySeek={begin,cancel,observe,finish}
