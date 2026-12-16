import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,register,createRegion,snapshot,migrate,RuleError} from '../server/region.js'
import {departure} from '../src/frontier-flight.js'
import {lesson,teachOrder,returnClock} from '../src/first-route.js'

function opening(){
  const w=createRegion(42)
  for(const to of [5,6]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  return w
}
const west=w=>w.players.at(-2)
const east=w=>w.players.at(-1)
const at=(w,t)=>advance(w,t-w.tick)
const policy=(w,policy)=>apply(w,west(w),{type:'policy',policy})
const move=(w,to,x=450,y=205)=>apply(w,to===5?west(w):east(w),{type:'forage',to,action:'move',x,y})
const command=(w,action,params={})=>apply(w,west(w),{type:'forage',to:5,action,...params})
const attack=(w,type)=>apply(w,east(w),{type,from:6,to:5})
function delivered(){
  const w=opening()
  policy(w,'harvest')
  move(w,5)
  at(w,15)
  policy(w,'guard')
  at(w,19)
  return w
}

test('an earned crop trail can be taught with one order before the last departure',()=>{
  for(const choice of ['combined','old','late','quick']){
    const w=delivered()
    at(w,39)
    if(choice==='combined')command(w,'teach',{plan:'crop'})
    else if(choice!=='late'){
      command(w,'teach')
      if(choice==='quick')command(w,'wait',{enabled:true})
    }
    at(w,40)
    if(choice==='late')command(w,'teach',{plan:'crop'})
    move(w,6)
    if(choice==='old')command(w,'wait',{enabled:true})
    at(w,59)
    assert.deepEqual(w.field.workers.map(a=>a.earned),['combined','quick'].includes(choice)?[8,0]:[4,4])
  }
})

test('first pick exposes the gate, a Guard recall can save it or concede the fig to a feint',()=>{
  for(const plan of [undefined,'crop','recall'])for(const situation of ['race','claim','bait']){
    const start=delivered()
    command(start,'teach',{plan})
    at(start,27)
    const w=migrate(JSON.parse(JSON.stringify(start)))
    const visible=snapshot(w,east(w)).field.workers[0]
    assert.equal(!!visible.leg?.wait,!!plan)
    for(const key of ['plan','wait','route','duty'])assert.equal(visible[key],undefined)
    if(situation==='claim'){
      at(w,45)
      attack(w,'claim')
      attack(w,'claim')
      if(plan==='recall'){
        assert.equal(w.field.workers[0].leg.end,53)
        const {field,tick}=snapshot(w,west(w))
        assert.equal(returnClock(field.workers[0],field.gates[0],tick),'Gate in 8s. ')
      }
      at(w,59)
      assert.equal(w.nodes[4].owner,plan==='crop'?east(w).id:west(w).id)
      assert.equal(w.nodes[4].guard,plan==='crop'?1:0)
    }else{
      at(w,31)
      if(situation==='bait')attack(w,'raid')
      at(w,40)
      move(w,6)
      at(w,59)
      const recalled=plan==='recall'&&situation==='bait'
      assert.equal(w.field.workers[0].recalls??0,recalled?1:0)
      assert.deepEqual(w.field.workers.map(a=>a.earned),plan&&!recalled?[8,0]:[4,4])
    }
  }
})

test('an existing attack stops this worker before departure, without fabricating a recall',()=>{
  const w=delivered()
  attack(w,'raid')
  command(w,'teach',{plan:'recall'})
  const a=w.field.workers[0]
  assert.ok(a.auto&&a.duty&&a.wait&&!a.away&&!a.recalls)
})

test('owner, route, policy and crop are determined by the server',()=>{
  const w=opening()
  const forged={plan:'crop',route:[{x:450,y:205}],habit:'watch'}
  assert.throws(()=>command(w,'teach',forged),RuleError)
  move(w,5,140,85)
  at(w,19)
  assert.equal(w.field.workers[0].earned,1)
  assert.throws(()=>command(w,'teach',forged),RuleError)
  command(w,'teach')
  const d=delivered()
  assert.throws(()=>apply(d,east(d),{type:'forage',to:5,action:'teach',plan:'crop'}),RuleError)
  assert.throws(()=>command(d,'teach',{plan:'free'}),RuleError)
  policy(d,'harvest')
  assert.throws(()=>command(d,'teach',{plan:'recall'}),RuleError)
  const a=d.field.workers[0]
  assert.ok(!a.auto&&!a.duty&&!a.wait)
  command(d,'teach',{plan:'crop',route:[{x:140,y:85}]})
  assert.equal(a.route.at(-1).x,450)
})

test('a completed yard suggests a tactic but cannot choose a post or send a solo record',()=>{
  const s={history:{firsts:{store:{time:51}}},gateWatch:{size:2},lastHaul:{loads:3}}
  const flight=()=>departure({species:'trail',nodes:[{id:'home',sim:s}]})
  assert.equal(flight().habit,undefined)
  s.history.won=true
  assert.equal(flight().habit,'watch')
  s.gateWatch.size=0
  assert.equal(flight().habit,'repeat')
  const n={name:'Dry creek'}
  for(const habit of ['repeat','watch',undefined]){
    assert.match(lesson(n,habit,'recall',true),/Dry creek worker.*raid.*claim.*siege.*before pickup/)
    assert.match(lesson(n,habit,'crop',false),/fewer guard/)
    assert.deepEqual(teachOrder({value:'recall',habit}),{action:'teach',plan:'recall'})
    assert.deepEqual(teachOrder({value:'',habit}),{action:'teach'})
    assert.deepEqual(teachOrder({value:'crop',hidden:true}),{action:'teach'})
  }
})

test('a turn or broken leg never promises an arrival at the gate',()=>{
  const gate={x:100,y:205}
  const leg={end:45,to:{x:215,y:300}}
  const worker={returning:true,leg,queue:[gate]}
  assert.equal(returnClock(worker,gate,39),'Next turn in 6s. ')
  leg.blocked=true
  assert.equal(returnClock(worker,gate,39),'Trail breaks in 6s. ')
  worker.returning=false
  assert.equal(returnClock(worker,gate,39),'')
})
