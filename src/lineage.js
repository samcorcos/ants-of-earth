import {grainReady,grainTiming,grainReceipt} from './grain-window.js'
import {eggWindow} from './brood.js'
import {retainTraits} from './worker-traits.js'
import {rememberBrood} from './natal.js'
import {roadDelivery} from './living-road.js'
import {trailDelivery} from './trail-path.js'
import {harvestTips} from './tips.js'
import {workingBed,bedWorkers} from './garden-labor.js'
import {pathDelivery as gardenDelivery,fungalFood} from './fungus-path.js'
import {pathDelivery as grainDelivery} from './seed-path.js'
import {coversOthers,woodDues,traceEscort,escortedHome} from './wood-path.js'
import {shelfStep,shelfOrder,shelfHTML} from './storeroom.js'
import {growers} from './culture.js'
import {cuttingNote} from './cultivar.js'
import {harvesterOrder,harvesterHTML} from './harvester.js'
import {muddy} from './natoma.js'
import {period,deepBed,fungusHTML,fungusOrder} from './fungus.js'
import {foundFamily,matingOrder,familyHTML} from './descent.js'
import {woodHTML,woodOrder} from './wood.js'
// Ecological play models. Costs and gains are tuned game abstractions.
// No trait draws randomness on a simulation tick. Mating outcomes persist.
export const species = [
  {id:'trail',name:'Pavement ant',detail:'Draw routes. Alternate distant harvests or keep a busy line supplied.'},
  {id:'guard',name:'Red wood ant',detail:'Assign guards. Hold entrances or escort loaded carriers back to safety.'},
  {id:'seed',name:'Red harvester',detail:'Time seed runs around the heat. Save grain for hot spells or open the granary early.'},
  {id:'fungus',name:'Leafcutter',detail:'Bring plant matter home. Staff a fungus garden to grow food for the brood.'}
]
const ecology = {
  trail:{
    animal:'Tetramorium immigrans',color:'#b8df99',
    note:'Workers can recruit nestmates to food. Recruitment studied under the name T. caespitum informs our model. Trail bonuses represent extra food along the route. A real pheromone trail never turns sugar into protein.',
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2842817/',reference:'Collective recruitment study',
    policy:[
      ['trunk','Trunk line','Two consecutive marked trips to the same patch bring one extra sugar each time the chain continues.'],
      ['mesh','Branching trails','Alternate between two marked patches for one extra protein on each change. An unmarked trip breaks the chain.']
    ]
  },
  guard:{
    animal:'Formica rufa',color:'#ff9c73',
    note:'This Eurasian species is shown outside its native range. It can live in networks of mounds linked by trails. Founding may involve budding or a queen entering a host nest. Here the solo start skips those steps. A trail connection alone tells you little about ancestry. Guard practices and their rewards are player tactics.',
    source:'https://github.com/DanFranksYork/wood-ant-analysis/blob/main/Statistical_methods.md',reference:'Wood ant genetics and trails',
    policy:[
      ['escort','Patrol','An escorted load earns one extra sugar. Assign a Guard in Workers and keep a carrier on the trail.'],
      ['shelter','Shelter','Guards within reach of the entrance help returning sisters recover three times as fast. No extra food.']
    ]
  },
  seed:{
    animal:'Pogonomyrmex barbatus',color:'#f9ce76',
    note:'Red harvesters collect seeds. Here sugar measures energy, including grain from the granary. A dry patch can yield an extra seed when the worker returns during her family’s gathering hours.',
    source:'https://github.com/dasbillu/02_bead_data',reference:'Harvester ant task allocation',
    policy:[
      ['reserve','Weather reserve','Bring home loads from dry ground during gathering hours to store seeds. During heat, release seeds when sugar drops below six.'],
      ['mill','Mill now','Crack seeds to restore up to twelve sugar immediately. Future seeds fill the same reserve even in cool weather.']
    ]
  },
  fungus:{
    animal:'Atta cephalotes',color:'#b7df9f',
    note:'Leafcutter larvae depend on fungus. The queen brings the living cultivar. You start with four servings. Here sugar measures energy. As a game shortcut, every sugar trip brings a clipping, even from jam or honeydew. Protein counts extra nursery supplies. Real Atta do not need to hunt prey for their larvae.',
    source:'https://github.com/fernandoGarcia21/Atta-Realized-Niche-Breadth',reference:'Leafcutter habitat study',
    policy:[
      ['brood','Brood crop','A Nurse grows two fungal servings and up to two protein per leaf.'],
      ['energy','Adult crop','Each leaf yields three sugar for workers and one fungal serving for brood. Restock protein separately.']
    ]
  }
}
const climate={home:0,garden:-.6,house:.45,creek:-.75,desert:1,forest:-1,coast:.25}
const mates=[
  {id:'sun',name:'Sun runners',bias:1},
  {id:'shade',name:'Canopy walkers',bias:-1},
  {id:'mixed',name:'Valley foragers',bias:0}
]
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
function place(id) {
  return Object.hasOwn(climate,id)?id:'home'
}
function variation(seed) {
  // A compact integer mixer prevents adjacent founding seeds from producing
  // almost identical offspring.
  let x=Number(seed)>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/2147483648-1
}
export function createLineage(id='trail',seed=42) {
  const kind=species.some(x=>x.id===id)?id:'trail'
  const marker=variation(seed)
  return {
    species:kind,generation:0,genes:{climate:0,marker},origin:marker,divergence:0,
    recognition:100,history:[],eras:0,season:0,isolation:0,speciated:false,
    breeding:null,corridor:true,
    economy:{policy:ecology[kind].policy[0][0],runs:0,previous:null,escorts:0,
      grain:0,reserve:0,beds:1,garden:0,harvest:0,progress:0,bonus:0}
  }
}

