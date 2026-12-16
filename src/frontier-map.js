// Only the region screen has a live board. Keep its DOM ancestors and
// unchanged sites attached across polls, including between down and up.
// Replace changed controls instead of handing a press to a new action.
export function renderRegion(content,html){
  const board=content.querySelector('.f-map')
  if(!board){
    content.innerHTML=html
    return
  }
  // Keep a Claim card through unrelated timers in the same column.
  // Any change within the card (including a new forecast) replaces it.
  const orders=content.querySelector('[data-front="claim"]')?.closest('section')?.parentElement
  const next=content.cloneNode(false)
  next.innerHTML=html
  function refresh(old,fresh){
    if(old.isEqualNode(fresh))return
    if((old.contains(board)||old===orders)&&old.childNodes.length===fresh.childNodes.length&&
        old.cloneNode(false).isEqualNode(fresh.cloneNode(false))){
      // Moving children out of the detached copy shrinks its live list.
      for(let i=old.childNodes.length-1;i>=0;i--)refresh(old.childNodes[i],fresh.childNodes[i])
    }else if(old===content)old.replaceChildren(...fresh.childNodes)
    else old.replaceWith(fresh)
  }
  refresh(content,next)
}
