// node tests/late-arrival.js [seed count] [--details]
// Two simulated hours after arrival. The server keeps all native AI.
// Each branch starts before the same initial choice. Only scouted orders
// delegate the landing itself. Rival scripts use the public field and their own worker.
import {createRegion,register,apply,snapshot,advance} from '../server/region.js'
import {ordinary,spot} from '../server/habitat.js'
import {grounds} from '../server/field.js'
import assert from 'node:assert/strict'
const policy={
  flight:{scouted:true},supplied:{scouted:true,root:true,nurse:true,food:0,reserve:true},
  root:{root:true},rootNurse:{root:true,nurse:true},all:{root:true,nurse:true,food:0,reserve:true},
  hold:{},seed:{food:1},fruit:{food:0},reserve:{food:0,reserve:true},
  scout:{food:0,adapt:true},nurse:{nurse:true},patrol:{nurse:true,food:0,reserve:true},
  expand:{outpost:true},both:{outpost:true,food:0}
}
const entrants=Number(process.argv.slice(2).find(v=>!v.startsWith('--'))??4)
assert.ok(Number.isInteger(entrants)&&entrants>0)
const delays=[0,1800]
const choices=delay=>Object.keys(policy).filter(id=>delay||!policy[id].scouted)
const scenarios=[]
function join(w){
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  return p
}
function start(w,p,id,plan){
  apply(w,p,{type:'found',to:id,scouted:!!plan.scouted})
  const post=w.nodes.find(n=>n.owner===p.id)
  id=post.id
  if(plan.root){
    for(const step of [4,5,6])apply(w,p,{type:'scout',to:id,step})
    apply(w,p,{type:'teach',to:id})
  }
  if(plan.outpost)apply(w,p,{type:'outpost',enabled:true})
  return {p,id,post,plan,born:w.tick}
}
// Only steer a post with its own public field. A turn uses the same safe
// preview the player sees. The worker keeps trying until she can teach.
function train(w,row){
  const {p,id,post,plan}=row
  if(post.owner!==p.id)return
  if(plan.nurse&&!row.spent&&post.readyAt<=w.tick&&p.stock>=12){
    apply(w,p,{type:'duty',to:id,action:'start'})
    row.spent=true
  }
  if(plan.food==null||!ordinary(post))return
  if(plan.reserve&&p.skill?.roads?.from===id&&!p.job){
    apply(w,p,{type:'practice',job:'roads',from:id})
    row.practiced=true
  }
  if(row.taught||w.tick-row.born>180)return
  const f=grounds(w,p,[post],post.region)[0],i=f.sites.indexOf(id)
  const a=f.workers[i],order={type:'forage',to:id,ground:f.id}
  if(a?.away&&(a.leg||a.returning))return
  if(a?.route.length&&!a.away){
    apply(w,p,{...order,action:'teach'})
    apply(w,p,{...order,action:'duty',enabled:true})
    row.taught=true
    return
  }
  if(!a?.away&&post.guard<2)return
  // On a lost race, switch to the nearest seed. A scout can anticipate
  // one harvest using the visible timer instead of waiting at the gate.
  if(plan.adapt&&a?.report?.includes('got there first'))row.switch=true
  const target=plan.food||row.switch?i%2+1:0
  if(!a?.away&&f.crops[target].ready>w.tick+(plan.adapt?4:0))return
  const aim=!a?.away&&!target&&f.steps[i]||f.crops[target]
  apply(w,p,{...order,action:'move',x:aim.x,y:aim.y})
}
function opening(seed,delay){
  const w=createRegion(seed)
  const rivals=[13,14,17,18].map((id,i)=>start(w,join(w),id,[policy.both,policy.expand,policy.seed,policy.patrol][i]))
  for(let t=0;t<delay;){
    for(const row of rivals)train(w,row)
    const dt=t<180?3:15
    advance(w,dt)
    t+=dt
  }
  const p=join(w)
  const landing=snapshot(w,p,'home').me.landing
  const fresh=delay===0
  const to=fresh?21:landing?.id??w.nodes.find(n=>!n.owner&&ordinary(n))?.id
  assert.ok(to&&!w.nodes[to-1].owner)
  return {w,p,rivals,to,suggested:!!landing}
}
function play(base,key){
  const {w,p,rivals,to,suggested}=structuredClone(base)
  const birth=w.tick,plan=policy[key]
  const row=start(w,p,to,plan)
  const {post}=row
  let siteMinutes=0,heldMinutes=0,stock=0,guards=0,first=0,loss=0,earned=0,trips=0,away=0,full=0,competitors=0,opposition=0,previous=new Map()
  const challenge=ordinary(post)?spot(w,post):null
  if(challenge)for(const ant of w.grounds?.[challenge.local.id]?.workers??[])if(ant)previous.set(ant,ant.earned)
  for(let t=0;t<7200;){
    for(const rival of rivals)train(w,rival)
    train(w,row)
    const dt=t<180?3:15
    advance(w,dt)
    t+=dt
    const owned=w.nodes.filter(n=>n.owner===p.id)
    if(!owned.length){loss=t;break}
    if(post.owner!==p.id)first||=t
    if(!first&&challenge){
      const field=w.grounds?.[challenge.local.id]
      const ant=field?.workers[challenge.i]
      if(ant){earned=ant.earned;trips=ant.trips;away+=dt*Number(ant.away)}
      for(const rival of field?.workers??[]){
        if(!rival||rival.owner===p.id)continue
        opposition+=rival.earned-(previous.get(rival)||0)
        previous.set(rival,rival.earned)
      }
      if(field?.workers.some(a=>a&&a.owner!==p.id&&a.away))competitors+=dt
    }
    if(t%60===0){
      heldMinutes++
      siteMinutes+=owned.length
      stock+=p.stock
      guards+=owned.reduce((a,b)=>a+b.guard,0)
      full+=Number(p.stock>=80)
    }
  }
  return {seed:w.seed,delay:birth,plan:key,to,destination:post.id,site:post.name,suggested,
    first:first||loss,loss,heldMinutes,siteMinutes,stock,guards,opposition,earned,trips,away,full,competitors,ordinary:!!challenge,shifted:!!row.switch,taught:+!!row.taught,
    mobilized:+!!row.spent,practiced:+!!row.practiced}
}
for(const delay of delays)for(let i=0;i<entrants;i++){
  const b=opening(42+10*i,delay)
  for(const key of choices(delay))scenarios.push(play(b,key))
}
if(process.argv.includes('--details'))console.log(JSON.stringify(scenarios))
else{
  const rows=[]
  for(const delay of delays)for(const plan of choices(delay)){
    const sample=scenarios.filter(r=>r.delay===delay&&r.plan===plan)
    const total=key=>sample.reduce((x,r)=>x+r[key],0)
    const mean=key=>Math.round(total(key)/sample.length)
    const perMinute=key=>Math.round(total(key)/Math.max(1,total('heldMinutes')))
    rows.push({delay,plan,held:sample.filter(r=>!r.loss).length,kept:sample.filter(r=>!r.first).length,
      minutes:mean('heldMinutes'),sites:mean('siteMinutes'),stock:perMinute('stock'),guards:perMinute('guards'),
      taught:total('taught'),nurses:total('mobilized'),practiced:total('practiced'),credit:mean('earned'),
      trips:mean('trips'),rivalCredit:mean('opposition')})
  }
  console.table(rows)
  if(!process.argv.includes('--quiet'))console.table(scenarios.filter(r=>r.delay&&r.plan==='hold').map(r=>({
    seed:r.seed,site:r.site,landing:r.to,suggested:r.suggested,
    ...Object.fromEntries(scenarios.filter(s=>s.delay&&s.seed===r.seed).map(s=>[s.plan,s.loss||'held']))
  })))
}