// A dry specialization saves energy on dry ground but loses it under cover.
// In neutral terrain either extreme costs a little. Positive numbers mean
// higher upkeep. The population marker is neutral and does not affect upkeep.
export function cost(bias,habitat) {
  return Math.round(100*(.08*Math.abs(bias)-.38*bias*climate[place(habitat)]))
}
function describe(upkeep) {
  if(!upkeep)return 'ordinary upkeep'
  return Math.abs(upkeep)+'% '+(upkeep<0?'lower':'higher')+' upkeep'
}

// In a closed pool even the warm and cool ends of available variation
// stay near the local mean. Leave room for sampling within ±.07.
const localPool=l=>l?.speciated||l?.corridor===false
function offspring(parent,bias) {
  const mean=parent?.genes?.climate??0
  return localPool(parent)?clamp(mean+bias*.04,-1,1):(mean+bias)/2
}
const localNames={sun:'Local · warmer',shade:'Local · cooler',mixed:'Local · middle'}
export function founders(s,habitat='home') {
  const local=localPool(s.lineage)
  return mates.map(({id,name,bias})=>{
    const prediction=offspring(s.lineage,bias)
    return {id,name:local?localNames[id]:name,upkeep:cost(prediction,habitat),detail:(local?'Local mates only. ':'')+'Expected on '+place(habitat)+' ground · '+describe(cost(prediction,habitat))+
      (local?'. Narrow variation around this colony’s climate preference.':'. '+(bias===1?'Favors arid sites.':bias===-1?'Favors wet sites.':'Softens strong specializations.'))+
      (s.lineage?.species==='seed'?' '+grainTiming(prediction)+' on average.':'')}
  })
}

// Independent queens compare the means in the same offer the player sees.
// The realized daughter is sampled only when the queen leaves.
export function kinMate(s,habitat){
  const options=founders(s,habitat)
  const fit=options.reduce((x,y)=>y.upkeep<x.upkeep?y:x)
  return {index:options.indexOf(fit),fit}
}

export function kinForecast(source,target,weather){
  const {fit}=kinMate(source.sim,target.id)
  return fit.name+' · '+describe(fit.upkeep)+' expected from climate at '+target.name+'.'+cuttingNote(source.sim,target.id,weather)
}

