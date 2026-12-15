// The shared clock is measured in whole server seconds, independent of either
// player's solo world. All AI decisions use the same commands as human players.
export class RuleError extends Error {}
function requireRule(ok, message) {
  if (!ok) throw new RuleError(message)
}
function yard() {
  return { sugar:5, brood:0, guards:0, red:2, turn:0 }
}

export function register(world,aiName) {
  const id = world.players.length + 1
  const player = {
    id, name:aiName || 'Grove '+(1+world.players.filter(p=>!p.ai).length),
    ai:!!aiName, qualified:!!aiName, home:yard(), stock:aiName?20:0, policy:'guard', report:''
  }
  world.players.push(player)
  return player
}

export function createRegion(seed=42) {
  const world = {version:1, tick:0, nodes:[], players:[], routes:[], deals:[], log:[]}
  const names = ['Oak knoll','West hedge','Rose gate','Mill pond',
    'Dry creek','Fallen peach','Honeydew stand','East bank',
    'Willow bend','Root bridge','Fern hollow','Old stump']
  const yields = [2,2,2,2,1,4,4,1,2,2,2,2]
  for (let i=0; i<12; i++) {
    const id = i+1
    const links = [i%4 && id-1, i%4<3 && id+1, i>=4 && id-4, i<8 && id+4].filter(Boolean)
    world.nodes.push({id,name:names[i],x:12+25*(i%4),y:18+32*Math.floor(i/4),
      owner:0,guard:0,yield:yields[i],links})
  }
  for (const to of [1,12]) apply(world,register(world,to===1?'Cinder':'Sable'),{type:'found',to})
  return migrate(world,seed)
}

// Coordinates are coarse public anchors. Sites and trails are invented.
// A seed fixes the distribution of pasture and minor trails on first creation.
const locations=[
  ['Fair Oaks',38.64,-121.27,'Oak woodland'],
  ['Folsom Lake',38.72,-121.13,'Dry shore'],
  ['American River',38.59,-121.39,'Riparian canopy'],
  ['Sacramento Delta',38.24,-121.56,'Tidal marsh']
]

function connect(a,b) {
  a.links.push(b.id)
  b.links.push(a.id)
}
function patch(w,region) {
  const start=w.nodes.length
  let state=(w.seed+1009*start)>>>0
  const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)
  const habitat=[
    ['Bluff','Shale','Cove','Spillway','Shore','Boulder','Granite','Beach','Saddle','Dam','Ridge','Driftwood'],
    ['Alder','Moss','Laurel','Ford','Buckeye','Cottonwood','Brook','Heron','Vine','Sycamore','Gravel','Pool'],
    ['Reeds','Tule','Channel','Meadow','Sedge','Levee','Rushes','Island','Slough','Sandbar','Thicket','Dike']
  ][region-1]
  for (let i=0;i<12;i++) {
    const n={id:start+i+1,region,name:habitat[i],x:12+25*(i%4),y:18+32*Math.floor(i/4),
      owner:0,guard:0,yield:1+Math.floor(rng()*4),links:[]}
    if(i%4) connect(n,w.nodes[n.id-2])
    if(i>=4) connect(n,w.nodes[n.id-5])
    if(i>=4&&i%4&&rng()<.2) connect(n,w.nodes[n.id-6])
    w.nodes.push(n)
  }
  return w.nodes.slice(start)
}

// Keep old session, site and dispatch IDs intact, including any seed banks.
export function migrate(w,seed=42) {
  if(w.version===2) return w
  if(w.version!==1) throw new Error('Unsupported frontier save version.')
  w.seed=seed>>>0
  w.regions=locations.map(([name,lat,lon,climate],id)=>({id,name,lat,lon,climate}))
  for (const p of w.players) p.ai=p.id<=2
  for (const n of w.nodes) n.region=0
  const oak=w.nodes.slice(0,12)
  const lake=patch(w,1), river=patch(w,2), delta=patch(w,3)
  connect(oak[3],lake[0]); connect(oak[7],lake[4])
  connect(oak[8],river[3]); connect(oak[9],river[2])
  connect(river[8],delta[3]); connect(river[9],delta[2])
  for(const [name,site] of [['Juniper',lake[3]],['Shale',lake[11]],['Flint',river[0]],
      ['Silver',river[11]],['Silt',delta[0]],['Mallow',delta[11]]]) {
    apply(w,register(w,name),{type:'found',to:site.id})
  }
  w.version=2
  return w
}

