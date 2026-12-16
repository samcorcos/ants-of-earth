// node tests/campaign-run.js [trail|guard|seed|fungus] [--seed 42] [--at seconds [--legacy-start]] [--save file.json] [--qualified|--alternate] [--isolate] [--verbose]
// --at stops at a whole second after expansion starts, before issuing the next orders.
// --legacy-start with --at replays the old Oak-only selection orders for earlier scenario fixtures.
// --hold-creek leaves the junction for a kin race. Use with --at 1450.
// --qualified stops after every habitat succeeds, ready for a player to pick the ending.
// --isolate closes gene flow at Oak Hollow and maintains selection for five eras.
// Start with the earned colony available in Restart. All changes after setup
// come from the same commands and 30 Hz simulation steps used by the client.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {mature} from './mature.js'
import {advance, blocked, campaign, launch, mission, order, ours, site, visit, workers} from '../src/campaign.js'
import {command, step} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {bloomPair,mismatch} from '../src/culture.js'
import {coolSeconds} from '../src/seed-rescue.js'
import {endingOrder} from '../src/endings.js'
import {recordHistory} from '../src/history.js'
import {cost, lineageOrder} from '../src/lineage.js'

const {values, positionals} = parseArgs({
  allowPositionals:true, options:{
    save:{type:'string'}, at:{type:'string'}, verbose:{type:'boolean'}, qualified:{type:'boolean'},
    'legacy-start':{type:'boolean'},'hold-creek':{type:'boolean'},alternate:{type:'boolean'}, isolate:{type:'boolean'},seed:{type:'string',default:'42'}
  }
})
assert.ok(!values.qualified || !values.alternate,'Pick either --qualified or --alternate')
const at=values.at===undefined?null:Number(values.at)
assert.ok(at===null||Number.isInteger(at)&&at>=0&&at<=3600,'Use --at with whole seconds from 0 to 3600')
assert.ok(!values['legacy-start']||at!==null,'Use --legacy-start with --at to reproduce a checkpoint')
const species = positionals[0] ?? 'trail'
const seed=Number(values.seed)
assert.ok(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'Use a valid unsigned 32-bit seed')
const w = campaign(mature(seed).s, species)
assert.equal(w.species, species, 'Choose trail, guard, seed or fungus')
const start = w.tick
const elapsed = () => (w.tick-start)/30
const pending = (kind,to) => w.trips.some(t => t.kind===kind && t.to===to)
const summary = () => ours(w).map(n => {
  const label = n.id + (n.sim.ecology?.success ? '*' : '')
  return [label,workers(n.sim),n.sim.sugar,n.sim.protein].join('/')
}).join(' ')

// Visit a colony only to issue an order. Leave one chamber to build and
// stockpile for future flights once a second worker can help feed the brood.
function manage({sim:s,id}){
  const count = workers(s)
  const here = () => assert.ok(visit(w,id))
  if(count>=2 && s.reserve!==32){
    here()
    order(w,'reserve',id)
  }
  if(!s.rooms && !s.buildTo){
    here()
    order(w,'plan',id)
  }
  if(species==='trail' && !w.achieved.legacy){
    for(const f of s.foods){
      if(!f.seen || !f.amount || f.planned)continue
      here()
      command(s,{type:'trail',id:f.id,points:[]})
    }
  }
  const role = {guard:'guard', fungus:'nurse'}[species]
  if(role && count>=4 && !s.ants.some(a => !a.rival && a.role===role)){
    const worker = s.ants.find(a => !a.rival && a.id!==s.player && !a.load && a.role==='general')
    if(worker){
      here()
      command(s,{type:'role',role,id:worker.id})
    }
  }
  // Give the dry branch time to raise a local worker alongside the wet
  // garden. With all beds full, excavate room for the next generation.
  if(!values['legacy-start'] && id==='house' && !w.achieved.adapt && count>=6){
    if(!s.lineage.eras && s.sugar>=12 && s.protein>=3){
      here()
      lineageOrder(s,'close')
      lineageOrder(s,'dune')
      const result=lineageOrder(s,'era')
      console.log(elapsed(), 'Pantry Lane', result)
    }
    if(s.lineage.eras && count>=s.capacity && s.rooms<4 && !s.buildTo){
      here()
      order(w,'plan',id)
    }
  }
  if((values.isolate||values['legacy-start']) && id==='home' && elapsed()>=200 &&
     s.lineage.eras<(values.isolate?5:2) && s.sugar>=16 && s.protein>=3){
    here()
    if(values.isolate && s.lineage.corridor)lineageOrder(s,'close')
    lineageOrder(s,'canopy')
    lineageOrder(s,'era')
  }

  const e = s.ecology
  if(!e)return
  function habitat(action){
    here()
    assert.ok(ecologyOrder(s,action))
  }
  if(['garden','house','forest'].includes(id) && !e.policy)habitat('policy')
  if(id==='house' && e.exposure>=44 && !e.swept && !e.success && s.sugar>=2)habitat('hide')
  if(id==='creek' && !e.secured && e.age%150>=75 && e.phase!=='Flood' && s.sugar>=2)habitat('levee')
  if(id==='coast' && !e.success && count>=2){
    if(!e.secured && e.phase!=='High tide' && s.sugar>=3)habitat('wall')
    const beach = s.foods[2]
    if(beach.seen && beach.amount && s.focus!==beach.id){
      here()
      command(s,{type:'assign',id:beach.id})
    }
  }else if(id==='coast' && s.focus!==-1){
    here()
    command(s,{type:'assign',id:-1})
  }
}