export function inherit(parentLineage,habitat,choice,seed=42) {
  const parent=parentLineage??createLineage()
  const destination=place(habitat)
  const mate=mates.find(m=>m.id===(choice?.id??choice))??mates[2]
  const child=createLineage(parent.species,seed)
  if(parent.species==='fungus'&&parent.economy?.culture)child.economy.culture=parent.economy.culture
  child.generation=parent.generation+1
  if(parent.search)child.search=parent.search
  for(const key of ['eras','season','isolation','speciated','corridor'])child[key]=parent[key]??child[key]
  // A daughter colony and a replacement queen use the same timing rule.
  // The outside pool flies at the ancestral midpoint. Her mother's timing
  // is unaffected by her departure.
  if(!localPool(parent)){
    child.season=(parent.season||0)/2
    child.isolation=Math.floor(100*Math.abs(child.season))
  }
  const key=seed^Math.imul(child.generation,0x9e3779b9)
  // Simplified quantitative inheritance and founder sampling. Habitat affects
  // survival costs, never a directed change to inherited climate preference.
  child.genes.climate=clamp(offspring(parent,mate.bias)+(localPool(parent)?.03:.14)*variation(key),-1,1)
  child.genes.marker=clamp(parent.genes.marker+.25*variation(key^0x297a2d39),-1,1)
  child.origin=parent.origin
  child.divergence=Math.round(48*Math.abs(child.genes.climate)+26*Math.abs(child.genes.marker-child.origin))
  // A sampled odor overlap is distinct from inherited genetic distance.
  child.recognition=clamp(Math.round(parent.recognition-5+13*variation(key^0xab9347)),0,100)
  child.history=[...parent.history,{
    generation:child.generation,habitat:destination,choice:mate.id,local:localPool(parent),climate:child.genes.climate,
    marker:child.genes.marker,divergence:child.divergence,recognition:child.recognition
  }]
  foundFamily(parent,child,seed)
  return child
}

export function grainPortion(s,policy,hot=s.heat>=.4){
  const target=policy==='mill'?12:hot?6:0
  return Math.min(s.lineage.economy.reserve,Math.max(0,target-s.sugar))
}

function drawGrain(s,e) {
  const amount=grainPortion(s,e.policy)
  s.sugar+=amount
  e.reserve-=amount
  e.bonus+=amount
}

const span=250
function breedingSite(s) {
  return s.lineage.breeding??(climate[place(s.habitat)]<0?'canopy':'dune')
}
function barrier(s) {
  if(s.over)return 'The colony has fallen'
  if(s.ants.filter(a=>!a.rival&&a.health>0).length<6)return 'Raise six workers first'
  if(s.sugar<4||s.protein<1)return 'Stock four sugar and one protein first'
  return ''
}

// Approximate a population response to selection on standing variation.
// Earlier and later mating seasons diverge under persistent dry/wet selection.
// An open corridor introduces ancestral males each generation. Our overlapping
// flight windows are an illustrative isolation model, not a real species test.
function project(s) {
  const l=s.lineage,breeding=breedingSite(s),target=breeding==='dune'?1:-1
  let {climate:bias,marker}=l.genes,season=l.season??0
  const corridor=!l.speciated&&(l.corridor??true)
  const migrants=corridor ? .005 : 0
  for(let i=1;i<=span;i++){
    bias+=(target-bias)*.002-bias*migrants
    marker=clamp(marker+(l.origin-marker)*migrants+.009*variation(s.seed^Math.imul(l.generation+i,0x9e3779b9)),-1,1)
    if(!l.speciated)season=clamp(season+target*.00081-season*migrants,-1,1)
  }
  const isolation=Math.floor(100*Math.abs(season))
  return {generation:l.generation+span,habitat:place(s.habitat),breeding,corridor,
    climate:bias,marker,season,isolation,speciated:isolation===100,
    divergence:Math.round(48*Math.abs(bias)+26*Math.abs(marker-l.origin))}
}
function advance(s) {
  const blocked=barrier(s)
  if(blocked)return blocked
  const l=s.lineage,next=project(s),split=next.speciated&&!l.speciated
  s.sugar-=4
  s.protein--
  // Use the projected population for subsequent eggs. Preserve each
  // resident and every earlier egg, just as at a queen succession.
  rememberBrood(s)
  for(const a of s.ants)retainTraits(s,a)
  l.eras=(l.eras??0)+1
  for(const key of ['generation','season','isolation','speciated','divergence','corridor'])l[key]=next[key]
  l.genes={climate:next.climate,marker:next.marker}
  l.history.push({...next,split,futureOnly:true})
  return split?'Model split · mating seasons have separated':'Projection · model generation '+l.generation+' · '+describe(cost(next.climate,next.habitat))
}