function log(w,text) {
  w.log.unshift(text)
  if (w.log.length>24) w.log.pop()
}

function train(p,action) {
  requireRule(!p.qualified,'The sanctuary is already secure.')
  const h=p.home
  if (action==='forage') h.sugar+=3
  else if(action==='nurse') {
    requireRule(h.sugar>=2,'Collect two sugar first.')
    h.sugar-=2
    h.brood++
  } else if(action==='defend') {
    requireRule(h.sugar>=1,'A guard needs one sugar.')
    h.sugar--
    h.guards++
  } else throw new RuleError('Choose a yard action.')
  h.turn++
  p.report = ''
  if (h.turn%3===0) {
    if (h.guards<h.red) {
      const theft=Math.min(2,h.sugar)
      h.sugar-=theft
      p.report='Red slipped through and carried off '+theft+' sugar.'
    } else p.report='Your guards turned Red away.'
  }
  if (h.turn===6) {
    if (h.guards>=h.red && h.brood>=3) {
      p.qualified=true
      p.stock=20
      p.report='The nursery is safe. Choose your frontier landing.'
    } else {
      p.report+=' The nest needed three brood and two guards. Try again.'
      p.home=yard()
    }
  }
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const wild=w=>w.nodes.filter(n=>!n.owner)
const allied=(w,a,b)=>w.deals.some(d=>d.accepted && pair(d,a,b))
const pair=(d,a,b)=>(d.from===a&&d.to===b)||(d.to===a&&d.from===b)
const credit=(p,amount)=>{p.stock=Math.min(80,p.stock+amount)}

// Keep one accessible landing even if all existing sites are contested.
function nursery(w) {
  // Avoid minting land forever when the same colony keeps recovering.
  // If expansion already gave each active lineage room for two sites, a
  // founding flight displaces a distant outpost of the largest landholder.
  const active=w.players.filter(p=>p.qualified)
  if(w.nodes.length>=Math.max(48,2*active.length+6)) {
    const count=new Map()
    for(const n of w.nodes) count.set(n.owner,(count.get(n.owner)||0)+1)
    const crowded=[...count].sort((a,b)=>b[1]-a[1])[0][0]
    const spare=w.nodes.filter(n=>n.owner===crowded).sort((a,b)=>a.yield-b.yield || a.guard-b.guard)[0]
    log(w,w.players[crowded-1].name+' withdrew from '+spare.name+' as a new colony settled.')
    spare.owner=0
    spare.guard=0
    spare.siegeUntil=0
    return
  }
  const id = w.nodes.length+1
  const region=(w.seed+id)%4
  const local=w.nodes.filter(n=>n.region===region)
  const n = {id, region,name:'Seed bank '+(id-12), x:0,y:0,owner:0,guard:0,yield:1,links:[]}
  let best=0
  for (let y=8;y<100;y+=8) for (let x=8;x<100;x+=8) {
    const clearance=Math.min(...local.map(p=>distance(p,{x,y})))
    if (clearance>best) {best=clearance;n.x=x;n.y=y}
  }
  for (const other of local.sort((a,b)=>distance(n,a)-distance(n,b)).slice(0,2)) {
    n.links.push(other.id)
    other.links.push(id)
  }
  w.nodes.push(n)
}

export function apply(w,p,c) {
  if (c.type==='yard') return train(p,c.action)
  requireRule(p.qualified,'Secure the sanctuary first.')
  if (c.type==='policy') {
    requireRule(['harvest','guard'].includes(c.policy),'Choose guard or harvest.')
    p.policy=c.policy
    return
  }
  if (c.type==='offer' || c.type==='accept') {
    const other=w.players.find(q=>q.id===c.to)
    requireRule(other?.qualified && other!==p && !other.ai,'Choose a qualified neighboring player.')
    const d=w.deals.find(d=>pair(d,p.id,c.to))
    if (c.type==='offer') {
      requireRule(!d,'These colonies already have a pact or proposal.')
      w.deals.push({from:p.id,to:c.to,expires:w.tick+90,accepted:false})
    } else {
      requireRule(d && !d.accepted && d.to===p.id,'No offer from this colony.')
      d.accepted=true
      d.expires=w.tick+300
      log(w,other.name+' and '+p.name+' opened their supply lines for five minutes.')
    }
    return
  }

  const target=w.nodes.find(n=>n.id===c.to)
  requireRule(target,'Choose a destination.')
  if (c.type==='found') {
    requireRule(!w.nodes.some(n=>n.owner===p.id),'Expand from your existing nest.')
    requireRule(!target.owner,'That landing is occupied.')
    requireRule(p.stock>=8,'Founding costs eight stores. Your sanctuary sends one every 15 seconds.')
    p.stock-=8
    target.owner=p.id
    target.guard=5
    target.siegeUntil=0
    if (!wild(w).length) nursery(w)
    log(w,p.name+' founded at '+target.name+'.')
    return
  }

  requireRule(['supply','claim','raid','trade'].includes(c.type),'Unknown order.')
  const origin=w.nodes.find(n=>n.id===c.from)
  requireRule(origin?.owner===p.id,'Choose one of your occupied sites.')
  requireRule(origin.links.includes(c.to),'Send workers along a connecting trail.')
  const friendly=target.owner===p.id || allied(w,p.id,target.owner)
  const crossing=origin.region!==target.region
  if(c.type==='trade') requireRule(crossing && friendly,'Trade needs a partner or your own nest across the regional border.')
  else if (c.type==='supply') requireRule(friendly,'Supply your own nest or a treaty partner.')
  else {
    requireRule(!friendly,'This route leads to a friendly nest.')
    if (c.type==='raid') requireRule(target.owner,'There are no stores to raid here.')
    if (!target.owner) requireRule(wild(w).length>1,'The last landing is reserved for founders.')
  }
  const cost=c.type==='raid'||c.type==='trade'?3:5
  requireRule(origin.guard>cost,'Leave a guard behind. This trip needs '+cost+' more.')
  requireRule(p.stock>=cost,'This trip costs '+cost+' stores.')
  origin.guard-=cost
  p.stock-=cost
  const arrival=w.tick+(crossing?60:0)+4+Math.ceil(distance(origin,target)/4)
  w.routes.push({from:c.from,to:c.to,owner:p.id,type:c.type,arrival,partner:target.owner})
}

function arrive(w,r) {
  const p=w.players[r.owner-1], n=w.nodes[r.to-1]
  const friendly=n.owner===p.id||allied(w,p.id,n.owner)
  const dispatch=text=>log(w,p.name+' at '+n.name+' · '+text)
  // A treaty signed in transit takes precedence. Supply never reinforces an enemy.
  if (r.type==='trade') {
    if(!friendly || n.owner!==r.partner || w.nodes[r.from-1].owner!==p.id)
      return dispatch('The trade route closed before the exchange.')
    credit(p,4)
    credit(w.players[n.owner-1],4)
    return dispatch('The crossing paid out a harvest at each end.')
  }
  if (r.type==='supply' || friendly) {
    if (friendly && r.type!=='raid') {
      n.guard=Math.min(12,n.guard+5)
      dispatch('Reinforcements arrived.')
    } else dispatch('Allegiance changed. Expedition withdrew.')
    return
  }
  if (r.type==='raid') {
    if (!n.owner) return dispatch('The nest was empty.')
    if (n.guard>=4) {
      n.guard-=2
      n.siegeUntil=w.tick+75
      return dispatch('Defenders repelled the raid and lost two guards.')
    }
    const victim=w.players[n.owner-1]
    const amount=Math.min(5,victim.stock,80-p.stock)
    victim.stock-=amount
    credit(p,amount)
    return dispatch('Carried off '+amount+' stores from '+victim.name+'.')
  }
  if (!n.owner && wild(w).length===1) return dispatch('The last landing is reserved.')
  if (n.guard>=5) {
    n.guard-=5
    n.siegeUntil=w.tick+75
    return dispatch('The defenders held. '+n.guard+' guards remain.')
  }
  dispatch(n.owner ? 'Captured from '+w.players[n.owner-1].name+'.' : 'A new outpost took root.')
  n.owner=p.id
  n.guard=5-n.guard
  n.siegeUntil=0
}

function income(w) {
  for (const p of w.players) if (p.qualified) credit(p,1)
  for (const n of w.nodes) if(n.owner) {
    const p=w.players[n.owner-1]
    const guard=p.policy==='guard'
    credit(p,n.yield*(guard?1:2))
    if (!(n.siegeUntil>w.tick)) n.guard=Math.min(12,n.guard+(guard?2:1))
  }
  for (const d of w.deals) if (d.accepted) {
    credit(w.players[d.from-1],1)
    credit(w.players[d.to-1],1)
  }
}

function ai(w,p) {
  const owned=w.nodes.filter(n=>n.owner===p.id)
  if (!owned.length) {
    if (p.stock>=8) apply(w,p,{type:'found',to:wild(w)[0].id})
    return
  }
  if(p.stock<5) return
  const candidates=[]
  for(const from of owned) if(from.guard>5) for(const id of from.links) {
    const to=w.nodes[id-1]
    if (to.owner===p.id || (!to.owner && wild(w).length<=1)) continue
    if (w.routes.some(r=>r.to===id&&r.owner===p.id)) continue
    const score=to.yield*3-to.guard+(to.owner?2:0)
    candidates.push({from,to,score})
  }
  // Prefer a vulnerable flank over a repeated, ineffective raid.
  for (const candidate of candidates) {
    const defenders = candidate.to.guard
    const force = candidates.filter(c=>c.to===candidate.to)
      .reduce((sum,c)=>sum+5*Math.floor((c.from.guard-1)/5),0)
    if (defenders>=5 && Math.min(p.stock,force)>defenders) candidate.score+=12
  }
  const best=candidates.sort((a,b)=>b.score-a.score)[0]
  if (!best) return
  const {from,to}=best
  // A single wave cannot dislodge a full garrison. Concentrate several
  // nearby colonies when there is enough labor to break through. The march
  // leaves the origin exposed, giving the other side a chance to respond.
  const waves = candidates.filter(c=>c.to===to).flatMap(c=>
    Array(Math.floor((c.from.guard-1)/5)).fill(c.from))
  const needed = Math.floor(to.guard/5)+1
  if (needed<=waves.length && p.stock>=needed*5) {
    for (const origin of waves.slice(0,needed)) {
      apply(w,p,{type:'claim',from:origin.id,to:to.id})
    }
  } else if(to.owner) apply(w,p,{type:'raid',from:from.id,to:to.id})
}

// Visit only event boundaries. After downtime we replay the same transitions,
// including route arrivals in dispatch order, rather than grant a lump sum.
export function advance(w,seconds,aiCount) {
  const agents=aiCount ? w.players.slice(0,aiCount) : w.players.filter(p=>p.ai)
  const end=w.tick+seconds
  while (w.tick<end) {
    const cycle=15*(Math.floor(w.tick/15)+1)
    w.tick=Math.min(end,cycle,...w.routes.map(r=>r.arrival),...w.deals.map(d=>d.expires))
    w.deals=w.deals.filter(d=>d.expires>w.tick)
    for(const r of w.routes) if(r.arrival===w.tick) arrive(w,r)
    w.routes=w.routes.filter(r=>r.arrival>w.tick)
    if(w.tick===cycle) {
      income(w)
      // Each region has two AI founders. Benchmarks can also delegate
      // additional simulated colonies, split across the same two phases.
      if (w.tick%30===0) {
        for(let i=(w.tick/30)%2;i<agents.length;i+=2) ai(w,agents[i])
      }
    }
  }
}

export function snapshot(w,p) {
  const {tick,nodes,routes,log,regions}=w
  return {tick,nodes,routes,log,regions,me:p,
    players:w.players.filter(v=>v.qualified).map(({id,name,ai})=>ai?{id,name,ai}:{id,name}),
    deals:w.deals.filter(d=>d.from===p.id||d.to===p.id)}
}
