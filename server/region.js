import {privateHistory} from './trail-record.js'
import {claimSize,canRally,rallyStock,shift,nurseCost,richYield,nextHarvestAt} from './gate-rules.js'
import {planCarrier,arriveCarrier,repeat,extraUntil} from './carrier.js'
import {yardRun} from './yard-run.js'
import {endHarvest,harvestOrder,harvestView,arriveTeam,watchPartner,reliefWatch} from './harvest.js'
import {footing} from './habitat.js'
import {compactOrder,receiveFig,closeCompact,compactLost} from './compact.js'
import { capacity, journey, membership, corridorOrder, arriveCorridor, closeCorridors } from './corridor.js'
import { contest, fieldLayout, incumbent, tiedGuard, lostTrail, taught, groundClock, grounds, sow, patchKind, fieldOrder, loseField, nextField, advanceField, fieldHarvest, fieldLimit, fieldView, fieldWarning, shoreView, shipFruit } from './field.js'
import { feedOrchard, isOrchard, orchardView, orchardOrder, loseOrchard, deliverCrop, orchardCycle, orchardInterest } from './orchard.js'

// The shared clock is measured in whole server seconds, independent of either
// player's solo world. All AI decisions use the same commands as human players.
// A second takeover while the margin is still disturbed destroys the
// seed bank. Existing forage buffers the first loss until the next crop.
// Later captures on depleted ground damage another layer immediately.
const regrowth=43200
const bare=n=>n.ground && !n.ground.pending
function disturb(w,n){
  if(!n.owner)return
  if(!n.ground) {
    if(n.disturbed>w.tick) {
      n.ground={base:n.yield,pending:true,until:Math.ceil(w.tick/15)*15+1800}
      delete n.disturbed
    } else n.disturbed=w.tick+regrowth
  } else if(!n.ground.pending && n.yield>1) {
    n.yield--
    n.ground={base:n.ground.base,until:Math.ceil(w.tick/15)*15+regrowth}
  }
}

function yieldAt(n,tick) {
  const g=n.ground
  if(!g || g.until>tick)return n.yield
  return g.pending && !g.sown?Math.max(1,n.yield-1):Math.min(g.base,n.yield+1)
}
function recover(n,w){
  const g=n.ground
  if(!g||g.until>w.tick)return
  n.yield=yieldAt(n,w.tick)
  const loss=g.pending && !g.sown
  if(loss && n.owner)n.readyAt=w.tick
  if(!loss && n.yield===g.base)delete n.ground
  else n.ground={base:g.base,until:w.tick+regrowth}
  if(n.owner)log(w,n.name+(loss?' · Repeated takeovers exhausted the margin.':g.sown?' · Seeds sprouted. Forage recovered.':' · The margin regrew naturally.'),[n.owner],n.region)
}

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
    chronicle:[],bonus:{},ai:!!aiName, qualified:!!aiName, home:yard(), stock:aiName?20:0, policy:'guard', report:''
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
  ['Sacramento Delta',38.24,-121.56,'Tidal marsh'],
  ['Vancouver Island',49.7,-125.5,'Coastal forest'],
  ['Veracruz',19.17,-96.13,'Tropical coast'],
  ['Panama Canal',9.1,-79.7,'Canal forest'],
  ['Amazon Basin',-3.12,-60.02,'Floodplain'],
  ['Valparaíso',-33.05,-71.62,'Dry hills'],
  ['Azores',37.75,-25.67,'Volcanic islands'],
  ['Cape Town',-33.93,18.42,'Fynbos'],
  ['Rift Valley',-0.72,36.43,'Lake margins'],
  ['Mekong Delta',10.04,105.79,'Rice fields'],
  ['Okinawa',26.33,127.8,'Subtropical forest'],
  ['Cairns',-16.92,145.77,'Mangrove fringe'],
  ['Auckland',-36.85,174.76,'Harbor scrub']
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
  ][region-1] || ['Grove','Ridge','Pool','Jetty','Verge','Trail','Clearing','Harbor','Landing','Gully','Bank','Bluff']
    .map(word=>w.regions[region].name.split(' ')[0]+' '+word)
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

// Coarse real landmarks. Each new region opens two bidirectional routes
// to its nearest existing regions, preserving every established trail.
const frontiers=[
  ['Oaxaca',17.07,-96.72,'Dry valleys'],
  ['Borneo',1.1,114.1,'Dipterocarp forest'],
  ['Sicily',37.6,14.02,'Mediterranean scrub'],
  ['Pantanal',-17.3,-57.1,'Seasonal wetlands'],
  ['Madagascar',-19,47,'Highlands'],
  ['Taiwan',23.7,120.96,'Montane forests'],
  ['Hokkaido',43.22,142.86,'Cool forest'],
  ['Darwin',-12.46,130.84,'Monsoon woodland'],
  ['Kerala',10.85,76.27,'Western Ghats'],
  ['Galápagos',-0.75,-90.31,'Volcanic scrub'],
  ['Gabon',-0.8,11.6,'Equatorial forest'],
  ['Tasmania',-42,146.6,'Temperate woodland'],
  ['Oregon Coast',44.6,-124.05,'Spruce forest'],
  ['Havana',23.1,-82.37,'Limestone coast'],
  ['Luzon',16,121,'Tropical mountains'],
  ['Fiji',-17.8,178.1,'Island forest'],
  ['Morocco',31.8,-7.1,'Atlas foothills'],
  ['Sundarbans',21.95,89.18,'Mangrove delta'],
  ['Guyana',4.86,-58.93,'Tropical savanna'],
  ['Kyushu',32.5,130.8,'Volcanic hills'],
  ['Okavango',-19.38,22.67,'Inland delta'],
  ['Baja California',27.75,-113.6,'Coastal desert'],
  ['Corsica',42.15,9.1,'Maquis scrub'],
  ['Sumatra',-0.59,101.34,'Rainforest'],
  ['Thames Valley',51.53,-0.9,'Floodplain meadow'],
  ['Gulf Coast',29.6,-90.8,'Salt marsh'],
  ['Hawaii',19.6,-155.5,'Lava fields'],
  ['Himalayan foothills',27.4,85.3,'Sal forest'],
  ['Kakadu',-13.1,132.5,'Seasonal floodplain'],
  ['Benguela',-12.57,13.41,'Dry coast'],
  ['Cerrado',-15.8,-47.9,'Tropical savanna'],
  ['Andes',-13.5,-71.97,'Mountain valleys']
]
function openRoom(w) {
  const id=w.regions.length
  const place=frontiers[id-locations.length]
  if(!place || w.nodes.length+12>2*w.players.filter(p=>p.qualified).length+6) return
  if(w.nodes.filter(n=>!n.owner).length>=16) return
  const [name,lat,lon,climate]=place
  const portDistance=r=>Math.hypot(lat-r.lat,Math.min(Math.abs(lon-r.lon),360-Math.abs(lon-r.lon))*Math.cos(lat*Math.PI/180))
  const links=w.regions.slice().sort((a,b)=>portDistance(a)-portDistance(b)).slice(0,2).map(r=>r.id)
  w.regions.push({id,name,lat,lon,climate,links,log:[]})
  const local=patch(w,id)
  for(const [i,other] of links.entries()) {
    const neighbors=w.nodes.filter(n=>n.region===other)
    connect(local[i?11:0],neighbors[i?2:9])
    w.regions[other].links.push(id)
  }
}

// Keep old session, site and dispatch IDs intact, including any seed banks.
export const VERSION=9
export function migrate(w,seed=42) {
  if (w.version===VERSION) return w
  // A stationary leg can now represent waiting at a crop. Preserve old
  // journeys and leave every existing trail on its original schedule.
  // v5 adds an opt-in timed supply trip. Existing detours remain instant.
  // v6 records a dropped ration only after an intercepted loaded return.
  // v7 counts completed taught trips per individual from now on. Older
  // gate totals include previous workers. No assignment is carried over.
  // v8 allows one private route on a loss event. A past event cannot
  // recover a drawing from a new occupation. Record only future losses.
  // v9 first-fig bonds are paid only on a new, explicit offer. Preserve
  // prior signatures and all in-flight fruit as unsecured.
  if ([3,4,5,6,7,8].includes(w.version)) {
    w.version=VERSION
    return w
  }
  if (w.version===1) addCalifornia(w,seed)
  if (w.version!==2) throw new Error('Unsupported frontier save version.')
  for (const p of w.players) {
    p.chronicle=[]
    p.bonus={}
  }
  const colonies=[
    ['Cedar','Rain'],['Palm','Clay'],['Gatun','Mist'],['Canopy','Flood'],
    ['Sage','Salt'],['Cloud','Basalt'],['Cape','Wind'],['Acacia','Lake'],
    ['Lotus','Rice'],['Coral','Reef'],['Mangrove','Rainfall'],['Fern','Kauri']
  ]
  const maps=w.regions.map(({id})=>w.nodes.filter(n=>n.region===id))
  for (let id=4;id<locations.length;id++) {
    const [name,lat,lon,climate]=locations[id]
    w.regions.push({id,name,lat,lon,climate})
    const local=patch(w,id)
    maps.push(local)
    for(const i of [0,1]) apply(w,register(w,colonies[id-4][i]),{type:'found',to:local[i?11:0].id})
  }
  // Ports represent long-distance transport of founders and resources.
  for(const [a,b] of [[1,4],[3,5],[5,6],[6,7],[6,8],[7,9],[8,15],
      [9,10],[10,11],[11,12],[12,13],[12,14],[14,15],[13,4],[7,10]]) {
    connect(maps[a][7],maps[b][4])
    connect(maps[a][10],maps[b][1])
  }
  for(const r of w.regions) {
    const neighbors=maps[r.id].flatMap(n=>n.links.map(id=>w.nodes[id-1].region))
    r.links=[...new Set(neighbors.filter(id=>id!==r.id))]
    r.log=[]
  }
  w.version=VERSION
  return w
}