export function lineageOrder(s,action) {
  const l=s.lineage
  if(action?.startsWith('wood-'))return woodOrder(s,action)
  if(action?.startsWith('shelf-'))return shelfOrder(s,action)
  if(action==='grain-pace')return harvesterOrder(s)
  if(action?.startsWith('bed-'))return fungusOrder(s,action)
  if(action?.startsWith('mate-'))return matingOrder(s,action)
  if(l&&action==='era')return advance(s)
  if(l&&(action==='canopy'||action==='dune')){
    l.breeding=action
    return action==='canopy'?'Wet breeding grounds':'Dry breeding grounds'
  }
  if(l?.speciated&&action==='neighbors'){
    l.neighbors=!l.neighbors
    return l.neighbors?'Neighbor flights allowed when seasons overlap':'Neighbor flights closed'
  }
  if(l&&(action==='open'||action==='close')){
    if(l.speciated)return 'Flight seasons no longer overlap'
    l.corridor=action==='open'
    // A reserved outside mate cannot join an isolated population. Return
    // the reserved protein before any local family is sampled.
    if(!l.corridor&&l.investment==='scout'){
      delete l.investment
      s.protein+=2
      return 'Isolated · scouting choice canceled · 2 protein returned'
    }
    return l.corridor?'Ancestral males can arrive':'Breeding in isolation'
  }
  const option=l&&ecology[l.species]?.policy.find(([id])=>id===action)
  if(!option)return 'Choose a strategy for this colony'
  l.economy.policy=action
  if(l.species==='seed')drawGrain(s,l.economy)
  return option[1]+' · policy active'
}

export function granary(s) { return 8+4*s.rooms }

function delivered(s,l,trip,a) {
  const e=l.economy
  if(l.species==='trail'){
    if(s.road)roadDelivery(s,a,trip)
    if(s.pathId)trailDelivery(s,trip,a)
    const previous=e.previous
    e.previous=trip.marked?trip.source:null
    if(!trip.marked)return
    e.runs++
    if(previous===null)return
    if(e.policy==='trunk'&&previous===trip.source){s.sugar++;e.bonus++}
    if(e.policy==='mesh'&&previous!==trip.source){s.protein++;e.bonus++}
  }
  if(l.species==='guard'&&trip.covered){
    e.escorts++
    if(trip.escort)escortedHome(s,trip)
    if(e.policy==='escort'){s.sugar++;e.bonus++}
  }
  if(l.species==='seed'){
    const patch=s.mode==='natoma'&&s.foods[trip.source]
    const damp=patch&&muddy(patch.x,patch.y)
    const before=e.grain
    if(damp)e.damp=(e.damp||0)+1
    else if(grainReady(s,a)&&e.reserve+(e.tray?.n||0)<granary(s)){
      e.grain++
      e.reserve++
    }
    if(s.pathId)grainDelivery(s,l,trip,a)
    grainReceipt(s,a,e.grain-before,damp)
  }
  if(l.species==='fungus'&&trip.kind==='sugar')e.garden=Math.min(e.garden+1,12)
  if(s.pathId&&l.species==='fungus')gardenDelivery(s,l,trip,a)
}

// Older workers and migrants retain their own climate preference. Apply
// the difference to the family baseline in whole percentage points.
function adjustment(a,habitat,current){
  const older=a.career?.inherited
  return older&&!a.visiting?cost(older.climate,habitat)-current:0
}
export function climateLoad(s,count) {
  const current=s.lineage?.generation?cost(s.lineage.genes.climate,s.habitat):0
  let load=count*current
  for(const a of s.ants||[])if(!a.rival)load+=adjustment(a,s.habitat,current)
  return load/100
}

// An ordinary pickup takes today's plan. A relay keeps the walks
// assigned when it started, even across an edit on the same paused tick.
// A split can add one stop on a segment. Never discard a real turn.
function markedPickup(s,a,f){
  const plan=f?.planned,r=s.satellite
  if(!plan||!(plan.placed>=(f.fell||0)))return false
  if(!r||r.source!==f.id||a.id!==r.inner&&(a.id!==r.outer||r.closing))return true
  const path=plan.path
  if(!path||!r.innerPath?.length||!r.outerPath?.length)return false
  const walk=r.innerPath.concat(r.outerPath.slice(1))
  if(walk.length===path.length+1){
    const i=r.innerPath.length-1,p=walk[i-1],q=walk[i],t=walk[i+1]
    if(!p||!t)return false
    const dx=q.x-p.x,dy=q.y-p.y,ex=t.x-q.x,ey=t.y-q.y
    if(dx*ex+dy*ey<0||Math.abs(dx*ey-dy*ex)>1e-6)return false
    walk.splice(i,1)
  }
  return walk.length===path.length&&walk.every((p,i)=>
    Math.abs(p.x-path[i].x)<1e-7&&Math.abs(p.y-path[i].y)<1e-7)
}

