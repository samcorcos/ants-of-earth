import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step,command} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {shelfOrder,shelfStep,eatSprout,shelfHTML,rationStatus} from '../src/storeroom.js'
import {pathDelivery,stepPath,describePath} from '../src/seed-path.js'
import {relocate,settle} from '../src/migration.js'
import {endingOrder,endingStep} from '../src/endings.js'

function pair(id){
  const nodes=['home','garden'].map((key,i)=>{
    const s=createGame(42+i)
    Object.assign(s,{habitat:key,rooms:1,sugar:12,pathId:id,pathStarted:0,lineage:createLineage('seed',42+i)})
    s.lineage.economy.reserve=6
    worker(s)
    return {id:key,name:i?'Garden':'Oak',sim:s,owner:'us'}
  })
  return {species:'seed',nodes,time:42,path:{id,started:0},trips:[]}
}
const reload=x=>JSON.parse(JSON.stringify(x))
const first=s=>s.ants.find(a=>!a.rival)
const staff=a=>Object.assign(a,{role:'nurse',auto:true,inside:true})
const collect=(s,a,id=0,runner=true)=>pathDelivery(s,s.lineage,{runner,source:id,kind:s.foods[id].kind},a)

test('an attended shelf needs eight continuous seconds and the same nurse for a real meal',()=>{
  const w=pair('keepers')
  for(const n of w.nodes){
    const s=n.sim,a=staff(first(s)),b=s.ants.at(-1)
    shelfOrder(s,'shelf-3')
    shelfStep(s,18)
    a.inside=false
    staff(b)
    shelfStep(s,6)
    eatSprout(s)
    assert.equal(s.lineage.economy.keptBy,undefined)
    shelfStep(s,60)
    shelfOrder(s,'shelf-3')
    shelfStep(s,24)
    b.auto=false
    staff(a)
    eatSprout(s)
    assert.equal(s.lineage.economy.keptBy,undefined)
    b.auto=true
    eatSprout(s)
    assert.equal(s.lineage.economy.keptBy.number,b.number)
    if(n.id==='home'){
      stepPath(w,w.path)
      assert.equal(w.path.completed,undefined)
    }
  }
  const saved=reload(w)
  stepPath(saved,saved.path)
  assert.equal(saved.path.completed,w.time)
  assert.match(describePath(saved,saved.path),/Oak #2 and Garden #2/)
})

test('paying for a Nurse changes a drought shelf from 160s to 80s only while staffed',()=>{
  const s=pair('keepers').nodes[0].sim
  s.climate={event:'drought'}
  staff(first(s))
  const regular=reload(s)
  s.pathEarned=true
  assert.match(shelfHTML(s),/6 seeds · 3 sugar · ~80s/)
  for(const yard of [regular,s])shelfOrder(yard,'shelf-6')
  assert.deepEqual([regular.sugar,s.sugar],[10,9])
  const away=reload(s)
  first(away).inside=false
  for(const yard of [regular,s,away])shelfStep(yard,80)
  assert.ok(s.lineage.economy.tray.ripe)
  assert.equal(away.lineage.economy.tray.age,regular.lineage.economy.tray.age)
  shelfStep(regular,40)
  assert.ok(!regular.lineage.economy.tray.ripe)
  shelfStep(regular,40)
  assert.ok(regular.lineage.economy.tray.ripe)
  assert.equal(s.lineage.economy.tray.left,12)
})

test('one trained worker must actually move and deliver again across a reload',()=>{
  const w=pair('runners'),[home,dest]=w.nodes,s=home.sim
  const a=s.ants.at(-1)
  a.role='carrier'
  collect(s,a)
  collect(s,a)
  collect(s,a,1,false)
  s.heat=.4
  collect(s,a,1)
  assert.ok(!a.career.runner.qualified)
  s.heat=0
  collect(s,a,1)
  assert.ok(a.career.runner.qualified)
  const trip=relocate(home,dest,1,a.id)
  w.trips.push({...trip,kind:'move',duration:40})
  assert.match(describePath(w,w.path),/traveling/)
  const saved=reload(w),[from,to]=saved.nodes
  settle(from,to,saved.trips.pop())
  const moved=to.sim.ants.at(-1)
  const other=first(to.sim)
  other.role='carrier'
  collect(to.sim,other)
  stepPath(saved,saved.path)
  assert.equal(saved.path.completed,undefined)
  collect(to.sim,moved)
  stepPath(saved,saved.path)
  assert.equal(saved.path.completed,w.time)
  assert.match(saved.path.story,/Oak #2 delivered at Garden as #3/)
})

test('the extra seed requires cool dry fruit, granary space and spendable sugar',()=>{
  const s=pair('runners').nodes[0].sim,a=first(s),e=s.lineage.economy
  s.pathEarned=true
  a.role='carrier'
  s.sugar=6
  collect(s,a)
  s.sugar=7
  collect(s,a,1)
  s.mode='natoma'
  collect(s,a,3)
  s.mode='oak'
  s.heat=.4
  collect(s,a)
  s.heat=0
  e.tray={n:6}
  collect(s,a)
  assert.deepEqual([s.sugar,e.grain,e.reserve],[7,0,6])
  delete e.tray
  collect(s,a)
  assert.deepEqual([s.sugar,e.grain,e.reserve],[6,1,7])
})

test('abandoning a practice invalidates an old shelf and a runner’s first patch',()=>{
  const w=pair('keepers'),s=w.nodes[0].sim,a=staff(first(s))
  shelfOrder(s,'shelf-3')
  shelfStep(s,20)
  s.pathStarted++
  shelfStep(s,4)
  eatSprout(s)
  assert.equal(s.lineage.economy.keptBy,undefined)
  s.pathId='runners'
  a.role='carrier'
  collect(s,a)
  s.pathStarted++
  collect(s,a,1)
  assert.ok(!a.career.runner.qualified)
})

test('during drought a paid six-seed shelf can still feed the trial before the deadline',()=>{
  const initial=pair('keepers')
  Object.assign(initial,{tick:0,qualified:true,active:'home',log:[]})
  initial.nodes.push({id:'desert',owner:'wild'})
  for(const n of initial.nodes.slice(0,2)){
    const s=n.sim
    Object.assign(s,{rooms:4,capacity:16,brood:[],sugar:32,climate:{event:'drought'}})
    while(s.issued<16)worker(s)
    for(const a of s.ants)if(!a.rival)a.auto=false
    staff(first(s))
  }
  for(const trained of [false,true]){
    const w=reload(initial),crews=w.nodes.slice(0,2)
    for(const n of crews)n.sim.pathEarned=trained
    endingOrder(w,'mill')
    endingOrder(w,'tray-home-6')
    endingOrder(w,'tray-garden-3')
    for(;w.tick<120*30&&!w.won;){
      w.tick++
      for(const n of crews){
        step(n.sim)
        traits(n.sim,1/30)
      }
      if(w.tick%30===0)endingStep(w)
    }
    assert.equal(w.finale.status,trained?'won':'failed')
    assert.equal(rationStatus(w).total,trained?14:6)
  }
})

test('three cool fruit trips at two nests meet the sowing target only for trained Carriers',()=>{
  const initial=pair('runners')
  Object.assign(initial,{tick:0,qualified:true,active:'home',log:[]})
  for(const n of initial.nodes){
    const s=n.sim
    s.foods[0].seen=true
    for(const a of s.ants)if(!a.rival)a.auto=false
  }
  for(const trained of [false,true]){
    const w=reload(initial)
    endingOrder(w,'sow')
    for(const n of w.nodes){
      n.sim.pathEarned=trained
      command(n.sim,{type:'role',id:n.sim.player,role:'carrier'})
      command(n.sim,{type:'food',id:0})
    }
    const home=w.nodes[0].sim
    for(;w.tick<120*30&&!w.won;){
      w.tick++
      for(const n of w.nodes){
        step(n.sim)
        traits(n.sim,1/30)
      }
      if(w.tick===60*30)command(home,{type:'food',id:0})
      if(w.tick%30===0)endingStep(w)
    }
    assert.equal(w.nodes.reduce((sum,n)=>sum+n.sim.stats.delivered,0),3)
    assert.equal(w.nodes.reduce((sum,n)=>sum+n.sim.lineage.economy.grain,0),trained?6:3)
    assert.equal(w.finale.status,trained?'won':'failed')
  }
})
