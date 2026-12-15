// node tests/frontier-balance.js [seed count]. Matched, fresh shared worlds.
// Only the test colony's choices change. Server AI, real routes, income,
// vulnerable sites, combat, seasons and the 15 second clock are unmodified.
import { advance, apply, createRegion, register } from '../server/region.js'
import assert from 'node:assert/strict'

const seeds=Array.from({length:Number(process.argv[2]??7)},(_,i)=>42+10*i)
assert.ok(seeds.length>0)
const sites=[6,7,4,13,33,54,78,126,174,186]
const plans=['Guard','Root','Rival AI','Cautious','Seasonal','Seasonal + Root','Outpost','Outpost + Root']

// A candidate standing order. Only public information and normal commands.
// Cover a pressured neighbor before settling. Keep five guards and the
// emergency reserve. Avoid racing a rival already heading to the same site.
function decide(w,p,owned,seasonal) {
  if(p.stock<17) return
  const threatened=new Set(w.routes.filter(r=>r.owner!==p.id).map(r=>r.to))
  const wild=w.nodes.filter(n=>!n.owner).length
  const options=[]
  for(const from of owned) {
    if(from.guard<10 || from.siegeUntil>w.tick || threatened.has(from.id)) continue
    for(const id of from.links) {
      const to=w.nodes[id-1]
      if(to.owner===p.id) {
        if(to.guard<=7 && (to.siegeUntil>w.tick || threatened.has(id)))
          options.push({type:'supply',from:from.id,to:id,score:30-to.guard})
        continue
      }
      if(to.owner || wild<2 || threatened.has(id) || w.routes.some(r=>r.to===id)) continue
      const duration=4+Math.ceil(Math.hypot(from.x-to.x,from.y-to.y)/4)+
        (from.region===to.region?0:Math.max(from.region,to.region)>=4?180:60)
      const region=w.regions[to.region]
      const bloom=seasonal && region.id>=4 && (Math.floor((w.tick+duration)/300)+(region.lat<0?1:0))%2===0
      const rivals=to.links.filter(other=>w.nodes[other-1].owner && w.nodes[other-1].owner!==p.id).length
      const score=to.yield+Number(bloom)-2*rivals-duration/120
      if(score>0) options.push({type:'claim',from:from.id,to:id,score})
    }
  }
  const choice=options.sort((a,b)=>b.score-a.score)[0]
  if(choice) apply(w,p,choice)
}

function play(id,seed,plan) {
  const w=createRegion(seed), p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:id})
  if(plan.startsWith('Outpost')) apply(w,p,{type:'outpost',enabled:true})
  const home=w.nodes[id-1]
  if(plan.includes('Root')) {
    for(const step of [4,5,6]) apply(w,p,{type:'scout',to:id,step})
    apply(w,p,{type:'teach',to:id})
  }
  let wiped, lost, firstThreat, at10, at30, peak=1
  for(let tick=15;tick<=1800;tick+=15) {
    // The player is the last agent in the even phase. The server AI can
    // refound in the same tick it loses a nest. Score that as a defeat.
    advance(w,15,plan==='Rival AI'?w.players.length:undefined)
    const owned=w.nodes.filter(n=>n.owner===p.id)
    if(home.owner!==p.id) lost??=tick
    if(!owned.length || (plan==='Rival AI' && p.chronicle.some(e=>e.startsWith(p.name+' founded at ') && e!==p.name+' founded at '+home.name+'.'))) {
      wiped=tick
      break
    }
    if(w.routes.some(r=>r.owner!==p.id && w.nodes[r.to-1].owner===p.id)) firstThreat??=tick
    peak=Math.max(peak,owned.length)
    if(tick===600) at10=owned.length
    if(tick===1800) at30=owned.length
    if(tick%60===0 && (plan==='Cautious'||plan.startsWith('Seasonal')))
      decide(w,p,owned,plan.startsWith('Seasonal'))
  }
  return {plan,seed,id,site:home.name,lost,wiped,firstThreat,peak,at10,at30}
}

function summary(rows) {
  const count=fn=>rows.filter(fn).length
  return {runs:rows.length,quiet5:count(r=>!(r.firstThreat<=300)),lost5:count(r=>r.wiped<=300),
    held10:count(r=>r.at10),held30:count(r=>r.at30),home30:count(r=>!r.lost),
    grew:count(r=>r.peak>1),multi30:count(r=>r.at30>1)}
}

const runs=[]
for(const id of sites) for(const seed of seeds) for(const plan of plans) runs.push(play(id,seed,plan))
console.table(plans.map(plan=>({plan,...summary(runs.filter(r=>r.plan===plan))})))
console.table(sites.map(id=>{
  const rows=runs.filter(r=>r.id===id)
  const totals=plan=>summary(rows.filter(r=>r.plan===plan))
  return {site:rows[0].site,quiet5:totals('Guard').quiet5,lost5:totals('Guard').lost5,
    ...Object.fromEntries(plans.map(plan=>[plan,totals(plan).held10]))}
}))
console.log('Site columns count colonies present at 10 minutes. quiet5 counts no incoming in five minutes.')