export function traits(s,dt,afterCredit) {
  if(!s.lineage||s.over)return
  const l=s.lineage,e=l.economy
  const current=l.generation?cost(l.genes.climate,s.habitat):0
  let workers=0,nurses=0,guarded=false,delta=0,waiting
  for(const a of s.ants){
    if(a.rival)continue
    workers++
    delta+=adjustment(a,s.habitat,current)
    if(l.species==='fungus'&&workingBed(s,a))nurses++
    if(l.species==='guard'&&a.auto&&a.role==='guard'&&!a.inside&&Math.hypot(a.x-s.home.x,a.y-s.home.y)<110)guarded=true
    if(a.load){
      if(!a.tripRecord || a.tripRecord.source!==a.source) {
        const f=s.foods[a.source]
        a.tripRecord={source:a.source,kind:a.load,before:a.career?.delivered??0,
          marked:markedPickup(s,a,f),covered:false}
        if(s.road){
          // A porter can complete a marked route, but takes the load at
          // the cache. Only the worker at the patch gets a pickup time.
          a.tripRecord.road=s.road.run
          const r=s.satellite
          if(!r||r.inner!==a.id||r.source!==a.source)a.tripRecord.pickup=s.time
        }
        if((s.pathId||s.road)&&l.species==='trail')Object.assign(a.tripRecord,{
          started:s.pathStarted,repeat:a.haul?.source===a.source,placed:f?.planned?.placed
        })
        if(s.pathId==='runners'&&l.species==='seed'&&a.role==='carrier')a.tripRecord.runner=true
      }
      if(s.pathId==='traveling'&&!s.pathEarned)traceEscort(s,a)
      if(l.species==='guard'&&!a.inside&&!a.tripRecord.covered)
        a.tripRecord.covered=s.ants.some(g=>!g.rival&&g.role==='guard'&&g.auto&&
          !g.inside&&g.task==='escort'&&(g.escortId===a.id||coversOthers(s,g))&&Math.hypot(g.x-a.x,g.y-a.y)<110)
    } else if(a.tripRecord){
      if(a.career?.delivered>a.tripRecord.before){
        delivered(s,l,a.tripRecord,a)
        if(a.afterDrop&&a.id===s.player)waiting=a
      }
      delete a.tripRecord
    }
  }
  if(waiting)afterCredit?.(s,waiting)
  const load=(workers*current+delta)/100+woodDues(s)
  if(load)s.energy=clamp(s.energy+dt*load,0,75)
  if(l.species==='seed'){
    if(e.tray)shelfStep(s,dt)
    drawGrain(s,e)
  }
  if(l.species==='guard'&&e.policy==='shelter'&&guarded){
    for(const a of s.ants)if(!a.rival&&(a.inside||Math.hypot(a.x-s.home.x,a.y-s.home.y)<70))
      a.health=Math.min(1,a.health+dt*2/25)
  }
  if(l.species==='fungus'){
    e.beds=1+Math.floor(s.rooms/2)
    nurses=growers(s,nurses)
    if(deepBed(s,dt,nurses))return
    const labor=Math.min(nurses,e.beds)
    if(e.garden&&labor){
      e.progress+=dt*labor/period(s)
      if(e.progress>=1-1e-9){
        e.progress=Math.max(0,e.progress-1)
        e.garden--
        e.harvest++
        harvestTips(s,e.policy)
        if(e.policy==='brood'){const food=fungalFood(s,2);s.protein+=food;e.bonus+=food}
        else {s.sugar+=3;e.bonus+=3}
      }
    }
  }
}