function addCalifornia(w,seed) {
  if(w.version===2) return w
  if(w.version!==1) throw new Error('Unsupported frontier save version.')
  w.seed=seed>>>0
  w.regions=locations.slice(0,4).map(([name,lat,lon,climate],id)=>({id,name,lat,lon,climate}))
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

function log(w,text,participants=[],region) {
  w.log.unshift(text)
  if (w.log.length>24) w.log.pop()
  const local=w.regions?.[region]?.log
  if(local) {
    local.unshift(text)
    if(local.length>16) local.pop()
  }
  for (const id of new Set(participants)) {
    const diary=w.players[id-1]?.chronicle
    if(!diary || w.players[id-1].ai) continue
    diary.unshift(text)
    if(diary.length>16) diary.pop()
  }
}

function season(region,tick) {
  if(region.id<4) return 'Mild'
  return (Math.floor(tick/300)+(region.lat<0?1:0))%2 ? 'Dry' : 'Bloom'
}

function checkTraining(p,action){
  requireRule(!p.qualified,'The sanctuary is already secure.')
  if(action==='nurse')requireRule(p.home.sugar>=2,'Collect two sugar first.')
  else if(action==='defend')requireRule(p.home.sugar>=1,'A guard needs one sugar.')
  else requireRule(action==='forage','Choose a yard action.')
}
function prepareTraining(w,p,action){
  checkTraining(p,action)
  return ()=>{
    train(p,action)
    if(p.qualified) openRoom(w)
  }
}

// One explicit delegation, one receipt. Rehearse the same six turns on a
// private nursery. A bad late order cannot leave earlier expenses behind.
function prepareLesson(w,p,c){
  requireRule(!p.qualified&&p.home.turn===0,'Start from an untouched nursery.')
  requireRule(Array.isArray(c.actions)&&c.actions.length===6,'Choose six nursery actions.')
  requireRule(charters.some(k=>k.species===c.species),'Choose a lineage charter.')
  const draft={...p,home:{...p.home}}
  for(const action of c.actions){
    checkTraining(draft,action)
    train(draft,action)
  }
  requireRule(draft.qualified,'The nest needs three brood and two guards.')
  return ()=>{
    Object.assign(p,draft)
    openRoom(w)
    p.charter=c.species
  }
}

function train(p,action) {
  const h=p.home
  if (action==='forage') h.sugar+=3
  else if(action==='nurse') {
    h.sugar-=2
    h.brood++
  } else if(action==='defend') {
    h.sugar--
    h.guards++
  }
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
function lastLanding(w) {
  let vacant=0
  for (const n of w.nodes) if (!n.owner && ++vacant>1) break
  return vacant
}
const allied=(w,a,b)=>w.deals.some(d=>d.accepted && pair(d,a,b))
const pair=(d,a,b)=>(d.from===a&&d.to===b)||(d.to===a&&d.from===b)
// Large AI colonies relinquish one poorly producing border site for a
// provisioning payment. An arriving worker can secure the remaining day.
const frontierDay=86400
function grants(w,p,index){
  if(p.ai||p.relief==null||p.returnAfter>w.tick)return []
  if(index?.offers)return index.offers
  const size=new Map(),options=new Map()
  for(const n of w.nodes)if(n.owner)size.set(n.owner,(size.get(n.owner)??0)+1)
  for(const n of w.nodes){
    if(!n.owner||size.get(n.owner)<5||!bare(n)||n.yield>2||n.ground.sown||n.ground.until<w.tick+300)continue
    const host=w.players[n.owner-1]
    if(!host.ai||host.returnAfter>w.tick)continue
    const next=n.links.map(id=>w.nodes[id-1])
    const rivals=next.filter(m=>m.owner&&m.owner!==host.id).length
    if(!next.some(m=>m.owner===host.id))continue
    const previous=options.get(n.owner)
    if(previous&&previous.rivals<=rivals)continue
    options.set(n.owner,{id:n.id,name:n.name,host:host.id,partner:host.name,region:n.region,rivals,tenure:n.occupation??0})
  }
  const offers=[...options.values()].sort((a,b)=>a.rivals-b.rivals||a.id-b.id)
  if(index)index.offers=offers
  return offers
}
function truceWith(w,p,other){
  const g=p.returnSite
  return !!(g&&g.host===other&&g.until>w.tick)
}
function resettle(w,p,c,n){
  requireRule(!w.nodes.some(a=>a.owner===p.id),'Expand from your existing nest.')
  requireRule(p.stock>=20,'Bring 20 stock to resettle.')
  const g=grants(w,p).find(a=>a.id===n.id&&a.host===c.host&&a.tenure===c.tenure)
  requireRule(g,'That transfer is no longer available.')
  const host=w.players[g.host-1]
  closeCorridors(w,log,n)
  breakWatch(w,n)
  loseField(w,n)
  loseOrchard(w,n)
  delete n.detour
  host.border={to:n.id,guest:p.id}
  host.returnAfter=p.returnAfter=w.tick+frontierDay
  p.stock-=20
  credit(host,12)
  delete p.recovering
  p.relief=2
  n.owner=p.id
  n.guard=5
  n.mustered=false
  n.readyAt=w.tick+120
  n.siegeUntil=0
  p.returnSite={host:g.host,partner:g.partner,site:n.id,until:w.tick+300}
  const text=host.name+' transferred '+n.name+' to '+p.name+' for 12 stock. Five-minute truce.'
  remember(w,p,'lease',text,n)
  log(w,text,[p.id,host.id],n.region)
}
function sponsor(w,host,target){
  const g=w.players[target.owner-1]?.returnSite
  return !!(g?.host===host.id&&g.site===target.id&&g.seeded&&g.until>w.tick)
}
// An adjacent sponsor can observe the siege, never a remote pantry or route.
function supportBorder(w,p,owned,incoming){
  const n=w.nodes[p.border.to-1]
  const owner=w.players[p.border.guest-1]
  const deed=owner.returnSite
  if(n.owner!==owner.id||deed?.host!==p.id||deed.site!==n.id||p.returnAfter<=w.tick){
    delete p.border
    return
  }
  if(incoming?.has(n.id))return
  const home=owned.filter(b=>b.links.includes(n.id)&&b.guard>=10&&!(b.siegeUntil>w.tick))
  if(!home.length)return
  if(deed.seeded){
    if(n.guard>7||!(n.siegeUntil>w.tick)||p.stock<17||p.border.sent>=3)return
    apply(w,p,{type:'supply',from:home[0].id,to:n.id})
    p.border.sent=(p.border.sent??0)+1
    log(w,p.name+' sent guards to the restored border at '+n.name+'.',[p.id,n.owner],n.region)
    return true
  }
  if(w.tick<deed.until||w.tick>=deed.until+900||p.stock<10)return
  let left=Math.floor(n.guard/5)+1
  for(const from of home)while(left&&from.guard>5&&p.stock>=5){
    apply(w,p,{type:'claim',from:from.id,to:n.id})
    left--
  }
  return true
}

const watchApi={log,remember,witness,progress,endPact,taught,fieldLimit}
const credit=(p,amount)=>{p.stock=Math.min(capacity(p),p.stock+amount)}

// Keep one accessible landing even if all existing sites are contested.
function nursery(w) {
  // Avoid minting land forever when the same colony keeps recovering.
  // If expansion already gave each active lineage room for two sites, a
  // founding flight displaces a distant outpost of the largest landholder.
  const cap=2*w.players.filter(p=>p.qualified).length+6
  // Save the next twelve places for a connected region. Spending every
  // spare place on a lone bank can permanently strand a slow arrival stream.
  const saveRoom=cap>=12*(locations.length+1) && w.regions.length<locations.length+frontiers.length
  if(w.nodes.length+(saveRoom?11:0)>=Math.max(w.regions.length*12,cap)) {
    const count=new Map()
    for(const n of w.nodes) count.set(n.owner,(count.get(n.owner)||0)+1)
    const crowded=[...count].sort((a,b)=>b[1]-a[1])[0][0]
    const spare=w.nodes.filter(n=>n.owner===crowded).sort((a,b)=>a.yield-b.yield || a.guard-b.guard)[0]
    log(w,w.players[crowded-1].name+' withdrew from '+spare.name+' as a new colony settled.',[crowded],spare.region)
    const previous=w.players[crowded-1]
    if(previous.duty?.to===spare.id) endDuty(w,previous,'Site released')
    remember(w,previous,'loss',spare.name+' · Released to make room for a founder.',spare)
    closeCorridors(w,log,spare)
    breakWatch(w,spare)
    loseField(w,spare)
    loseOrchard(w,spare)
    delete spare.detour
    // The displaced colony takes the available forage on evacuation.
    // A poorer landing is also a less appealing target for its old neighbors.
    spare.ground={base:spare.ground?.base??spare.yield,until:Math.ceil(w.tick/15)*15+regrowth}
    spare.yield=Math.max(1,spare.yield-1)
    delete spare.disturbed
    spare.owner=0
    spare.guard=0
    spare.siegeUntil=0
    spare.mustered=false
    spare.readyAt=0
    return
  }
  const id = w.nodes.length+1
  const region=(w.seed+id)%w.regions.length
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

// Only resolved frontier events count. Keep the small record on the lineage
// so a lost nest, a policy change or a full event log never erases it.
const charters = [
  {species:'trail',title:'Trading trail',goal:1,hint:'Complete a trade between two regions you own. Hold both ends until arrival.'},
  {species:'guard',title:'Lasting watch',goal:2,hint:'Repel two raids or claims at your nests. Defenses carry over after defeat.'},
  {species:'seed',title:'Bloom harvest',goal:1,hint:'Send an overseas trade that arrives during Bloom at its destination.'},
  {species:'fungus',title:'Shared shelter',goal:1,hint:'Send supplies to a pact partner. Their nest must have room for guards on arrival.'}
]

function progress(w,p,species,n) {
  if(p.charter!==species) return
  const {goal,title}=charters.find(c=>c.species===species)
  p.records??={}
  const record=p.records[species]??={count:0}
  if(record.count>=goal) return
  record.count++
  if(record.count<goal) return
  Object.assign(record,{earnedAt:w.tick,site:n.name})
  const region=w.regions[n.region]
  region.honors??=[]
  region.honors.unshift({name:p.name,title,site:n.name,tick:w.tick})
  if(region.honors.length>8) region.honors.pop()
  log(w,p.name+' earned '+title+' at '+n.name+'.',[p.id],n.region)
}

// Each site's scout records only a path through this local supply patch.
// Save the path and cooldown with the occupation. Costs, terrain and links
// are authoritative, so a client never declares what its workers deliver.
const checkpoints=[
  ['Nest',8,50,[1,4]],
  ['Fern',27,22,[0,2]],
  ['Moss',53,16,[1,3]],
  ['Bark',77,24,[2,6]],
  ['Pebbles',33,80,[0,5]],
  ['Root',68,78,[4,6]],
  ['Stores',92,50,[3,5]]
].map(([name,x,y,links],id)=>{
  const branch=id===0 || id===6 ? 0 : id<4 ? 1 : 2
  return {id,name,x,y,links,cost:branch*3,guards:[0,3,5][branch]}
})

const newTrail=()=>({path:[0],taught:false,uses:0,readyAt:0})
function terms(trail) {
  const {guards,cost}=checkpoints[trail.path[1]??0]
  return {guards,cost}
}

// A scout sees traffic at the entrance but never learns the route taught
// inside it. Carriers take cover on Moss. The exposed Root crossing waits.
function rootClosedUntil(w,n){
  if(!w.watches?.length)return 0
  let until=0
  for(const a of w.watches){
    if(a.to!==n.id||a.owner===n.owner||a.until<=w.tick||allied(w,n.owner,a.owner))continue
    if(truceWith(w,w.players[a.owner-1],n.owner)||truceWith(w,w.players[n.owner-1],a.owner))continue
    if(w.harvests?.some(h=>h.signed!=null&&h.until>w.tick&&h.people.includes(n.owner)&&h.people.includes(a.owner)))continue
    until=Math.max(until,a.until)
  }
  return until
}
function deliverRelief(w,n) {
  const trail=n.detour
  if(!trail?.taught || trail.freight?.run || trail.freight?.auto || trail.readyAt>w.tick || !(n.siegeUntil>w.tick) || n.guard>=5) return
  if(trail.path[1]===4&&rootClosedUntil(w,n))return
  const p=w.players[n.owner-1]
  const {guards,cost}=terms(trail)
  if(p.stock<cost) return
  p.stock-=cost
  n.guard+=guards
  trail.uses++
  trail.readyAt=w.tick+75
  const via=checkpoints[trail.path[2]].name
  log(w,p.name+' at '+n.name+' · '+via+' detour brought '+guards+' guards for '+cost+' stock.',[p.id],n.region)
}

function scout(w,p,n,c) {
  requireRule(n.owner===p.id,'Choose your own nest to lead a scout.')
  const trail=n.detour??newTrail()
  requireRule(!trail.freight?.run&&!trail.freight?.auto,'Finish the supply trip and stop repeats first.')
  const path=trail.path
  if(c.type==='recall') {
    // Reassigning a scout cannot bypass a delivery cooldown.
    trail.path=[0]
    trail.taught=false
  } else {
    requireRule(!trail.taught,'Recall the scout before changing the trail.')
    if(c.type==='scout') {
      requireRule(checkpoints[path.at(-1)].links.includes(c.step),'Walk to a connected point.')
      if(c.step===path.at(-2)) path.pop()
      else {
        requireRule(path.at(-1)!==6,'Teach this route or retrace your steps.')
        path.push(c.step)
      }
    } else {
      requireRule(path.at(-1)===6,'Guide your scout to the stores first.')
      trail.taught=true
      deliverRelief(w,n)
    }
  }
  n.detour=trail
}

// Preserve the latest event in each category independently of the noisy
// rolling log. Only the owner's snapshot contains this record.
function remember(w,p,topic,text,n) {
  if(p.ai) return
  const history=p.milestones??={}
  history[topic]={tick:w.tick,text,...(n?{region:n.region,site:n.id}:{})}
}

function endDuty(w,p,reason) {
  const {to,calls}=p.duty
  const n=w.nodes[to-1]
  remember(w,p,'duty',n.name+' · '+reason+'. Nurses called '+(2*calls)+' reserve guards for '+(12+calls*5)+' stock.',n)
  delete p.duty
}

function changeDuty(w,p,n,action) {
  requireRule(n.owner===p.id,'Choose your own nest.')
  if(action==='stop') {
    requireRule(p.duty?.to===n.id,'That shift has already ended.')
    return endDuty(w,p,'Stood down')
  }
  requireRule(action==='start' && !p.duty,'Choose one nest for the nurse shift.')
  requireRule(p.policy==='guard' && n.readyAt<=w.tick,'Choose Guard at a mature nest.')
  requireRule(!(p.dutyReady>w.tick),'Nurses can mobilize once per world day.')
  requireRule(p.stock>=shift.start,'Mobilizing nurses costs '+shift.start+' stock.')
  p.stock-=shift.start
  p.dutyReady=w.tick+86400
  p.duty={to:n.id,until:w.tick+28800,calls:0}
  remember(w,p,'duty',n.name+' · Mobilized nurses for 12 stock.',n)
}

// Only a completed trip produces evidence. Keep aggression and cooperation
// separately so a few cheap deliveries cannot bury a recent attack.
function witness(w,p,n,kind,r) {
  if(!n.owner || p.id===n.owner) return
  const help=kind==='aid'||kind==='trade'
  if(!help && r.partner!==n.owner) return // a different colony settled while in flight
  if(kind==='diversion') {
    const c=membership(w,p.id)
    if(c) {
      const relay=w.nodes[c.via-1]
      const text=p.name+' diverted relief at '+relay.name+' before it reached '+n.name+'.'
      for(const id of [c.donor,c.relay,c.recipient]) remember(w,w.players[id-1],'diversion',text,relay)
    }
  }
  if(help && n.owner!==p.id) {
    const recipient=w.players[n.owner-1]
    const action=kind==='trade'?'traded with':'reinforced'
    remember(w,recipient,'received',p.name+' '+action+' your colony at '+n.name+'.',n)
    remember(w,p,'sent','You '+action+' '+recipient.name+' at '+n.name+'.',n)
  }
  const entries=(p.evidence??=[])
  const recent=!help && p.former?.some(d=>d.id===n.owner && d.until>w.tick)
  entries.unshift({tick:w.tick,site:n.name,region:n.region,other:w.players[n.owner-1].name,kind,help,
    ...(recent?{recent:true}:{})})
  const matches=entries.filter(e=>e.help===help)
  if(matches.length>2) entries.splice(entries.lastIndexOf(matches[2]),1)
}

function endPact(w,d) {
  for(const r of w.routes)if(r.type==='trade' && pair(d,r.owner,r.partner))r.broken=true
  if(d.tending)log(w,'The pact closed before both workers arrived. The aphid patch failed.',[d.from,d.to],w.nodes[d.tending.from-1].region)
  closeCompact(w,d)
  for(const [id,other] of [[d.from,d.to],[d.to,d.from]]) {
    const p=w.players[id-1]
    if(p.job?.job==='relay' && p.job.partner===other)delete p.job
    remember(w,p,'pact',w.players[other-1].name+' · Pact '+(d.expires>w.tick?'broken':'expired')+'.')
    p.former=[{id:other,until:w.tick+300},...(p.former??[]).filter(e=>e.id!==other && e.until>w.tick)].slice(0,12)
  }
}

// Complementary workers can tend a shared aphid patch on a worn local
// margin. It feeds one guard pair directly, and never mints pantry stock.
function tend(w,p,from,to,c) {
  requireRule(c.partner===to.owner,'Your partner changed. Check the trail again.')
  const d=w.deals.find(d=>d.accepted && pair(d,p.id,to.owner))
  requireRule(d && to.owner!==p.id,'Sign a pact with your neighbor first.')
  requireRule(from.region===to.region && bare(from) && bare(to),'Choose two trampled neighbors in this region.')
  requireRule(!from.bed && !to.bed,'These workers already tend a shared patch.')
  const path=from.detour?.path
  // Repeating carriers teach the return road to a separate, paid worker.
  // Check access when she gathers material. The subsequent walk to her
  // partner remains committed even if a scout arrives later.
  const road=from.detour?.freight?.auto?.back
  requireRule(road||path?.at(-1)===6,'Lead a worker through Moss or Root to the stores first.')
  const material=(road?road==='moss':path[2]===2)?'Moss':'Root'
  requireRule(material!=='Root'||!rootClosedUntil(w,from),'A rival scout blocks Root sap. Clear the scout or wait for access.')
  const arrival=w.tick+journey(from,to)
  requireRule(arrival<d.expires,'Your pact would expire before arrival.')
  requireRule(p.stock>=5 && from.guard>=2,'Spend five stock and one guard. Leave a guard behind.')
  const bid=d.tending
  if(bid){
    requireRule(bid.to===from.id && bid.from===to.id && !bid.back,'A patch is already proposed for this pact.')
    requireRule(bid.material!==material,'Send a worker by the other trail.')
  }
  requireRule(!w.deals.some(v=>v.tending?.from===from.id || v.tending?.to===from.id && v.tending.back),
    'This site has already committed its worker.')
  if(bid)bid.back=arrival
  else d.tending={from:from.id,to:to.id,arrival,material}
  w.routes.push({type:'tend',owner:p.id,partner:to.owner,from:from.id,to:to.id,arrival})
  p.stock-=5
  from.guard--
}

function receiveWorker(w,r){
  const d=w.deals.find(d=>d.tending && pair(d,r.owner,r.partner))
  if(!d)return
  const bid=d.tending
  const a=w.nodes[bid.from-1], b=w.nodes[bid.to-1]
  if(r.from===a.id && r.arrival===bid.arrival){
    bid.ready=true
    return
  }
  if(r.from!==b.id || !bid.ready || r.arrival!==bid.back)return
  delete d.tending
  if(a.bed || b.bed || !pair(d,a.owner,b.owner))return
  const until=w.tick+regrowth
  a.bed={peer:b.id,until}
  b.bed={peer:a.id,until}
  for(const n of [a,b]){
    const other=n===a?b:a
    remember(w,w.players[n.owner-1],'honeydew',n.name+' and '+other.name+' · Tending aphids together for 12 hours.',n)
  }
  log(w,a.name+' and '+b.name+' · Moss sheltered aphids on the roots. Honeydew feeds a guard pair at each nest.',[a.owner,b.owner],a.region)
}
function clearBed(w,n){
  if(n.bed){
    const peer=w.nodes[n.bed.peer-1]
    log(w,n.name+' and '+peer.name+' · The aphid patch no longer feeds the guards.',[n.owner,peer.owner],n.region)
    delete peer.bed
    delete n.bed
  }
  for(const d of w.deals)if(d.tending?.from===n.id || d.tending?.to===n.id){
    log(w,n.name+' changed hands before both workers arrived. The aphid patch failed.',[d.from,d.to],n.region)
    delete d.tending
  }
}

function breakWatch(w,n) {
  const p=w.players[n.owner-1]
  if(p?.returnSite?.site===n.id)delete p.returnSite
  endHarvest(w,watchApi,n)
  delete n.family
  n.occupation=(n.occupation??0)+1
  for(const r of w.routes)if(r.type==='trade' && (r.from===n.id || r.to===n.id))r.broken=true
  clearBed(w,n)
  if(w.compactId) compactLost(w,n,{log,remember})
  if(w.watches?.length) w.watches=w.watches.filter(a=>a.from!==n.id)
  for(const r of w.routes) if(r.type==='watch' && r.from===n.id) r.cut=true
}
// A scout can expire or a gate can fall between a poll and a sweep.
// Check the live gate in batch order, before touching guards or the watch.
function planSweep(w,p,n) {
  requireRule(n.owner===p.id,'Choose your own nest.')
  requireRule(w.watches?.some(a=>a.to===n.id && a.owner!==p.id),'No rival scouts at this nest.')
  requireRule(n.guard>1 && p.stock>0,'Spend one stock and one guard. Leave a guard behind.')
  return ()=>{
    const clearing=n.detour?.taught&&n.detour.path[1]===4&&rootClosedUntil(w,n)
    n.guard--
    p.stock--
    w.watches=w.watches.filter(a=>{
      if(a.to!==n.id || a.owner===p.id) return true
      log(w,p.name+' at '+n.name+' turned away a scout from '+w.players[a.owner-1].name+'.',[p.id,a.owner],n.region)
      return false
    })
    if(clearing)deliverRelief(w,n)
  }
}

// One optional shift. Learn the latest paid journey of each kind, scoped to
// its occupation. The client can request a route but cannot attest to a trip.
function current(w,p,lane){
  const from=w.nodes[lane.from-1]
  if(from.owner!==p.id || (from.occupation??0)!==lane.origin)return false
  if(!lane.to)return true
  const to=w.nodes[lane.to-1]
  return to.owner===lane.partner && (to.occupation??0)===lane.end
}
function closesAt(w,p,lane){
  if(lane.partner===p.id)return Infinity
  const pact=w.deals.find(d=>d.accepted&&pair(d,p.id,lane.partner))
  return (pact?.expires??0)-journey(w.nodes[lane.from-1],w.nodes[lane.to-1])
}
function nextHarvest(tick){
  return (Math.floor(tick/15)+1)*15
}
function practice(w,p,c){
  const {job}=c
  if(job==='off'){delete p.job;return}
  requireRule(job==='roads'||job==='relay','Choose a shift.')
  const known=p.skill?.[job]
  requireRule(known && current(w,p,known),'Demonstrate this trip in the shared world first.')
  requireRule(c.from===known.from,'Review the new departure site.')
  if(job==='relay'){
    requireRule(c.to===known.to && c.partner===known.partner,'Verify the far port.')
    requireRule(closesAt(w,p,known)>nextHarvest(w.tick),'Renew access long enough for a trade to arrive.')
  }
  p.job={...known,job,until:w.tick+300}
}
function work(w,p){
  const task=p.job
  if(!task)return
  if(!current(w,p,task) || w.tick>=task.until){
    delete p.job
    return
  }
  if(task.job!=='relay')return
  const n=w.nodes[task.from-1], to=w.nodes[task.to-1]
  if(closesAt(w,p,task)<=w.tick){
    remember(w,p,'shift','Access would end before arrival. No trade sent.',n)
    delete p.job
    return
  }
  if(n.guard<12 || p.stock<15 || n.siegeUntil>w.tick)return
  if(w.routes.some(r=>r.owner===p.id || r.to===n.id && !r.outpost && ['claim','raid'].includes(r.type)))return
  apply(w,p,{type:'trade',from:n.id,to:to.id})
  remember(w,p,'shift',n.name+' → '+to.name+' · Repeated one trade for 3 guards and 3 stock.',n)
  delete p.job
}
function privateShifts(w,p,me){
  if(!p.skill)return
  const {roads,relay}=p.skill
  me.skill={}
  if(roads && current(w,p,roads))me.skill.roads={from:roads.from}
  if(relay && current(w,p,relay)){
    const {from,to,partner}=relay
    me.skill.relay={from,to,partner,ready:closesAt(w,p,relay)>nextHarvest(w.tick)}
  }
  if(p.job && current(w,p,p.job) && p.job.until>w.tick){
    const {job,from,to,until}=p.job
    me.job={job,from,to,until}
  } else delete me.job
}

// An optional compressed reproductive generation. A field role proves
// provisioning ability. No learned path, honor or work order alters the draw.
function rear(w,p,n,c){
  requireRule(n.owner===p.id,'Choose your own worker ground.')
  requireRule(Object.values(p.skill??{}).some(k=>k.from===n.id && current(w,p,k)),
    'Complete an automatic delivery or a trade here first.')
  requireRule(['sun','shade','mixed'].includes(c.source),'Choose a mating population.')
  requireRule(n.readyAt<=w.tick && !n.family?.brood,'Wait for a mature nest without a pending daughter.')
  requireRule(p.stock>=8 && n.guard>=3,'Rearing costs 8 stock and 2 guards. Leave one on duty.')
  const family=n.family??={generation:0,bias:0,history:[]}
  const generation=family.generation+1
  // One fixed, small sampling difference per occupation and generation.
  // No climate or timing input. Reloading cannot reroll the offspring.
  let key=(w.seed^Math.imul(n.id,0x9e3779b1)^Math.imul(n.occupation??0,0x45d9f3b)^Math.imul(generation,0x7feb352d))
  key=Math.imul(key^(key>>>16),0x846ca68b)
  const draw=((key^(key>>>16))>>>0)%5-2
  const mate={sun:100,shade:-100,mixed:0}[c.source]
  const bias=Math.max(-100,Math.min(100,Math.round((family.bias+mate)/2)+draw))
  family.brood={generation,mother:family.bias,mate,draw,bias,born:Math.ceil(w.tick/15)*15+60}
  p.stock-=8
  n.guard-=2
  remember(w,p,'brood',n.name+' · Supported a mated daughter with 8 stock and 2 guards.',n)
}
function succession(w,n){
  const family=n.family, cohort=family.brood
  family.history=[cohort,...family.history].slice(0,4)
  family.generation=cohort.generation
  family.bias=cohort.bias
  delete family.brood
  const worker=incumbent(w,n)
  remember(w,w.players[n.owner-1],'brood',n.name+' · Generation '+cohort.generation+
    (worker?' matured. Field worker '+worker+' keeps her post.':' takes the next trip. Field workers already out finish their own journeys.'),n)
}

// A scout chooses within one district after the player pays for a flight.
// Never use nonpublic traffic in landing(), snapshot(), or a rejection.
// When every clearing is exposed we still land, with ordinary defenses.
function scoutLanding(w,p,region){
  const incoming=new Set(w.routes.filter(r=>r.type==='claim'&&!r.outpost&&r.arrival<=w.tick+75&&
    r.owner!==p.id&&!allied(w,p.id,r.owner)).map(r=>r.to))
  const score=n=>(incoming.has(n.id)?-100:0)-10*n.links.filter(id=>w.nodes[id-1].owner).length+n.yield
  return w.nodes.filter(n=>n.region===region&&!n.owner).sort((a,b)=>score(b)-score(a)||a.id-b.id)[0]
}

// Orders always plan against the state left by earlier accepted actions.
// Only a failure in the read-only planning phase is safe to return in-place.
// A later exception, including a nested order, must roll back the batch.
export function attempt(w,p,c){
  let perform
  try {perform=planOrder(w,p,c)}
  catch(error){
    if(error instanceof RuleError)return error
    throw error
  }
  perform()
}

export function apply(w,p,c){
  return planOrder(w,p,c)()
}

function planOrder(w,p,c){
  if(c.type==='yardRun'){
    requireRule(!p.qualified&&p.home.turn===0,'Start from an untouched nursery.')
    const run=yardRun(p.id,c.path)
    requireRule(run?.won,'Bring back seven sugar, including a delivery from your sister.')
    return ()=>{
      // Seven gathered sugar and one nursery reserve pay for three brood
      // and two guards. Only the existing sanctuary record survives.
      Object.assign(p.home,{turn:6,brood:3,guards:2,sugar:run.sugar-7})
      p.qualified=true
      p.stock=20
      p.report='Your sister delivered. The nursery is safe.'
      openRoom(w)
    }
  }
  if(c.type==='lesson')return prepareLesson(w,p,c)
  if(c.type==='yard')return prepareTraining(w,p,c.action)
  requireRule(p.qualified,'Secure the sanctuary first.')
  if(p.duty) requireRule(c.type!=='claim' && c.type!=='raid' &&
    !(c.type==='policy' && c.policy==='harvest'),'Stand down the nurse shift before expanding, raiding or harvesting.')
  if(c.type==='crest') {
    requireRule(!p.crest && ['sugar','protein','eye','scent'].includes(c.mark),'Choose one permanent colony mark.')
    return ()=>{p.crest=c.mark}
  }
  if(c.type==='harvestWatch')return ()=>harvestOrder(w,p,c,requireRule,watchApi)
  if(c.type==='compact') return ()=>compactOrder(w,p,c,requireRule,{log,remember,endPact,witness})
  if(c.type==='corridor') return ()=>corridorOrder(w,p,c,requireRule,log)
  if (c.type==='outpost') {
    requireRule(typeof c.enabled==='boolean','Choose whether to maintain a satellite.')
    return ()=>{
      p.outpost=c.enabled
      p.outpostReport=c.enabled?'Checking your nests at the next harvest.':''
    }
  }
  if (c.type==='practice')return ()=>practice(w,p,c)
  if (c.type==='charter') {
    requireRule(charters.some(k=>k.species===c.species),'Choose a lineage charter.')
    return ()=>{p.charter=c.species}
  }
  if (c.type==='policy') {
    requireRule(['harvest','guard'].includes(c.policy),'Choose guard or harvest.')
    return ()=>{
      p.policy=c.policy
      if(c.policy==='guard' && (w.field||w.shore||w.grounds)) for(const n of w.nodes) {
        if(n.owner===p.id) fieldWarning(w,n)
      }
    }
  }
  if (c.type==='offer' || c.type==='accept') {
    const other=w.players.find(q=>q.id===c.to)
    requireRule(other?.qualified && other!==p && !other.ai,'Choose a qualified neighboring player.')
    const d=w.deals.find(d=>pair(d,p.id,c.to))
    if (c.type==='offer') {
      requireRule(!d,'These colonies already have a pact or proposal.')
      requireRule(w.deals.filter(d=>d.from===p.id||d.to===p.id).length<12 &&
        w.deals.filter(d=>d.from===c.to||d.to===c.to).length<12,'Too many current proposals or pacts.')
      return ()=>{w.deals.push({from:p.id,to:c.to,expires:w.tick+90,accepted:false})}
    } else {
      requireRule(d && !d.accepted && d.to===p.id,'No offer from this colony.')
      return ()=>{
        d.accepted=true
        d.expires=w.tick+300
        remember(w,p,'pact',other.name+' · Pact signed.')
        remember(w,other,'pact',p.name+' · Pact signed.')
        log(w,other.name+' and '+p.name+' opened their supply lines for five minutes.',[p.id,other.id])
      }
    }
  }

  let target=Number.isInteger(c.to) && w.nodes[c.to-1]
  requireRule(target,'Choose a destination.')
  if(c.type==='resettle')return ()=>resettle(w,p,c,target)
  if(c.type==='rear')return ()=>rear(w,p,target,c)
  if(c.type==='duty') return ()=>changeDuty(w,p,target,c.action)
  if(c.type==='carrier')return planCarrier(w,target,p,c,requireRule,newTrail)
  if(c.type==='sweep') return planSweep(w,p,target)
  if(c.type==='forage') {
    requireRule(target.owner===p.id,'Choose a nest you own.')
    return fieldOrder(w,target,c,requireRule)
  }
  if(c.type==='orchard') {
    requireRule(target.owner===p.id,'Choose an orchard you own.')
    return ()=>orchardOrder(w,target,c.mode,requireRule)
  }
  if (['scout','teach','recall'].includes(c.type)) return ()=>scout(w,p,target,c)
  if (c.type==='found') {
    requireRule(!w.nodes.some(n=>n.owner===p.id),'Expand from your existing nest.')
    requireRule(!target.owner,'That landing is occupied.')
    requireRule(p.stock>=8,'Founding costs eight stores. Your sanctuary sends one every 15 seconds.')
    // Advance relief consumes one ordinary team and the new nest's
    // provisions. Food demand starts immediately, including after a loss.
    const rally=c.rally===true
    requireRule(!rally || (p.relief!=null && p.policy==='guard' && p.stock>=20),
      'Advance relief needs a lost foothold, Guard and 20 stock.')
    requireRule(!rally||!c.scouted,'Choose a scouted flight or advance relief.')
    return ()=>{
      p.stock-=rally?20:8
      if(c.scouted===true)target=scoutLanding(w,p,target.region)
      p.relief=rally?1:2
      delete p.recovering
      target.owner=p.id
      target.mustered=rally
      target.readyAt=w.tick+(rally?0:120)
      target.guard=rally?12:5
      remember(w,p,'found',target.name+(rally?' · Arrived with relief for 20 stock.':' · Founded for 8 stock.'),target)
      target.siegeUntil=0
      if(!p.ai){
        openRoom(w)
        contest(w,target)
      }
      if (!lastLanding(w)) nursery(w)
      log(w,p.name+' founded at '+target.name+'.',[p.id],target.region)
    }
  }

  requireRule(['supply','claim','raid','trade','watch','reseed','tend'].includes(c.type),'Unknown order.')
  const origin=Number.isInteger(c.from) && w.nodes[c.from-1]
  requireRule(origin?.owner===p.id,'Choose one of your occupied sites.')
  requireRule(origin.links.includes(c.to),'Send workers along a connecting trail.')
  if(c.type==='tend')return ()=>tend(w,p,origin,target,c)
  const friendly=target.owner===p.id || allied(w,p.id,target.owner)
  const crossing=origin.region!==target.region
  if(c.type==='watch') {
    requireRule(!friendly,'Choose an independent site to scout.')
    requireRule(!w.routes.some(r=>r.type==='watch' && r.owner===p.id) &&
      !w.watches?.some(r=>r.owner===p.id),'Your scout is still away.')
  } else if(c.type==='trade') requireRule(crossing && friendly,'Trade needs a partner or your own nest across the regional border.')
  else if(c.type==='reseed') {
    requireRule(friendly,'Restore your own nest or a treaty partner.')
    requireRule(!origin.ground,'Gather seeds at undamaged ground.')
    requireRule(target.ground && !target.ground.sown,'Choose damaged ground that needs seeds.')
    requireRule(!w.routes.some(r=>r.type==='reseed'&&r.to===target.id&&r.owner===p.id),'Your seed party is on the way.')
  }
  else if (c.type==='supply') requireRule(friendly||sponsor(w,p,target),'Supply your own nest or a treaty partner.')
  else {
    requireRule(!truceWith(w,p,target.owner)&&(!target.owner||!truceWith(w,w.players[target.owner-1],p.id)),'The recovery truce is still active.')
    requireRule(!watchPartner(w,p,target),'Stand down before attacking another watch member.')
    requireRule(!friendly,'This route leads to a friendly nest.')
    if (c.type==='raid') requireRule(target.owner,'There are no stores to raid here.')
    if (!target.owner) requireRule(lastLanding(w)>1,'The last landing is reserved for founders.')
  }
  const cost=c.type==='watch'?1:c.type==='raid'||c.type==='trade'?3:c.type==='claim'?claimSize:5
  requireRule(origin.guard>cost,'Leave a guard behind. This trip needs '+cost+' more.')
  requireRule(p.stock>=cost,'This trip costs '+cost+' stores.')
  const arrival=w.tick+journey(origin,target)
  const trip={from:c.from,to:c.to,owner:p.id,type:c.type,arrival,partner:target.owner}
  if(c.cargo!==undefined) {
    requireRule(c.type==='trade' && c.cargo==='berry','Choose an overseas fruit trade.')
  }
  return ()=>launch(w,p,c,origin,target,trip,cost)
}

function launch(w,p,c,origin,target,trip,cost){
  if(c.cargo!==undefined)trip.berryUntil=shipFruit(w,origin,trip.arrival,requireRule)
  origin.guard-=cost
  p.stock-=cost
  w.routes.push(trip)
  if((w.field||w.shore||w.grounds) && (c.type==='claim'||c.type==='raid')) fieldWarning(w,target)
}

// A last nest needs a mature garrison before its standing policy can call
// reinforcements. Even a full pantry can fund at most two relief waves.
function besiege(w,n) {
  if(n.orchard&&!(n.siegeUntil>w.tick))feedOrchard(w,n,log)
  n.siegeUntil=w.tick+75
  const p=w.players[n.owner-1]
  progress(w,p,'guard',n)
  if(!canRally(p,n,w.tick) || w.nodes.some(o=>o!==n && o.owner===p.id)) {
    deliverRelief(w,n)
    return reliefWatch(w,n,watchApi)
  }
  p.stock-=rallyStock
  p.relief=(p.relief??2)-1
  n.siegeUntil=0
  n.guard=fieldLimit(w,n)
  remember(w,p,'rally',n.name+' · Rallied for 12 stock. '+p.relief+' teams left.',n)
  log(w,p.name+' rallied at '+n.name+' · siege lifted for 12 stock. '+p.relief+' relief teams left.',[p.id],n.region)
}

function arrive(w,r) {
  if(r.harvest)return arriveTeam(w,r,watchApi)
  if(r.type==='tend')return receiveWorker(w,r)
  if(r.type==='fig') return receiveFig(w,r,{log,remember,endPact,witness,credit,apply})
  if(r.type==='relay') return arriveCorridor(w,r,{log,witness,fieldLimit,endPact})
  if(r.type==='orchard') return deliverCrop(w,r,log)
  const p=w.players[r.owner-1], n=w.nodes[r.to-1]
  const friendly=n.owner===p.id||allied(w,p.id,n.owner)||(r.type==='supply'&&sponsor(w,p,n))
  const dispatch=text=>log(w,p.name+' at '+n.name+' · '+text,[r.owner,n.owner],n.region)
  if((r.type==='claim'||r.type==='raid')&&(truceWith(w,p,n.owner)||n.owner&&truceWith(w,w.players[n.owner-1],p.id)))
    return dispatch('The truce held. The expedition withdrew.')
  if(r.type==='watch') {
    if(r.cut || w.nodes[r.from-1].owner!==p.id) return dispatch('The scout lost the trail home.')
    if(friendly) return dispatch('Friendly territory. The scout turned back.')
    w.watches??=[]
    w.watches.push({owner:p.id,from:r.from,to:r.to,until:w.tick+75})
    if(p.recon?.phase==='watch' && p.recon.to===n.id && p.recon.owner===n.owner)
      return dispatch('After a failed attack, a scout is checking for support. Sweep now or keep a linked reserve of 6 guards.')
    return dispatch('A scout is watching this junction for 75 seconds.')
  }
  if(r.outpost && r.type==='claim' && n.owner) {
    return dispatch('Another party settled first. The satellite withdrew without a fight.')
  }
  // A treaty signed in transit takes precedence. Supply never reinforces an enemy.
  if(r.type==='reseed'){
    if(!friendly || n.owner!==r.partner)return dispatch('Seed party lost access. No guards returned.')
    if(!sow(w,n))return dispatch('The ground had already recovered or been seeded.')
    remember(w,p,'seed',n.name+' · Sent five guards with seed. The next crop stays with the site.',n)
    log(w,p.name+' at '+n.name+' · Workers scattered seeds on the disturbed margin.',[p.id,n.owner],n.region)
    return
  }
  if (r.type==='trade') {
    if(r.broken || !friendly || n.owner!==r.partner || w.nodes[r.from-1].owner!==p.id)
      return dispatch('The trade route closed before the exchange.')
    const origin=w.nodes[r.from-1]
    const partner=w.players[n.owner-1]
    const overseas=Math.max(n.region,origin.region)>=4
    credit(p,overseas?8:4)
    credit(partner,overseas?8:4)
    witness(w,p,n,'trade')
    if(!p.ai)(p.skill??={}).relay={from:r.from,to:r.to,partner:r.partner,origin:origin.occupation??0,end:n.occupation??0,at:w.tick}
    if(partner===p) progress(w,p,'trail',n)
    if(overseas && season(w.regions[n.region],w.tick)==='Bloom') progress(w,p,'seed',n)
    if(overseas) {
      p.bonus[origin.region]=w.tick+90
      partner.bonus[n.region]=w.tick+90
      if(r.berryUntil>w.tick) {
        const added=Math.min(3,fieldLimit(w,n)-n.guard)
        n.guard+=added
        if(n.guard===12)n.mustered=true
        return dispatch('Fresh salmonberry brought '+added+' of 3 guards. Overseas recruitment lasts 90 seconds.')
      }
      return dispatch('Overseas stores arrived. Each endpoint recruits extra guards for 90 seconds.')
    }
    return dispatch('The crossing paid out a harvest at each end.')
  }
  if (r.type==='supply' || friendly) {
    if (friendly && r.type!=='raid') {
      if(r.type==='supply' && n.owner!==p.id && n.guard<fieldLimit(w,n)) {
        progress(w,p,'fungus',n)
        witness(w,p,n,'aid')
      }
      n.guard=Math.min(fieldLimit(w,n),n.guard+5)
      if(n.guard===12) n.mustered=true
      dispatch('Reinforcements arrived.')
    } else dispatch('Allegiance changed. Expedition withdrew.')
    return
  }
  // A fellow signatory may have settled here since dispatch. A watch
  // prevents combat, but only the ordinary treaty above can turn a claim
  // into five reinforcements. Nothing spent on departure is refunded.
  if(watchPartner(w,p,n))
    return dispatch('Harvest watch held. The '+r.type+' withdrew without recovering guards or stock.')
  if (r.type==='raid') {
    if (!n.owner) return dispatch('The nest was empty.')
    if (n.guard>=4) {
      witness(w,p,n,'repelled raid',r)
      n.guard-=2
      besiege(w,n)
      return dispatch('Raid repelled. '+n.guard+(n.guard===1?' guard remains.':' guards remain.'))
    }
    witness(w,p,n,'raid',r)
    const victim=w.players[n.owner-1]
    const amount=Math.min(5,victim.stock,capacity(p)-p.stock)
    victim.stock-=amount
    credit(p,amount)
    return dispatch('Carried off '+amount+' stores from '+victim.name+'.')
  }
  if (!n.owner && lastLanding(w)===1) return dispatch('The last landing is reserved.')
  witness(w,p,n,n.guard>=claimSize?'repelled claim':'capture',r)
  if (n.guard>=claimSize) {
    n.guard-=claimSize
    besiege(w,n)
    return dispatch('The defenders held. '+n.guard+(n.guard===1?' guard remains.':' guards remain.'))
  }
  if(n.owner) {
    const defeated=w.players[n.owner-1]
    if(!defeated.ai) {
      if(defeated.duty?.to===n.id) endDuty(w,defeated,'Nest fell')
      const last=!w.nodes.some(o=>o!==n && o.owner===n.owner)
      if(last) defeated.recovering=true
      const cut=n.detour?.taught&&n.detour.path[1]===4&&rootClosedUntil(w,n)
      const advice=n.detour?.freight?.run?' Your worker was still away. Bring relief home before their claim arrives.':cut?' A scout blocked Root. Teach the covered Moss trail or clear the scout next time.':''
      const tied=n.guard===claimSize-1&&tiedGuard(w,n)
      const detail=tied?' Field worker '+tied+' was due home that second. The claim settled first, with '+n.guard+' guards at the gate.':''
      const event=last?'defeat':'loss'
      remember(w,defeated,event,p.name+' took '+n.name+(last?', your last nest.':'.')+detail+advice,n)
      lostTrail(w,n,defeated,event)
    }
    remember(w,p,'capture','Took '+n.name+' from '+defeated.name+'.',n)
  }
  delete p.recovering
  if(n.detour?.taught) dispatch('The defenders lost their detour.')
  closeCorridors(w,log,n)
  breakWatch(w,n)
  loseField(w,n)
  loseOrchard(w,n)
  delete n.detour
  dispatch(n.owner ? 'Captured from '+w.players[n.owner-1].name+'.' : 'A new outpost took root.')
  disturb(w,n)
  n.owner=p.id
  n.mustered=false
  n.readyAt=w.tick+(bare(n)?0:120)
  n.guard=claimSize-n.guard
  n.siegeUntil=0
}

// A new nest carries founding provisions for two minutes. Then one unit
// feeds each complete pair of guards beyond its first five. Settle income
// and food across the entire colony before any site withdraws a worker.
function foodCost(n,tick,stock) {
  return n.readyAt>tick?0:Math.max(0,Math.floor((n.guard-5)/2)-Number(n.bed?.until>tick && stock<24))
}
function siteIncome(n,p,bloom) {
  return n.yield*(p.policy==='guard'?1:2)+Number(bloom)
}
function settlement(p,gross,demand) {
  const paid=Math.min(demand,gross+Math.max(0,p.stock-12))
  const nextStock=Math.min(capacity(p),p.stock+gross-paid)
  return {gross,demand,paid,net:nextStock-p.stock,nextStock,shortage:demand>0 && p.stock+gross-demand<12}
}
function income(w,reliefSites) {
  const gross=w.players.map(p=>Number(p.qualified))
  const demand=w.players.map(()=>0)
  const bloom=w.regions.map(r=>season(r,w.tick)==='Bloom')
  for(const n of w.nodes) {
    if(n.family?.brood?.born<=w.tick)succession(w,n)
    if(n.bed?.until<=w.tick)clearBed(w,n)
    if(n.ground)recover(n,w)
    if(!n.owner)continue
    const i=n.owner-1
    gross[i]+=siteIncome(n,w.players[i],bloom[n.region])
    demand[i]+=foodCost(n,w.tick,w.players[i].stock)
  }
  const shortages=w.players.map((p,i)=>{
    const food=settlement(p,gross[i],demand[i])
    p.stock=food.nextStock
    return food.shortage
  })
  const positions=fieldLayout(w)
  for(const n of w.nodes) if(n.owner) {
    // Recruitment cannot help a full gate. Check shortages and workers
    // away before skipping it. Even under siege a full gate has mustered
    // and is ineligible for nursing.
    if(n.guard===12&&!shortages[n.owner-1]&&fieldLimit(w,n,positions)===12){
      n.mustered=true
      continue
    }
    const p=w.players[n.owner-1]
    if(!(n.siegeUntil>w.tick)) {
      const short=shortages[n.owner-1] && !(n.readyAt>w.tick)
      if(short && n.guard>8) n.guard--
      else n.guard=Math.min(short?8:fieldLimit(w,n,positions),n.guard+(p.policy==='guard'?2:1)+Number(p.bonus[n.region]>w.tick))
    }
    // A timed nurse shift maintains only one besieged garrison. It draws
    // from actual food after meals, leaves 12, and never lifts the siege.
    const cost=nurseCost(p,n,w.tick,p.stock)
    if(cost) {
      n.guard+=2
      p.stock-=cost
      p.duty.calls++
    }
    if(n.guard===12) n.mustered=true
  }
  // Pacts grant access. Only a delivered trade earns crossing income.
  // Retry relief after the entire harvest.
  for(const n of reliefSites) if(n.detour?.taught) deliverRelief(w,n)
  orchardCycle(w,log)
}

// Scratch lists live only inside one advance. Refill in map order for
// deterministic choices. AI founding can move a border, so the outpost
// phase takes its own census after all agents have acted.
function holdingsFor(players) {
  const byOwner=[]
  for(const p of players)byOwner[p.id]=[]
  return byOwner
}
function census(w,players,byOwner) {
  for(const p of players)byOwner[p.id].length=0
  let wild=0
  for(const n of w.nodes) {
    if(!n.owner) wild++
    else byOwner[n.owner]?.push(n)
  }
  return wild
}

// Optional defensive standing order. Never directs a claim at a rival.
// It looks for a second foothold or relief for a pressured neighbor using
// the same costs and travel times as a manual order.
function maintainOutposts(w,colonies,holdings) {
  const wild=census(w,colonies,holdings)
  const pending=new Set()
  const traffic=new Set()
  for(const r of w.routes) {
    pending.add(r.owner)
    if(r.type!=='claim'&&r.type!=='raid')continue
    const owner=w.nodes[r.to-1].owner
    if(!owner || (!r.outpost && owner!==r.owner && !allied(w,r.owner,owner))) traffic.add(r.to)
  }
  for(const p of colonies) {
    const owned=holdings[p.id]
    let choice
    if(pending.has(p.id)) p.outpostReport='Waiting for your expedition to finish.'
    else if(!owned.length) p.outpostReport='Found a nest to resume.'
    else if(p.duty && owned.length===1) p.outpostReport='Expansion paused during the nurse shift.'
    else if(p.stock<17) p.outpostReport='Saving 17 stock to keep 12 in reserve.'
    else {
      let ready=false
      for(const from of owned) {
        if(from.guard<10 || from.siegeUntil>w.tick || traffic.has(from.id)) continue
        ready=true
        for(const id of from.links) {
          const to=w.nodes[id-1]
          if(owned.length>1) {
            if(to.owner!==p.id || to.guard>7 || !(to.siegeUntil>w.tick || traffic.has(id))) continue
            if(!choice || to.guard<choice.to.guard) choice={type:'supply',from,to}
          } else if(wild>1 && !to.owner && !traffic.has(id)) {
            const rivals=to.links.filter(i=>w.nodes[i-1].owner && w.nodes[i-1].owner!==p.id).length
            const score=to.yield-2*rivals-(to.region===from.region?0:2)
            if(!choice || choice.score<score) choice={type:'claim',from,to,score}
          }
        }
      }
      if(!choice) {
        p.outpostReport=!ready?'Waiting for a safe nest with 10 guards.':
          owned.length>1?'Watching for a neighbor that needs relief.':'No open neighboring trail.'
        continue
      }
      const {type,from,to}=choice
      apply(w,p,{type,from:from.id,to:to.id})
      w.routes.at(-1).outpost=true
      traffic.add(to.id)
      p.outpostReport=(type==='claim'?'Founders':'Relief')+' sent from '+from.name+' to '+to.name+' for 5 guards and 5 stock.'
      log(w,p.name+' · '+p.outpostReport,[p.id],from.region)
    }
  }
}

// Specialize existing colonies. The attack record already contains the last
// two outcomes. Remember only one active question or short-lived answer.
const pathfinders=new Set(['Rain','Mist','Cloud','Reef'])
function readWatch(w,p) {
  const m=p.recon
  if(w.routes.some(r=>r.owner===p.id && r.type==='watch')) return
  const target=w.nodes[m.to-1]
  if(target.owner!==m.owner) { delete p.recon; return }
  const observed=w.watches?.some(a=>a.owner===p.id && a.to===target.id)
  // Only an arrived, unbroken watch reveals the next ring and its traffic.
  const support=observed && target.links.some(id=>{
    const n=w.nodes[id-1]
    return n.owner===target.owner && n.guard>=6
  })
  const relief=observed && w.routes.some(r=>r.to===target.id && (r.type==='supply'||r.type==='relay'||r.type==='reserve'))
  m.phase=observed && !support && !relief?'press':'avoid'
  m.until=w.tick+120
  const reason=!observed?'lost its scout':support?'spotted a staffed reserve':relief?'saw relief coming':'found no support'
  log(w,p.name+' '+reason+' at '+target.name+(m.phase==='press'?' and will prioritize it.':' and will avoid it for 2 minutes.'),[p.id,m.owner],target.region)
}

function needsScout(w,p,to) {
  if(!to.owner || p.stock<6 || p.recon?.phase==='watch' || p.recon?.until>w.tick ||
      w.watches?.some(a=>a.owner===p.id)) return false
  return p.evidence?.some(e=>!e.help && e.kind.startsWith('repelled') &&
    e.tick>w.tick-180 && e.tick>(p.recon?.until??-1) && e.site===to.name &&
    e.region===to.region && e.other===w.players[to.owner-1].name)
}

// On crowded maps some established rivals prefer plunder on isolated
// trails. An adjoining pair of nests still draws a territorial challenge.
// Others keep competing for every foothold even when they already own four.
function prefersRaids(w,p,count) {
  return p.ai && w.regions.length>locations.length && p.id%3!==0 && count>=4
}

function ai(w,p,owned,incoming,scratch) {
  if(p.recon?.phase==='watch') readWatch(w,p)
  if (!owned.length) {
    if (p.stock>=8) apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    return
  }
  if(p.border&&supportBorder(w,p,owned,incoming))return
  // A colony responds only to scouts at its own occupied entrances.
  if(p.stock>1 && w.watches?.length) {
    const alerted=owned.find(n=>n.guard>=8 && w.watches.some(a=>a.to===n.id && a.owner!==p.id))
    if(alerted) apply(w,p,{type:'sweep',to:alerted.id})
  }
  if(p.ai && p.stock<17 && p.policy==='guard' && owned.some(bare))
    apply(w,p,{type:'policy',policy:'harvest'})
  else if(p.stock>40 && p.policy==='harvest' && p.ai)
    apply(w,p,{type:'policy',policy:'guard'})
  // Some colonies plant their borders instead of consuming a neighbor.
  if(p.ai && p.id%3===0 && p.stock>=25 && owned.some(bare)){
    for(const from of owned)if(from.guard>=11 && !from.ground && !(from.siegeUntil>w.tick)){
      const to=from.links.map(id=>w.nodes[id-1]).find(n=>n.owner===p.id && bare(n) && !n.ground.sown && n.guard>=8 && !incoming?.has(n.id))
      if(to)return apply(w,p,{type:'reseed',from:from.id,to:to.id})
    }
  }
  if(p.stock<5) return
  const memory=p.recon?.until>w.tick?p.recon:null
  let open
  // A damaged network will not take more nests unable to feed a
  // mature twelve-guard garrison under Guard (three food per harvest).
  const rationing=owned.length>=2 && owned.some(bare)
  // Reuse the same target lists within this advance. Every agent gets
  // a fresh round. The first eligible trail fixes the order for ties.
  const round=++scratch.round
  let size=0
  for(const from of owned) if(from.guard>claimSize) for(const id of from.links) {
    const to=w.nodes[id-1]
    if(to.owner===p.id || incoming?.has(id))continue
    if(to.owner&&truceWith(w,w.players[to.owner-1],p.id))continue
    if(to.owner && rationing && to.yield<richYield)continue
    if(to.owner && bare(to) && (p.stock<28 || to.yield===1 && (p.id%4 || p.stock<65)))continue
    if (!to.owner && !(open??=lastLanding(w)>1)) continue
    if (memory?.to===id && memory.owner===to.owner && memory.phase==='avoid') continue
    const choice=scratch.sites[id]??={to,waves:[]}
    if(choice.round!==round){
      choice.round=round
      choice.to=to
      choice.waves.length=0
      scratch.list[size++]=choice
    }
    for(let guards=from.guard;guards>claimSize;guards-=claimSize) choice.waves.push(from)
  }
  let best,high=-Infinity
  for(let i=0;i<size;i++){
    const choice=scratch.list[i]
    const {to,waves}=choice
    if(memory?.to===to.id && memory.owner===to.owner) { best=choice; break }
    let score=to.yield*3-to.guard+(to.owner?2:0)+orchardInterest(p,to)
    if(to.guard>=claimSize && Math.min(p.stock,waves.length*claimSize)>to.guard) score+=12
    if(score>high) { best=choice; high=score }
  }
  if (!best) return
  const {to,waves}=best
  const from=waves[0].id
  if(pathfinders.has(p.name) && needsScout(w,p,to)) {
    apply(w,p,{type:'watch',from,to:to.id})
    p.recon={phase:'watch',to:to.id,owner:to.owner}
    return
  }
  // A single wave cannot dislodge a full garrison. Concentrate several
  // nearby colonies when there is enough labor to break through. The march
  // leaves the origin exposed, giving the other side a chance to respond.
  if(prefersRaids(w,p,owned.length) && to.owner && !to.links.some(id=>w.nodes[id-1].owner===to.owner)) {
    apply(w,p,{type:'raid',from,to:to.id})
    return
  }
  const needed = Math.floor(to.guard/claimSize)+1
  if (needed<=waves.length && p.stock>=needed*claimSize) {
    for(let i=0;i<needed;i++) apply(w,p,{type:'claim',from:waves[i].id,to:to.id})
  } else if(to.owner) apply(w,p,{type:'raid',from,to:to.id})
}

// Visit only event boundaries. After downtime we replay the same transitions,
// including route arrivals in dispatch order, rather than grant a lump sum.
export function advance(w,seconds,aiCount) {
  if(!seconds) return
  const agents=aiCount ? w.players.slice(0,aiCount) : w.players.filter(p=>p.ai)
  // A new AI forager needs an occupied non-AI gate on the same patch
  // or a neighboring trail. During this advance an absent founder can
  // regain a nest only through an outstanding claim. Keep the regular
  // checks for delegated benchmarks, where a profile can found itself.
  const contacts=agents.length && nextHarvestAt(w.tick)<=w.tick+seconds && w.players.some(p=>!p.ai) &&
    (aiCount || w.nodes.some(n=>n.owner&&!w.players[n.owner-1].ai) ||
      w.routes.some(r=>r.type==='claim'&&!w.players[r.owner-1].ai))
  const jobs=w.players.filter(p=>p.job)
  const colonies=w.players.filter(p=>p.outpost)
  // A gate with no nearby resident can stay out of later contact searches
  // within this advance only when no new player nest can appear.
  const quiet=contacts && seconds>=30 && !aiCount && !colonies.length &&
    !w.routes.some(r=>r.type==='claim'&&!w.players[r.owner-1].ai)?new Uint8Array(w.nodes.length):null
  // A worker can begin a supply run only by explicit order or at harvest.
  // A capture may remove a runner early. Recheck the post when the leg
  // falls due, and never keep this schedule in the saved world.
  const carriers=w.nodes.filter(n=>n.detour?.freight?.run||n.detour?.freight?.auto)
  let nextCarrier=Infinity
  for(const n of carriers)if(n.detour.freight.run)nextCarrier=Math.min(nextCarrier,n.detour.freight.run.end)
  const end=w.tick+seconds
  const deadlines=w.players.filter(p=>p.duty && p.duty.until<=end)
    .map(p=>({p,until:p.duty.until})).sort((a,b)=>b.until-a.until)
  let clock=groundClock(w),agentSites,outpostSites,scratch,reliefSites
  while (w.tick<end) {
    const cycle=nextHarvestAt(w.tick)
    w.tick=Math.min(end,cycle,deadlines.at(-1)?.until??Infinity,(w.field||w.shore||w.grounds)?nextField(w,clock):Infinity)
    let arrival=Infinity,expiry=Infinity
    for(const r of w.routes)if(r.arrival<arrival)arrival=r.arrival
    for(const d of w.deals)if(d.expires<expiry)expiry=d.expires
    w.tick=Math.min(w.tick,arrival,expiry,nextCarrier)
    if(w.corridors?.length) for(const c of w.corridors) if(c.deadline) w.tick=Math.min(w.tick,c.deadline)
    if(w.harvests?.length) {
      for(const h of w.harvests)if(h.until<w.tick)w.tick=h.until
      endHarvest(w,watchApi)
    }
    while(deadlines.at(-1)?.until===w.tick) {
      const {p}=deadlines.pop()
      if(p.duty) endDuty(w,p,'Shift ended')
    }
    if(w.corridors?.length) {
      closeCorridors(w,log)
    }
    if(w.watches?.length) w.watches=w.watches.filter(a=>a.until>w.tick)
    // Worker-only arrivals cannot expire a later pact or expedition.
    if(expiry===w.tick){
      for(const d of w.deals) if(d.accepted && d.expires<=w.tick) endPact(w,d)
      w.deals=w.deals.filter(d=>d.expires>w.tick)
    }
    if(arrival===w.tick){
      for(const r of w.routes) if(r.arrival===w.tick) arrive(w,r)
      w.routes=w.routes.filter(r=>r.arrival>w.tick)
    }
    // Regional claims and arriving scouts win exact ties with the carrier.
    if(w.tick===nextCarrier){
      nextCarrier=Infinity
      for(const n of carriers){
        arriveCarrier(w,n,rootClosedUntil,log)
        const due=n.detour?.freight?.run?.end
        if(due<nextCarrier)nextCarrier=due
      }
    }
    if(w.field||w.shore||w.grounds) advanceField(w,log,remember,clock)
    if(w.tick===cycle) {
      // Teaching needs an explicit order. A conquest can invalidate a
      // route during settlement, so income checks it again before use.
      income(w,reliefSites??=w.nodes.filter(n=>n.detour?.taught))
      for(const n of carriers){
        repeat(w,n,rootClosedUntil)
        const due=n.detour?.freight?.run?.end
        if(due<nextCarrier)nextCarrier=due
      }
      // Each region has two AI founders. Benchmarks can also delegate
      // additional simulated colonies, split across the same two phases.
      if (w.tick%30===0) {
        agentSites??=holdingsFor(agents)
        scratch??={list:[],sites:[],round:0}
        census(w,agents,agentSites)
        // Every agent acts at most once this turn. Orders from earlier agents
        // cannot change another colony's list of outgoing destinations.
        const destinations=new Map()
        for(const r of w.routes) {
          if(!destinations.has(r.owner)) destinations.set(r.owner,new Set())
          destinations.get(r.owner).add(r.to)
        }
        for(let i=(w.tick/30)%2;i<agents.length;i+=2) {
          const p=agents[i]
          ai(w,p,agentSites[p.id].filter(n=>n.owner===p.id),destinations.get(p.id),scratch)
        }
      }
      if(colonies.length) maintainOutposts(w,colonies,outpostSites??=holdingsFor(colonies))
      for(const p of jobs)work(w,p)
      if(contacts||w.field||w.shore||w.grounds)clock=fieldHarvest(w,contacts,quiet)
    }
  }
}

// Recommendations use public terrain and ownership only. Spread simultaneous
// arrivals across equally good sites without reserving any of them.
function landing(w,p,wild) {
  let best,high=-1
  for(const n of w.nodes) if(!n.owner) {
    const adjacent=n.links.map(id=>w.nodes[id-1])
    const expand=wild>1 && adjacent.some(a=>!a.owner)
    const partner=adjacent.some(a=>a.owner && !w.players[a.owner-1].ai)
    const tie=(Math.imul(n.id+p.id*421,2654435761)>>>0)/2**32
    const score=10*Number(expand)+5*Number(partner)+n.yield+tie
    if(score>high) {
      high=score
      best={id:n.id,region:n.region,name:n.name,expand,partner}
    }
  }
  return best
}

// One index per immutable layout. Cache geography and membership only.
// All permissions, signals and site details are still evaluated per viewer.
export function indexRegion(w) {
  const local=w.regions.map(()=>[])
  const sites=w.players.map(()=>[])
  const deals=w.players.map(()=>[])
  for(const d of w.deals){
    deals[d.from-1].push(d)
    deals[d.to-1].push(d)
  }
  let wild=0
  for(const n of w.nodes){
    local[n.region].push(n)
    if(n.owner)sites[n.owner-1].push(n)
    else wild++
  }
  const regions=w.regions.map(({log,honors,...r})=>{
    const district=local[r.id]
    const wild=district.filter(n=>!n.owner).length
    const players=new Set(district.map(n=>n.owner).filter(Boolean)).size
    return {...r,season:season(r,w.tick),changeIn:r.id<4?0:300-w.tick%300,bonusUntil:0,
      wild,count:district.length,owned:0,players,incoming:0,departures:0,hostiles:district.length-wild}
  })
  return {sites,local,deals,wild,regions}
}

export function snapshot(w,p,scope,index=indexRegion(w)) {
  const {tick}=w
  const {sites,local,wild}=index
  const deals=index.deals[p.id-1]
  const allies=new Set(deals.filter(d=>d.accepted).flatMap(d=>[d.from,d.to]))
  const mine=sites[p.id-1]
  const firstHome=mine[0]
  const region=scope==='home' ? firstHome?.region??0 : scope
  const scoped=scope!==undefined
  // The requested window never grants intelligence. Contacts are entrances
  // within one link of an occupied nest or a scout who has already arrived.
  const watch=w.watches?.find(a=>a.owner===p.id)
  const contacts=new Set()
  const exposed=new Set()
  for(const a of w.watches??[]) if(a.owner!==p.id && w.nodes[a.to-1].owner===p.id) exposed.add(a.to)
  const visible=new Set()
  const people=new Set([p.id,...deals.flatMap(d=>[d.from,d.to])])
  // Keep former contacts in the bounded public roster for five minutes,
  // even if a takeover removed their last site. No sight or traffic rights.
  for(const old of p.former??[]) if(old.until>w.tick) people.add(old.id)
  const corridor=membership(w,p.id)
  for(const d of deals) if(d.compact) {
    visible.add(d.compact.port)
    visible.add(d.compact.field)
  }
  if(corridor) for(const id of [corridor.from,corridor.via,corridor.to]) visible.add(id)
  const regions=index.regions.map(r=>({...r,bonusUntil:p.bonus[r.id]||0}))
  for(const id of allies)if(id!==p.id){
    for(const n of sites[id-1])regions[n.region].hostiles--
  }
  function see(n,near) {
    visible.add(n.id)
    if(near)contacts.add(n.id)
    for(const id of n.links) {
      visible.add(id)
      if(near)contacts.add(id)
    }
  }
  for(const n of mine){
    regions[n.region].owned++
    regions[n.region].hostiles--
    see(n,true)
  }
  if(watch)see(w.nodes[watch.to-1],true)
  if(scoped)for(const n of local[region])see(n,false)
  const routes=w.routes.filter(route=>{
    const from=w.nodes[route.from-1], to=w.nodes[route.to-1]
    if(route.owner===p.id) regions[from.region].departures++
    if(!route.outpost && to.owner===p.id && ['raid','claim'].includes(route.type)) regions[to.region].incoming++
    if(!(corridor && corridor.id===route.chain) && route.owner!==p.id && to.owner!==p.id && !allies.has(route.owner) &&
       !allies.has(to.owner) && route.from!==watch?.to && route.to!==watch?.to) return false
    if (!scoped || (corridor && corridor.id===route.chain) || from.region===region || to.region===region || route.owner===p.id || to.owner===p.id || route.from===watch?.to || route.to===watch?.to) {
      visible.add(from.id)
      visible.add(to.id)
      people.add(route.owner)
      return true
    }
    return false
  }).map(r=>{
    if(r.compact) {
      const {compact,...trip}=r
      return trip
    }
    if(r.harvest){
      const {harvest,...trip}=r
      return trip
    }
    if(!r.chain || corridor?.id===r.chain) return r
    const {chain,...publicTrip}=r
    return publicTrip
  })
  const nextHarvest=nextHarvestAt(tick)
  let gross=Number(p.qualified),demand=0
  const nodes=(scoped?[...visible].sort((a,b)=>a-b).map(id=>w.nodes[id-1]):w.nodes).map(n=>{
    const orchard=isOrchard(w,n)
    if(n.owner!==p.id) {
      // Allow-list geography. Never spread future private site fields.
      const {id,name,x,y,owner,links,region}=n
      const site={id,name,x,y,owner,links,region,yield:n.yield}
      const truce=w.players[owner-1]?.returnSite
      if(truce?.site===id&&truce.until>w.tick)site.truce={partner:truce.partner,until:truce.until}
      if(n.bed)site.bed=n.bed
      if(n.ground)site.ground={base:n.ground.base,until:n.ground.until,sown:!!n.ground.sown,pending:!!n.ground.pending}
      if(n.disturbed>w.tick)site.disturbed=n.disturbed
      const patch=patchKind(n)
      if(!owner && patch) site.patch=patch
      else if(!owner && n.region===region)site.footing=footing(w,n)
      const contact=contacts.has(id)||allies.has(owner)
      if(!owner || contact) site.guard=n.guard
      if(contact) {
        site.siegeUntil=n.siegeUntil
        if(orchard) {
          const {report,...bin}=orchardView(w,n)
          site.orchard=bin
        }
      }
      return site
    }
    const {detour=newTrail(),...site}=n
    if(exposed.has(n.id)) site.watched=true
    if(orchard) site.orchard=orchardView(w,n)
    site.detour={...detour,...terms(detour),points:checkpoints}
    const bonusUntil=extraUntil(w,n)
    if(bonusUntil)site.detour.bonusUntil=bonusUntil
    if(site.watched){
      const until=rootClosedUntil(w,n)
      if(until)site.detour.rootClosedUntil=until
    }
    const growing=n.ground?.until<=nextHarvest?
      {...n,yield:yieldAt(n,nextHarvest),readyAt:n.ground.pending&&!n.ground.sown?nextHarvest:n.readyAt}:n
    site.food={gross:siteIncome(growing,p,season(w.regions[n.region],nextHarvest)==='Bloom'),demand:foodCost(growing,nextHarvest,p.stock)}
    gross+=site.food.gross
    demand+=site.food.demand
    return site
  })
  for(const n of nodes) people.add(n.owner)
  const roster=scoped?[...people].filter(Boolean).sort((a,b)=>a-b).map(id=>w.players[id-1]):w.players
  const players=roster.filter(v=>v.qualified)
    .map(({id,name,ai,records,crest,seized})=>{
      if(ai) return prefersRaids(w,w.players[id-1],sites[id-1].length)?{id,name,ai,raider:true}:{id,name,ai}
      const earned=records && Object.keys(records).filter(k=>records[k].earnedAt!=null)
      return {id,name,...(seized?{seized}:{}),...(earned?.length?{earned}:{}),...(crest?{crest}:{})}
    })
  // Historical free text can contain exact defense counts, shipments,
  // reserves or a scout's instructions. Only publish changes of tenure.
  const news=(scoped?w.regions[region].log:w.log).filter(line=>
    / founded at | earned |Captured from |A new outpost took root| opened their supply lines | transferred | planted for | withdrew from /.test(line))
  const log=[...new Set([...p.chronicle,...news])].slice(0,24)
  const evidence=players.filter(v=>w.players[v.id-1].evidence).map(v=>({id:v.id,events:w.players[v.id-1].evidence}))
  const {records,former,evidence:history,figBond,...me}=p
  // Clients subtract total pledged stock when predicting room for food.
  if(figBond) me.pledge=(me.pledge??0)+5
  privateShifts(w,p,me)
  if(p.milestones)me.milestones=privateHistory(w,p)
  if(p.qualified&&!firstHome&&p.relief!=null)me.grants=grants(w,p,index)
  if(p.qualified && !firstHome && (regions.length>locations.length || wild<16 || regions[region]?.wild===0)) me.landing=landing(w,p,wild)
  // Legacy saves have no defeat record. A prior founding is also proven
  // by the persisted emergency-team count, including a spent pair.
  if(!firstHome && p.relief!=null) me.recovering=true
  if(watch) me.watch=watch
  if(corridor) me.corridor=corridor
  me.food=settlement(p,gross,demand)
  if(p.duty) {
    const cost=nurseCost(p,w.nodes[p.duty.to-1],nextHarvest,me.food.nextStock)
    me.food.nursing=cost
    me.food.nextStock-=cost
    me.food.net-=cost
  }
  me.outpost??=false
  me.outpostReport??=''
  me.charters=charters.map(c=>({...c,count:0,earnedAt:null,site:null,...records?.[c.species]}))
  const watches=harvestView(w,p,me,region??firstHome?.region??0)
  const honors=w.regions[region??firstHome?.region??0].honors??[]
  const field=[5,6].some(id=>w.nodes[id-1].owner===p.id)?fieldView(w,p):undefined
  const agreements=deals.map(d=>{
    const c=d.compact
    return c && w.players[c.sponsor-1].figBond===c.id?{...d,compact:{...c,bonded:true}}:d
  })
  return {tick,nodes,routes,log,regions,wild,me,players,deals:agreements,region,honors,watches,field,shore:shoreView(w,p,nodes),grounds:grounds(w,p,nodes,region),evidence}
}