function expand(from,to,index){
  const source = site(w,from), target = site(w,to)
  if(source.owner!=='us' || target.owner==='us' || pending('found',to))return
  if(target.owner==='red'){
    if(!pending('raid',to) && workers(source.sim)>=4 && source.sim.sugar>=5){
      visit(w,from)
      order(w,'raid',to)
    }
  }else if(!blocked({...w,active:from},target)){
    visit(w,from)
    launch(w,to,index)
  }
}

function play(){
  for(const n of ours(w))manage(n)
  // Secure jam first. Retake the garden from Red and use the first mature
  // daughter to settle the creek. Select mates for each distant climate.
  expand('home','house',0)
  expand('home','garden',1)
  if(!values['hold-creek']){
    expand('house','creek',1)
    expand('garden','creek',1)
  }
  expand('creek','desert',0)
  expand('creek','forest',1)
  expand('creek','coast',2)

  // A rich daughter can rescue the home nest after the founding expense.
  for(const n of ours(w)){
    if(n.sim.sugar>=7 || pending('supply',n.id))continue
    const donor = ours(w).filter(a => a.sim.sugar>=20).sort((a,b) => b.sim.sugar-a.sim.sugar)[0]
    if(donor && visit(w,donor.id))order(w,'supply',n.id)
  }
}

function ready(){
  return w.qualified && ours(w).length===7 && ours(w).every(n => n.id==='home' || n.sim.ecology.success)
}

function complete(){
  return ready() && (values.qualified || w.won)
}

const choice = values.alternate
  ? {trail:'roads',guard:'escort',seed:'sow',fungus:'graft'}[species]
  : {trail:'relay',guard:'guard',seed:'mill',fungus:'garden'}[species]
let started
function finish(){
  // Wait for ordinary supplies to clear before closing a bank for repairs.
  if(choice==='relay'&&w.trips.some(t=>t.kind==='supply'))return
  if(choice==='guard'){
    const s=site(w,'desert')?.sim
    if(!s||s.sugar<4)return
    if(!s.ants.some(a=>a.role==='guard'&&a.auto&&!a.rival&&!a.load)){
      const a=s.ants.find(a=>!a.rival&&!a.load&&a.role==='general')
      if(!a)return
      visit(w,'desert')
      command(s,{type:'role',role:'guard',id:a.id})
    }
  }
  if(choice==='escort'){
    for(const id of ['garden','house','creek']){
      visit(w,id)
      const s=site(w).sim
      lineageOrder(s,'shelter')
      // The pantry has a full reserve. Use quiet time to escort jam
      // before the household starts moving through the kitchen again.
      if(id==='house'&&s.foods[0].seen&&s.foods[0].amount)command(s,{type:'assign',id:0})
    }
  }
  // Start with two separate routes. The third worker can learn the
  // first route from a returning carrier and take over on a later trip.
  const crews=[]
  if(choice==='roads'){
    for(const id of ['garden','house','home','creek']){
      const s=site(w,id).sim
      // Two trips by each of two workers plus a margin for competitors.
      // Above that stock, favor the shorter return. A distant windfall
      // can leave no time for another sister to learn the route.
      const distance=f=>Math.hypot(f.x-s.home.x,f.y-s.home.y)
      const sources=s.foods.filter(f=>f.seen&&f.amount>=3&&!f.heavy&&!(f.alarm>s.time))
        .sort((a,b)=>Math.min(8,b.amount)-Math.min(8,a.amount)||distance(a)-distance(b))
      const team=s.ants.filter(a=>!a.rival&&!a.visiting&&!a.load&&!a.haul&&!a.errand&&
        a.health>=.8&&['idle','move','scout','forage'].includes(a.task))
      if(sources.length<2||team.length<3)continue
      crews.push({id,sources,team})
      if(crews.length===2)break
    }
    if(crews.length<2)return
  }
  let trial=choice
  if(choice==='sow'){
    // Choose cool, well staffed nests with enough fruit for four short trips.
    const options=[]
    for(const {id,sim:s} of ours(w)){
      if(s.lineage.economy.reserve<4||workers(s)<4)continue
      const distance=f=>Math.hypot(f.x-s.home.x,f.y-s.home.y)
      const fruit=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount>=4&&!(f.alarm>s.time))
        .sort((a,b)=>distance(a)-distance(b))[0]
      if(fruit)options.push({id,fruit:fruit.id,cool:coolSeconds(s),distance:distance(fruit)})
    }
    const pair=options.sort((a,b)=>b.cool-a.cool||a.distance-b.distance).slice(0,2)
    if(pair.length<2||pair[1].cool<75)return
    for(const {id,fruit} of pair){
      assert.ok(visit(w,id))
      command(site(w).sim,{type:'assign',id:fruit})
    }
    endingOrder(w,'store-'+pair[0].id)
    trial='sow-'+pair[0].id+'-'+pair[1].id
  }
  if(choice==='garden'){
    const pair=bloomPair(w)
    if(pair.length!==2||pair.some(n=>n.sim.lineage.economy.garden<3))return
    for(const n of pair){
      visit(w,n.id)
      const s=n.sim, team=s.ants.filter(a=>!a.rival)
      let needed=(mismatch(s,'dry')?2:1)-team.filter(a=>a.auto&&a.role==='nurse').length
      for(const a of team){
        if(needed<=0)break
        if(a.role==='nurse'&&a.auto)continue
        command(s,{type:'role',role:'nurse',id:a.id})
        if(a.auto&&a.role==='nurse')needed--
      }
      if(needed)return
    }
  }
  const result = endingOrder(w,trial)
  assert.equal(w.finale?.status,'running',String(result))
  started = elapsed()
  console.log(started, 'Started', trial)
  if(choice==='guard'){
    endingOrder(w,'watch-1')
    endingOrder(w,'watch-harvest')
  }
  if(choice==='mill'){
    endingOrder(w,'tray-home-3')
    endingOrder(w,'tray-house-3')
    endingOrder(w,'tray-creek-3')
  }
  if(choice==='relay'){
    // Use the open approach for one crew. Staging the other load at the
    // creek keeps the second convoy off that busy approach.
    const {via,endpoints}=w.finale.relay
    for(const [from,to] of [[via,endpoints[0].id],['creek',endpoints[1].id]]){
      assert.ok(visit(w,from))
      order(w,'supply',to)
      assert.ok(pending('supply',to))
    }
  }else if(choice==='roads'){
    for(const {id,sources:[a,b],team} of crews){
      assert.ok(visit(w,id))
      const s=site(w).sim
      for(const [i,f] of [a,b,a].entries()){
        command(s,{type:'switch',id:team[i].id})
        if(!f.planned)command(s,{type:'trail',id:f.id,points:[]})
        command(s,{type:'repeat',id:f.id})
        assert.equal(team[i].haul?.source,f.id)
      }
    }
  }
}

