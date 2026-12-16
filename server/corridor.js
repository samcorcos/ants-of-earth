// A corridor relays the same five guards along two ordinary trails. One
// colony can sign only one at a time. The pledge occupies real pantry room.
export const capacity=p=>80-(p.pledge??0)-(p.figBond?5:0)
export function journey(a,b) {
  const crossing=a.region!==b.region
  const overhead=!crossing?0:Math.max(a.region,b.region)>=4?180:60
  return overhead+4+Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4)
}
const roles=c=>[c.donor,c.relay,c.recipient]
export const membership=(w,id)=>w.corridors?.find(c=>roles(c).includes(id))
const treaty=(w,a,b)=>w.deals.find(d=>d.accepted &&
  ((d.from===a&&d.to===b)||(d.to===a&&d.from===b)))
const openUntil=(w,c)=>Math.min(treaty(w,c.donor,c.relay)?.expires??0,
  treaty(w,c.relay,c.recipient)?.expires??0)
const route=(w,c)=>[c.from,c.via,c.to].map(id=>w.nodes[id-1])
const intact=(w,c)=>route(w,c).every((n,i)=>n.owner===roles(c)[i])

function report(w,c,log,text) {
  const [a,b,d]=route(w,c)
  log(w,a.name+' → '+b.name+' → '+d.name+' · '+text,roles(c),b.region)
}
function finish(w,c,log,text) {
  const dest=w.players[c.recipient-1]
  if(dest.pledge) {
    dest.stock+=dest.pledge
    text+=' Returned '+dest.pledge+' stock.'
  }
  if(c.deadline) w.players[c.relay-1].corridorReady=w.tick+30
  delete dest.pledge
  w.corridors=w.corridors.filter(r=>r!==c)
  report(w,c,log,text)
}

// Taking a site ahead of the column breaks continuity. Losing a site the
// column has already left does not rewind the expedition.
export function closeCorridors(w,log,lost) {
  if(!w.corridors?.length)return
  for(const c of w.corridors) {
    if(!lost) {
      if(c.deadline && c.deadline<=w.tick) finish(w,c,log,'Corridor offer expired.')
      continue
    }
    if(lost.id!==c.to && !(lost.id===c.via&&c.phase!=='final') &&
       !(lost.id===c.from&&c.deadline)) continue
    w.routes=w.routes.filter(r=>r.chain!==c.id)
    finish(w,c,log,c.deadline?'Corridor site lost. Offer cancelled.':'Site lost ahead. Five guards stranded.')
  }
}

export function corridorOrder(w,p,cmd,check,log) {
  const c=membership(w,p.id)
  if(cmd.action==='offer') {
    check(!(p.corridorReady>w.tick),'Wait before proposing another corridor.')
    const {from,via,to}=cmd
    check([from,via,to].every(id=>Number.isInteger(id)&&w.nodes[id-1]),'Select three connected sites.')
    const [a,b,d]=route(w,cmd)
    check(b.owner===p.id&&b.links.includes(from)&&b.links.includes(to),'Relay must own the middle nest between two neighbors.')
    check((cmd.donor===undefined||cmd.donor===a.owner) && (cmd.recipient===undefined||cmd.recipient===d.owner),'One of the sites changed hands.')
    const proposal={from,via,to,donor:a.owner,relay:p.id,recipient:d.owner,phase:'pledge'}
    check(a.owner&&d.owner&&new Set(roles(proposal)).size===3,'Choose three independent colonies.')
    const travel=journey(a,b)+journey(b,d)
    const deadline=Math.min(w.tick+90,openUntil(w,proposal)-travel)
    check(deadline>w.tick,'Both pacts must last beyond both legs of the crossing.')
    check(roles(proposal).every(id=>!membership(w,id)),'A colony already has a corridor proposal or trip.')
    w.corridors??=[]
    w.nextCorridor=(w.nextCorridor??0)+1
    const offer={...proposal,deadline,id:w.nextCorridor,travel}
    w.corridors.push(offer)
    report(w,offer,log,'Relief proposed. Waiting for a five-stock pledge.')
    return
  }
  check(c && c.id===cmd.id,'This corridor is no longer active.')
  const [a,b]=route(w,c)
  if(cmd.action==='divert') {
    check(p.id===c.relay&&c.phase==='first'&&!c.divert&&b.owner===p.id,'Only the relay can divert before the first arrival.')
    c.divert=true
    report(w,c,log,p.name+' ordered a diversion. The recipient pact will break on arrival.')
    return
  }
  check(c.deadline>w.tick&&intact(w,c),'The expedition has left or the offer expired.')
  if(cmd.action==='decline') return finish(w,c,log,p.name+' cancelled the corridor.')
  check(openUntil(w,c)>w.tick+c.travel,'The pacts expire too soon.')
  if(cmd.action==='pledge') {
    check(c.phase==='pledge'&&c.recipient===p.id,'Only the intended recipient can pledge.')
    check(p.stock>=5,'Reserve five stock before signing.')
    p.stock-=5
    p.pledge=5
    c.phase='dispatch'
    report(w,c,log,'Five stock set aside. Waiting for the donor.')
    return
  }
  check(cmd.action==='send'&&c.phase==='dispatch'&&c.donor===p.id,'Only the donor can send a pledged column.')
  check(a.guard>5&&p.stock>=5,'Spend five guards and five stock. Leave a guard at home.')
  p.stock-=5
  a.guard-=5
  delete c.deadline
  c.phase='first'
  c.arrival=w.tick+journey(a,b)
  c.eta=w.tick+c.travel
  w.routes.push({type:'relay',from:a.id,to:b.id,owner:p.id,arrival:c.arrival,chain:c.id})
  report(w,c,log,'Five guards are heading to the relay.')
}

function pay(p,amount) {
  const fit=Math.min(amount,capacity(p)-p.stock)
  p.stock+=fit
  return fit
}

export function arriveCorridor(w,r,{log,witness,fieldLimit,endPact}) {
  const c=w.corridors?.find(c=>c.id===r.chain)
  if(!c)return
  const [,b,d]=route(w,c)
  const donor=w.players[c.donor-1],relay=w.players[c.relay-1],recipient=w.players[c.recipient-1]
  const first=c.phase==='first'
  if(openUntil(w,c)<=w.tick || (first&&b.owner!==c.relay) || d.owner!==c.recipient)
    return finish(w,c,log,'The corridor closed. Five guards stranded.')
  if(first&&!c.divert) {
    c.phase='final'
    c.arrival=c.eta
    w.routes.push({type:'relay',from:b.id,to:d.id,owner:c.relay,arrival:c.eta,chain:c.id})
    return report(w,c,log,'The relay sent all five guards onward.')
  }
  const target=first?b:d
  const added=Math.min(5,fieldLimit(w,target)-target.guard)
  target.guard+=added
  if(target.guard===12) target.mustered=true
  const result=added+' of 5 joined at '+target.name+'.'+(added<5?' The rest dispersed.':'')
  if(first) {
    const pact=treaty(w,c.relay,c.recipient)
    witness(w,relay,d,'diversion',{partner:c.recipient})
    endPact(w,pact)
    w.deals=w.deals.filter(v=>v!==pact)
    return finish(w,c,log,relay.name+' diverted relief and broke the recipient pact. '+result)
  }
  if(added) {
    witness(w,donor,d,'aid')
    witness(w,relay,d,'aid')
  }
  const left=pay(donor,Math.min(added,3))
  const right=pay(relay,Math.max(0,added-3))
  recipient.pledge-=left+right
  finish(w,c,log,result+' Donor received '+left+' stock and relay received '+right+'.')
}