// Field plate in ink and ochre. The medallion identifies the colony's work.
function illustration(l) {
  const {color}=ecology[l.species]
  const motif={
    trail:'<path d="M2 33Q26 -7 47 21T89 17" stroke-dasharray="1 5" stroke-width="4"/><path d="M36 14Q40 35 81 39" stroke-dasharray="1 5" stroke-width="4"/>',
    guard:'<path fill="#512921" d="M8 41Q45 -25 82 41ZM32 40Q46 9 59 40Z"/><path d="M14 29l17-9m-9 12 7-5m37 5-10-8m-23-7 10-5m0 6 9-1m6 17 7 4"/>',
    seed:'<path d="M35 44L53 3"/>'+[0,1,2].map(i=>'<g transform="translate('+(46-4*i)+' '+(14+10*i)+') rotate(22)"><path d="M0 3Q-13 2-10-9Q-1-7 0 3Q11 2 10-10Q1-6 0 3" fill="#986626"/></g>').join(''),
    fungus:'<path d="M8 36Q15 6 65 4Q67 37 8 36M12 34L58 9M32 23l-1-9m5 8 13 3m-27 4 11 2" fill="#406841"/><path d="M65 44l9-14-4-10m2 15 10-3m-9-3-9-3"/><g fill="#fee2a2"><circle cx="70" cy="20" r="4"/><circle cx="82" cy="31" r="4"/><circle cx="64" cy="26" r="4"/></g>'
  }
  return '<svg viewBox="0 0 92 48" aria-hidden="true" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" fill="none">'+motif[l.species]+'</svg>'
}
function harvestReport(s,l) {
  const e=l.economy
  switch(l.species) {
    case 'trail': return e.runs+' marked runs · '+e.bonus+' extra food. Choose Orders → Trail → Set trail, then focus the source.'
    case 'guard': return e.escorts+' escorted deliveries · '+e.bonus+' extra sugar. A Guard must reach the loaded worker before she enters the nest.'
    case 'seed': return (s.mode==='natoma'?(e.damp||0)+' damp loads · only dry land yields grain. ':'')+e.grain+' seeds collected · '+e.reserve+(e.tray?' dry + '+e.tray.n+' on shelf':'')+'/'+granary(s)+' stored. Dig chambers for space or mill the harvest when full.'
    case 'fungus': {
      if(e.deep)return e.harvest+' crops · '+e.garden+(e.garden===1?' spare leaf':' spare leaves')+'. Ordinary crop paused at '+Math.floor(e.progress*100)+'%.'
      const tending=bedWorkers(s)
      return e.harvest+' crops · '+e.garden+(e.garden===1?' leaf':' leaves')+' · '+Math.floor(e.progress*100)+'% grown. '+
        Math.min(growers(s,tending),e.beds)+'/'+e.beds+' beds staffed. A crop takes '+period(s)+'s with one grower. Every two chambers open another bed.'
    }
  }
}

function climateBar(bias) {
  return '<div class="climate-scale"><span>Wet</span><div><i style="left:'+Math.round(50+50*bias)+'%"></i></div><span>Dry</span></div>'
}

function cohortHTML(s){
  const l=s.lineage
  const last=l.history.at(-1)
  if(!last?.futureOnly||last.generation!==l.generation)return ''
  const residents=s.ants.filter(a=>!a.rival&&!a.visiting)
  const young=residents.filter(a=>!a.career?.inherited)
  const brood=s.brood.filter(b=>!b.natal)
  const average=Math.round(100*climateLoad(s,residents.length)/Math.max(1,residents.length))
  const progress=young.length?'Worker '+young[0].number+' emerged under this projection.':
    brood.length?'New brood · '+brood.length+'. Their climate traits affect upkeep at emergence.':
    'Allow about five minutes from egg to adult with prompt feeding.'
  const spaces=eggWindow(s)
  const full=!young.length&&!brood.length&&spaces.full
  const plan=full&&s.rooms<4&&!s.buildTo&&!spaces.working
  return '<p><strong>'+young.length+' of '+residents.length+' workers from new eggs</strong><br>Climate here · '+describe(average)+' for adults · '+describe(cost(l.genes.climate,s.habitat))+' for future workers.<br>'+progress+
    (full?'<br>'+(s.buildTo?'A new chamber is planned.':spaces.tip):'')+'</p>'+
    (plan?'<button data-act="planwork:'+s.habitat+'">Plan next chamber · 1 sugar</button>':'')
}

