// Pilot on one existing public crossing. Only occupations that opt in have
// persisted bins. All quantities, dates and permissions come from the world.
const mill=4, capacity=6
const local=id=>id===mill?'honeydew':'prey'
// A version-one world can have extra seed banks before California expands.
const bluff=w=>w.nodes[mill-1].links.find(id=>w.nodes[id-1].region===1)
const other=(w,id)=>id===mill?bluff(w):mill
const rich=(id,tick)=>(Math.floor(tick/300)%2===0)===(id===mill)
const empty=()=>({mode:'rest',honeydew:0,prey:0,report:''})
const active=n=>n.orchard && n.orchard.mode!=='rest'
export const isOrchard=(w,n)=>n.id===mill || (n.region===1 && n.id===bluff(w))
export function orchardView(w,n) {
  const {tick}=w
  return {...(n.orchard??empty()),crop:local(n.id),peer:other(w,n.id),
    rich:rich(n.id,tick),changeIn:300-tick%300,harvestIn:60-tick%60}
}

function allowed(w,a,b,seconds) {
  return a.owner===b.owner || w.deals.some(d=>d.accepted && d.expires>w.tick+seconds &&
    ((d.from===a.owner && d.to===b.owner)||(d.from===b.owner && d.to===a.owner)))
}

function room(w,a,b) {
  const pending=w.routes.filter(r=>r.type==='orchard' && !r.broken && r.to===b.id).length
  return b.orchard[local(a.id)]+pending<capacity
}

function send(w,a,b,fast) {
  const crop=local(a.id)
  a.guard-=fast?3:1
  a.orchard[crop]--
  a.orchard.report='Sent '+crop+' to '+b.name+' for '+(fast?'3 guards.':'1 guard.')
  w.routes.push({type:'orchard',owner:a.owner,partner:b.owner,from:a.id,to:b.id,
    arrival:w.tick+(fast?20:83),fast,crop})
}

export function orchardOrder(w,n,mode,check) {
  check(isOrchard(w,n),'Choose Mill pond or Bluff.')
  const peer=w.nodes[other(w,n.id)-1]
  if(mode==='sprint') {
    check(active(n) && active(peer),'Both orchards must be working.')
    check(allowed(w,n,peer,20),'Hold both ends or keep a pact for more than 20 seconds.')
    check(n.guard>=4,'The sprint needs three guards and one to stay behind.')
    check(n.orchard[local(n.id)]>0,'Wait for the local harvest.')
    check(!w.routes.some(r=>r.type==='orchard' && r.fast && r.from===n.id && !r.broken),'A sprint is underway.')
    check(room(w,n,peer),'The receiving bin is full or reserved.')
    send(w,n,peer,true)
    return
  }
  check(['rest','tend','exchange'].includes(mode),'Choose how to use the orchard.')
  n.orchard??=empty()
  n.orchard.mode=mode
  n.orchard.report=mode==='rest'?'Tenders recalled. Saved meals still defend the nest.':'Waiting for the next harvest.'
}

// The physical food stays on the site, the previous owner's orders do not.
export function loseOrchard(w,n) {
  if(!n.orchard) return
  n.orchard.mode='rest'
  n.orchard.report='The trail changed hands. Stored food remains.'
  for(const r of w.routes) if(r.type==='orchard' && (r.from===n.id || r.to===n.id)) r.broken=true
}

export function deliverCrop(w,r,log) {
  const a=w.nodes[r.from-1], b=w.nodes[r.to-1]
  const success=!r.broken && a.owner===r.owner && b.owner===r.partner && allowed(w,a,b,0)
  const text=success?'Received '+r.crop+' from '+a.name+'.':'The crossing broke. Lost one '+r.crop+'.'
  if(success) {
    b.orchard[r.crop]++
    b.orchard.report=text
  }
  log(w,b.name+' · '+text,[r.owner,r.partner],b.region)
}

function harvest(w,n) {
  if(!active(n)) return
  const bin=n.orchard, crop=local(n.id)
  if(bin.mode==='exchange'&&n.siegeUntil>w.tick){
    bin.report='Exchange paused during the siege. Guards stayed home.'
    return
  }
  const amount=Math.min(capacity-bin[crop],rich(n.id,w.tick)?3:1)
  if(!amount) bin.report='Local bin full. Guards stayed home.'
  else if(n.guard<=1) bin.report='Too few guards to tend.'
  else {
    n.guard--
    bin[crop]+=amount
    bin.report='Gathered '+amount+' '+crop+' for 1 guard.'
  }
}

// A newly besieged bank can call up its own reserves before a second
// claim arrives. Later attacks in the same siege wait for the next
// harvest. The food must already be here, even if a sprint is on its way.
export function feedOrchard(w,n,log) {
  const bin=n.orchard
  if(!bin || n.guard>7 || !bin.prey || !bin.honeydew)return
  bin.prey--
  bin.honeydew--
  n.guard+=3
  bin.report='One prey and one honeydew brought 3 guards during the siege.'
  log(w,n.name+' · '+bin.report,[n.owner],n.region)
}

export function orchardCycle(w,log) {
  const a=w.nodes[mill-1], b=w.nodes[bluff(w)-1]
  if(!a.orchard && !b.orchard) return
  // Feed the defenders before committing any remaining guards to a trip.
  for(const n of [a,b])if(n.siegeUntil>w.tick)feedOrchard(w,n,log)
  if(w.tick%60) return
  harvest(w,a)
  harvest(w,b)
  if(a.orchard?.mode!=='exchange' || b.orchard?.mode!=='exchange') return
  let reason
  if(a.siegeUntil>w.tick || b.siegeUntil>w.tick) reason='Exchange paused. Defend both banks until the siege ends.'
  else if(!allowed(w,a,b,83)) reason='Hold both ends or renew a pact for the 83-second crossing.'
  else if(a.guard<=1 || b.guard<=1) reason='A nest needs a spare guard to ship.'
  else if(!a.orchard.honeydew || !b.orchard.prey) reason='Waiting for both harvests.'
  else if(!room(w,a,b) || !room(w,b,a)) reason='Waiting for room in both bins.'
  if(reason) {
    a.orchard.report=b.orchard.report=reason
    return
  }
  send(w,a,b,false)
  send(w,b,a,false)
}

// Odd-numbered rivals pursue a productive orchard, even when it is guarded.
// The others prefer to wait for tenders to leave a vulnerable garrison.
export function orchardInterest(p,n) {
  if(!active(n)) return 0
  const crop=n.orchard[local(n.id)]
  return p.id%2 ? Math.min(9,crop*3) : n.guard<8 ? 7 : 0
}
