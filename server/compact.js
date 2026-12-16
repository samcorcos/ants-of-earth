// Two paid convoys at most per signed offer. Cargo and the return journey
// use the ordinary route clock. Only the two parties see the offer itself.
import {journey} from './corridor.js'

const fieldSite=n=>n.id===5||n.id===6
const pair=(d,a,b)=>d.accepted && ((d.from===a&&d.to===b)||(d.from===b&&d.to===a))
const current=(w,id)=>w.deals.find(d=>d.compact?.id===id)
const active=(w,p)=>w.deals.find(d=>d.compact?.picker===p.id && d.compact.chosen)
const route=(w,c)=>[w.nodes[c.field-1],w.nodes[c.port-1]]
function report(w,c,text,{log,remember},stored) {
  const [a,b]=route(w,c)
  const entry=a.name+' → '+b.name+' · '+text
  log(w,entry,[c.picker,c.sponsor],a.region)
  for(const id of [c.picker,c.sponsor]) {
    const detail=id===c.picker && stored!=null?' You stored '+stored+' of 5.':''
    remember(w,w.players[id-1],'compact',entry+detail,b)
  }
}
function sever(w,d,api) {
  api.endPact(w,d)
  w.deals=w.deals.filter(a=>a!==d)
}

export function closeCompact(w,d) {
  const c=d.compact
  if(!c)return
  const p=w.players[c.sponsor-1]
  if(p.figBond===c.id) delete p.figBond
  if(p.keepFig===c.id) delete p.keepFig
  delete d.compact
}

export function compactLost(w,n,api) {
  for(const d of w.deals) {
    const c=d.compact
    if(!c || (c.port!==n.id && c.field!==n.id)) continue
    report(w,c,'A stop changed hands. The fig agreement ended.',api)
    closeCompact(w,d)
  }
}

export function compactOrder(w,p,cmd,check,api) {
  if(cmd.action==='offer'||cmd.action==='bond') {
    const b=Number.isInteger(cmd.from)&&w.nodes[cmd.from-1]
    const a=Number.isInteger(cmd.to)&&w.nodes[cmd.to-1]
    check(b?.owner===p.id && a && fieldSite(a) && b.links.includes(a.id) && a.owner===cmd.picker,
      'Choose an allied fig nest on a connecting trail.')
    const d=w.deals.find(d=>pair(d,p.id,a.owner))
    check(d && d.expires>w.tick+2*journey(a,b),'Both journeys must fit inside an active pact.')
    check(!d.compact && !w.deals.some(t=>t.compact?.sponsor===p.id),'An offer is already open.')
    check(b.guard>=10 && p.stock>=5,'Need ten guards and five stock to offer help.')
    w.compactId=(w.compactId??0)+1
    d.compact={id:w.compactId,sponsor:p.id,picker:a.owner,field:a.id,port:b.id,left:2}
    if(cmd.action==='bond') {
      p.stock-=5
      p.figBond=d.compact.id
      report(w,d.compact,p.name+' staked 5 stock on the first fig. The second has no bond.',api)
    } else report(w,d.compact,p.name+' offered up to two relief journeys for fresh figs.',api)
    return
  }
  const d=Number.isSafeInteger(cmd.id)&&current(w,cmd.id)
  check(d?.compact && [d.from,d.to].includes(p.id),'This offer is no longer active.')
  const c=d.compact
  if(cmd.action==='cancel') {
    check(!c.chosen,'A signed agreement lasts until the pact ends.')
    report(w,c,p.name+' withdrew the offer.',api)
    return closeCompact(w,d)
  }
  if(cmd.action==='keep') {
    check(p.id===c.sponsor && c.arrival>w.tick && p.keepFig!==c.id,'Only the sponsor can keep an inbound fig.')
    p.keepFig=c.id
    return
  }
  check(cmd.action==='send' && p.id===c.picker,'Only the worker’s colony can dispatch fruit.')
  const old=active(w,p)
  const departing=old && old!==d
  check(!departing || cmd.replace===old.compact.id,'Confirm the previous pact will end.')
  check(!(old?.compact.busy>w.tick) && c.left>0,'Wait for the return journey or choose another offer.')
  const [a,b]=route(w,c)
  const worker=w.field?.workers[a.id-5]
  const time=journey(a,b)
  check(a.owner===p.id && b.owner===c.sponsor,'A stop changed hands.')
  check(d.expires>w.tick+2*time,'The pact ends before relief can arrive.')
  check(worker?.owner===p.id && worker.figUntil>w.tick+time,'Pack a fresh fig with your worker first.')
  check(a.guard>1 && p.stock>=1,'Spend a guard and one stock, leaving a guard behind.')
  if(departing) {
    const prior=old.compact
    api.witness(w,p,w.nodes[prior.port-1],'switch',{partner:prior.sponsor})
    report(w,prior,p.name+' changed sponsors and ended the pact.',api)
    sever(w,old,api)
  }
  delete worker.figUntil
  worker.report='The fig is on its way to a sponsor.'
  a.guard--
  p.stock--
  c.left--
  c.chosen=true
  c.arrival=w.tick+time
  c.busy=w.tick+2*time
  w.routes.push({type:'fig',owner:p.id,from:a.id,to:b.id,arrival:c.arrival,compact:c.id})
  report(w,c,p.name+' sent a fig. Relief depends on the sponsor.',api)
}

export function receiveFig(w,r,api) {
  const d=current(w,r.compact)
  if(!d)return
  const c=d.compact
  const [a,b]=route(w,c),s=w.players[c.sponsor-1]
  if(!c.chosen || c.arrival!==w.tick || a.owner!==c.picker || b.owner!==c.sponsor)return
  delete c.arrival
  // The first fig has actually reached its original destination. An
  // earlier loss, withdrawal or expiry destroys the stake with the offer.
  const bonded=s.figBond===c.id
  const kept=s.keepFig===c.id
  let settlement='',stored
  if(bonded) {
    delete s.figBond
    if(kept || b.guard<10) {
      const picker=w.players[c.picker-1], before=picker.stock
      api.credit(picker,5)
      stored=picker.stock-before
      settlement=' Picker received up to 5 stock from the bond.'
    } else {
      // Release exactly the occupied room for the ordinary paid launch below.
      s.stock+=5
      settlement=' The bond paid for this trip.'
    }
  }
  if(kept) {
    api.credit(s,4)
    api.witness(w,s,a,'hoard',{partner:c.picker})
    report(w,c,s.name+' kept the fig and broke the pact. No guards sent.'+settlement,api,stored)
    return sever(w,d,api)
  }
  if(b.guard<10 || s.stock<5) {
    report(w,c,'No escort could leave. The fig spoiled. No diversion confirmed.'+settlement,api,stored)
    return closeCompact(w,d)
  }
  api.apply(w,s,{type:'supply',from:b.id,to:a.id})
  api.credit(s,4)
  report(w,c,s.name+' received the fig and sent five guards.'+settlement,api,stored)
}
