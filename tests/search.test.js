import {test} from 'node:test'
import assert from 'node:assert/strict'
import {searchOrder,searchTarget,searchHTML} from '../src/search.js'
import {createGame,step,command,worker} from '../src/sim.js'
import {createLineage,inherit} from '../src/lineage.js'

// Isolate the cost of checking a previously profitable direction. Both
// possible windfalls are well beyond scent range from the gate.
function trained(seed=42){
  const s=createGame(seed)
  s.ants=s.ants.filter(a=>!a.rival)
  s.rival.brood=[]
  s.brood=[]
  s.capacity=2
  s.protein=10
  s.sugar=6
  for(const f of s.foods)f.amount=0
  Object.assign(s.foods[0],{x:1580,y:1200,amount:3,seen:true})
  for(let n=1;n<=3;n++){
    command(s,{type:'food',id:0})
    for(let i=0;i<60*30&&s.stats.delivered<n;i++)step(s)
    assert.equal(s.stats.delivered,n)
  }
  s.reserve=32
  return s
}
function find(state,mode,x){
  const s=structuredClone(state)
  Object.assign(s.foods[3],{x,y:1200,amount:15,seen:false})
  searchOrder(s,mode)
  command(s,{type:'auto'})
  for(let i=0;i<300*30;i++){
    step(s)
    if(s.stats.delivered>3)return Math.round(s.time-state.time)
  }
  return 301
}

test('repeat deliveries teach a bearing. Moving the next fruit reverses the payoff',t=>{
  const s=trained()
  assert.ok(s.searchBook.sugar[0].strength>2)
  for(const x of [2900,220]){
    const classic=find(s,'classic',x),fan=find(s,'fan',x),retrace=find(s,'return',x)
    t.diagnostic('Fruit x='+x+' · Roam '+classic+'s · Fan out '+fan+'s · Retrace '+retrace+'s (301 = missed cutoff)')
    assert.ok(x>1150?retrace+100<fan:fan+60<retrace)
  }
  const other=trained(159)
  assert.ok(find(other,'classic',220)<find(other,'fan',220))
})

test('a new queen inherits a search tendency but no local orders or harvest record',()=>{
  const s=trained()
  s.lineage=createLineage()
  s.lineage.search='return'
  searchOrder(s,'fan')
  assert.match(searchHTML(s),/Search · Fan out/)
  const colony=createGame(18)
  colony.lineage=inherit(s.lineage,'creek','shade',18)
  assert.equal(colony.lineage.search,'return')
  assert.match(searchHTML(colony),/Search · Retrace/)
  assert.equal(colony.searchBook,undefined)
  assert.equal(colony.searchPolicy,undefined)
  searchOrder(s,'inherit')
  assert.match(searchHTML(s),/favor east/)
  s.time+=1800
  assert.match(searchHTML(s),/No strong fruit bearing/)
})

test('workers cannot smell distant supplies, inspect their stock or prefer a hidden windfall',()=>{
  const s=createGame(42),a=s.ants[0]
  a.auto=true
  searchOrder(s,'fan')
  for(const f of s.foods)f.amount=0
  const empty=searchTarget(s,a)
  const far=s.foods[6]
  Object.defineProperty(far,'amount',{get(){throw Error('Remote food read')}})
  assert.deepEqual(searchTarget(s,a),empty)
  const fruit=s.foods[0]
  fruit.amount=1
  const nearby=searchTarget(s,a)
  assert.deepEqual(nearby.point,{x:fruit.x,y:fruit.y})
  fruit.amount=100
  assert.deepEqual(searchTarget(s,a),nearby)
})

test('fan out reserves distinct areas while a personal order and a guard stay on task',()=>{
  const s=createGame(42)
  const scout=worker(s),second=worker(s),guard=worker(s)
  for(const f of s.foods)f.amount=0
  command(s,{type:'move',x:900,y:1220})
  for(const ant of [scout,second,guard])command(s,{type:'role',id:ant.id,role:ant===guard?'guard':'scout'})
  searchOrder(s,'fan')
  step(s)
  assert.notDeepEqual(scout.target,second.target)
  assert.equal(guard.role,'guard')
  assert.notEqual(guard.task,'scout')
  assert.equal(s.ants[0].task,'move')
  assert.equal(searchTarget(s,s.ants[0]),undefined)
  assert.equal(searchTarget(s,s.ants[1]),undefined)
  const copy=JSON.parse(JSON.stringify(s))
  for(let i=0;i<1800;i++){
    step(s)
    step(copy)
  }
  assert.deepEqual(copy.ants.map(a=>a.target),s.ants.map(a=>a.target))
})

test('the opening is unchanged until a strategy is selected',()=>{
  const s=createGame()
  assert.equal(searchHTML(s),'')
  assert.equal(searchTarget(s,worker(s)),undefined)
  const fruit=s.foods[0]
  fruit.seen=true
  command(s,{type:'food',id:0})
  for(let i=0;i<180;i++)step(s)
  assert.equal(s.ants[0].load,'sugar')
  assert.equal(s.searchBook,undefined)
})