for(let i=0; i<3600 && ours(w).length && !complete(); i++){
  if(at!==null&&elapsed()>=at)break
  if(i%5===0)play()
  const adapted=w.achieved.adapt
  if(ready() && !w.finale && !values.qualified)finish()
  if(choice==='graft' && started!==undefined){
    const donor = {0:'home',40:'garden',80:'house'}[elapsed()-started]
    if(donor)endingOrder(w,'cut-'+donor)
  }
  if(w.finale?.status==='failed')assert.fail(JSON.stringify(w.finale))
  if(values.verbose && i%100===0)console.log(i, summary())
  for(let j=0;j<30;j++){
    const s = site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
  if(!adapted&&w.achieved.adapt)console.log(elapsed(),mission(w).find(([id])=>id==='adapt')[1])
}
if(at!==null)assert.equal(elapsed(),at,'The campaign ended before this checkpoint')
for(const event of w.log){
  if(values.verbose || event.text.includes('First worker') || event.text.includes('Campaign complete')){
    console.log(Math.round(event.time)-start/30, event.text)
  }
}
console.log(species,elapsed()+'s',w.finale?.status || (complete()?'qualified':'checkpoint'),mission(w).find(([id]) => id==='legacy')[1],w.deliveries+' convoys')
if(w.won)console.log(w.finale.title, w.finale.record)
const oak = site(w,'home').sim.lineage
const split = ours(w).filter(n => n.sim.lineage.speciated).map(n => n.name)
console.log('Oak Hollow',oak.eras,'eras',oak.isolation+'% isolation. Speciated nests',split.join(', ') || 'none')
const upkeep = habitat => cost(oak.genes.climate,habitat)
console.log('Projected upkeep change for this lineage', ['home','forest','desert'].map(id => id+' '+upkeep(id)+'%').join(', '))
if(values.isolate&&complete()){
  assert.ok(oak.speciated && oak.history.some(h => h.split),'Expected a recorded split at Oak Hollow')
  assert.ok(upkeep('forest')<0 && upkeep('desert')>0,'Wet specialization must carry a cost in the desert')
}
console.log('Site*/workers/sugar/protein (* habitat solved)',summary())
if(values.save){
  const s = site(w).sim
  const nodes = w.nodes.map(n => n.id===w.active ? {...n,sim:undefined} : n)
  writeFileSync(values.save,JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true,pendingFood:null}))
}
if(at===null&&!complete())console.log('Unmet',mission(w).filter(([id]) => !w.achieved[id]))
if(at===null)assert.ok(complete(),'Earn all missions with all seven sites alive and all six habitat challenges complete')