function splitPreview(s,next,targets){
  if(!targets.length||s.lineage.speciated)return ''
  const other=project({...s,lineage:{...s.lineage,corridor:!next.corridor}})
  const closed=next.corridor?other:next
  if(!closed.speciated)return ''
  const open=next.corridor?next:other
  // Compare best expected climate costs only. Do not consult a future
  // queen's seed, predict her size, or assume a particular colony survives.
  const best=(projection,id)=>{
    const parent={...projection,genes:{climate:projection.climate}}
    return Math.min(...mates.map(m=>cost(offspring(parent,m.bias),id)))
  }
  const pct=x=>(x>0?'+':'')+x+'%'
  const rows=targets.map(n=>n.name+' · '+pct(best(open,n.id))+' vs '+pct(best(closed,n.id))).join('<br>')
  return '<p><strong>One projection from a split if isolated</strong><br>Best expected climate upkeep · gene flow vs isolation<br>'+
    rows+'<br>After the split, only local males are available for founding. An outside mate halves the daughter colony’s flight offset.</p>'
}

function corridorFlights(s,targets){
  const l=s.lineage
  if(l.speciated||!targets.length)return ''
  const row=(n,open,other)=>{
    const lineage={...l,corridor:open}
    const {fit,index}=kinMate({lineage},n.id)
    const mean=offspring(lineage,mates[index].bias)
    const pct=x=>(x>0?'+':'')+x+'%'
    const label=(open?'Open':'Isolated')+' · '+fit.name
    return '<br>'+(open===!localPool(l)?'<strong>'+label+'</strong>':label)+'<br>'+
      pct(fit.upkeep)+' at '+n.name+' · '+pct(cost(mean,other))+' in '+(other==='desert'?'desert':'forest')
  }
  return '<details><summary>Next founding flight · '+(localPool(l)?'local mates only':'open mating')+'</summary>'+
    '<p>Changing gene flow affects the next flight immediately. Independent queens favor low climate upkeep at their destination. Compare those same workers on different ground.</p>'+
    targets.map(n=>{
      const other=climate[place(n.id)]<0?'desert':'forest'
      return '<p><b>'+n.name+'</b>'+row(n,true,other)+row(n,false,other)+'</p>'
    }).join('')+'<p>Expected climate costs only. Chance and body size can change the result. Existing workers keep their traits.</p></details>'
}

function eraHTML(s,targets) {
  const l=s.lineage,next=project(s),blocked=barrier(s)
  const offset=h=>(h.isolation??0)+'%'+(h.season>0?' early':h.season<0?' late':'')
  const option=(id,label,on)=>'<button data-act="lineage:'+id+'" aria-pressed="'+on+'">'+label+'</button>'
  return '<h2>Breeding grounds · '+(l.eras??0)+' projection'+(l.eras===1?'':'s')+'</h2>'+
    '<p>Choose which habitat produces more descendants. In this model wet ground favors rain tolerance and later flights. Dry ground favors heat tolerance and earlier flights.</p>'+
    '<div class="lineage-policies">'+option('canopy','Wet canopy',next.breeding==='canopy')+option('dune','Dry ridge',next.breeding==='dune')+'</div>'+
    (l.speciated?'<p><strong>New species in this model</strong> · This branch flies '+(l.season>0?'earlier':'later')+' than the ancestors. Their flight windows no longer overlap. You can still meet neighbors flying at the same time. Set both nests before granting independence.</p>'+
      '<div class="lineage-policies">'+option('neighbors','Allow neighbor flights',!!l.neighbors)+'</div>':
      '<p>Incoming males slow divergence. Repeated selection in isolation can separate mating seasons. A split closes access to ancestral males. Neighbors may still fly together.</p>'+
      '<div class="lineage-policies">'+option('open','Allow gene flow',next.corridor)+option('close','Isolate',!next.corridor)+'</div>')+
    splitPreview(s,next,targets)+
    corridorFlights(s,targets)+
    '<p>Flight season offset from ancestors · '+offset(l)+' → '+offset(next)+'<br>Next projection here · <strong>'+describe(cost(next.climate,s.habitat))+'</strong> · desert '+describe(cost(next.climate,'desert'))+' · forest '+describe(cost(next.climate,'forest'))+
      (l.species==='seed'?'<br>'+grainTiming(next.climate)+' for future workers.':'')+'</p>'+
    '<button class="primary" data-act="lineage:era" '+(blocked?'disabled':'')+'>Apply '+span+'-generation projection · 4 sugar + 1 protein</button>'+
    (blocked?'<p>'+blocked+'.</p>':'')+
    cohortHTML(s)+
    '<p>No time passes here. Apply the model to future eggs and flights. Adults and existing brood keep their inherited traits. Separate flight seasons can restrict mating. This model uses that threshold for a split, but timing alone cannot establish a new species.</p>'
}

