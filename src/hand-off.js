// Visiting a different nest must not change a hand-picked trip into a
// general search. Leave the walker in control until the job ends.
export function handOff(a){
  if(!a||a.grip)return
  if(!a.auto&&(a.scentId!=null||a.nextJob||a.load||a.task==='forage'||a.task==='waiting'||a.outbound?.job==='forage')){
    a.resumeWork=true
  }else a.auto=true
}

export function finishHandOff(a){
  if(a.resumeWork&&(a.auto||a.task==='idle'||a.task==='flee')){
    delete a.resumeWork
    a.auto=true
  }
}
