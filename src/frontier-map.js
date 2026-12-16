// Landing and both maps poll while open. Keep the live board, its ancestors and
// unchanged sites attached across polls, including between down and up.
// Replace changed controls instead of handing a press to a new action.
export function renderRegion(content,html){
  // The clock in the colony record changes independently of its gates.
  const board=content.querySelector('.f-map,.f-world,.f-flight,.f-book')
  if(!board){
    content.innerHTML=html
    return
  }
  // Keep a Claim or Rebuild card through unrelated timers in the same column.
  // Any change within the card (including a new forecast) replaces it.
  const orders=content.querySelector('[data-front="claim"],[data-front^="resettle:"]')?.closest('section')?.parentElement
  // The Follow action encodes both the gate and its occupation. A
  // changing countdown beside it must not interrupt a press, but losing
  // and recapturing that gate invalidates the original button.
  const trail=content.querySelector('[data-public-trail]')
  const index=content.querySelector('.f-index')
  // The water clocks update beside the map pins every second. A changed
  // landing offer (vacancy, cost, site) still replaces the whole card.
  const sites=content.querySelector('.f-flight>div')
  const river=content.querySelector('.f-basin')
  const key=content.querySelector('.f-basin-key')
  const next=content.cloneNode(false)
  next.innerHTML=html
  function refresh(old,fresh){
    if(old.isEqualNode(fresh))return
    const stable=old.contains(board)||old===orders||old===trail||old===index||old===sites||
      old===river||old===key||key&&old.parentNode===key
    if(stable&&old.childNodes.length===fresh.childNodes.length&&
        old.cloneNode(false).isEqualNode(fresh.cloneNode(false))){
      // Moving children out of the detached copy shrinks its live list.
      for(let i=old.childNodes.length-1;i>=0;i--)refresh(old.childNodes[i],fresh.childNodes[i])
    }else if(old===content)old.replaceChildren(...fresh.childNodes)
    else old.replaceWith(fresh)
  }
  refresh(content,next)
}