function modelCount(l){
  const projections=(l.eras||0)*span
  if(!projections)return 'Generation '+l.generation
  const changes=l.generation-projections
  return 'Model generation '+l.generation+' · '+projections+' projected + '+changes+' queen change'+(changes===1?'':'s')
}

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function lineageHTML(s,targets=[],history=s.lineage?.history||[]) {
  const l=s.lineage??createLineage('trail',s.seed)
  const model=ecology[l.species], kind=species.find(a=>a.id===l.species)
  const flights=l.history.filter(h=>h.choice).length
  const generations=history.map(h=>{
    if(h.successor)return '<li>Model Gen '+h.generation+' · '+esc(h.name)+' · New queen<span>'+esc(h.queen)+' · '+describe(cost(h.climate,h.habitat))+'</span></li>'
    if(h.breeding)return '<li>Model Gen '+h.generation+' · '+(h.breeding==='canopy'?'Wet canopy':'Dry ridge')+
      (h.split?' · Model split':h.corridor?' · Ancestral males':' · No ancestral males')+
      '<span>'+h.isolation+'% flight offset · '+describe(cost(h.climate,h.habitat))+' · marker '+h.marker.toFixed(2)+'</span></li>'
    const mate=mates.find(m=>m.id===h.choice)
    return '<li>Model Gen '+h.generation+' · '+place(h.habitat)+' · '+(h.local?localNames[mate.id]:mate.name)+
      '<span>'+describe(cost(h.climate,h.habitat))+' · marker '+h.marker.toFixed(2)+'</span></li>'
  })
  const buttons=model.policy.map(([id,name,detail])=>'<button data-act="lineage:'+id+'" aria-pressed="'+(l.economy.policy===id)+'"><b>'+name+'</b><span>'+detail+'</span></button>').join('')
  return '<section class="lineage-pane">'+
    '<div class="lineage-name">'+illustration(l)+'<div><small>'+modelCount(l)+'</small><h2>'+kind.name+'</h2><i>'+model.animal+'</i></div></div>'+
    '<p>'+harvestReport(s,l)+'</p><div class="lineage-policies">'+buttons+'</div>'+
    shelfHTML(s)+harvesterHTML(s)+fungusHTML(s)+
    woodHTML(s)+
    '<h2>Inherited climate preference</h2>'+climateBar(l.genes.climate)+
    '<p>Next generation here · <strong>'+describe(cost(l.genes.climate,s.habitat))+'</strong>. In the desert · '+describe(cost(l.genes.climate,'desert'))+'. In the forest · '+describe(cost(l.genes.climate,'forest'))+'.</p>'+
    familyHTML(s,history)+eraHTML({...s,lineage:l},targets)+
    '<details><summary>Ancestry · '+flights+' founding flight'+(flights===1?'':'s')+'</summary>'+
    '<p>Each founding flight or succession adds one generation. Projections add 250 each. Choose a mate’s population before departure. Offspring inherit an average climate preference with some variation. The marker can drift by chance without affecting survival.</p>'+
    '<ol><li>Oak Hollow · founding queen<span>Marker '+l.origin.toFixed(2)+'</span></li>'+generations.join('')+'</ol>'+
    '<p>Divergence from the founder (climate and neutral marker only) · '+l.divergence+'/100. Shared colony scent · '+l.recognition+'/100. These separate estimates cannot establish a new species.</p></details>'+
    '<details><summary>Field note · '+kind.name+'</summary><p>'+model.note+' Geography is hypothetical. These are comparative models, with a shared opening and compressed founding.</p>'+
    '<a target="_blank" rel="noopener noreferrer" href="'+model.source+'">'+model.reference+' ↗</a></details></section>'
}
