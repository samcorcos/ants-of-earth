import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,attempt,createRegion,migrate,register,RuleError,snapshot} from '../server/region.js'
import {bendClock} from '../src/shared-field.js'

const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const at=(w,t)=>{assert.ok(t>=w.tick);advance(w,t-w.tick)}
const resident=(w,site)=>w.players[w.nodes[site-1].owner-1]
const field=w=>w.grounds[27]
const heron=w=>field(w).workers[3]
const ford=w=>field(w).workers[1]
const opening=['forage','defend','defend','nurse','nurse','nurse']
const fruit={x:435,y:190},seed={x:712,y:205}
const south={x:594,y:378},north={x:594,y:32}
const move=p=>({action:'move',...p})
const next=(source=0)=>({action:'after',turnEnd:6,...south,source})
const order=(to,body)=>({type:'forage',ground:27,to,...body})
const act=(w,to,body)=>apply(w,resident(w,to),order(to,body))

function open(){
  const w=createRegion(42)
  for(const to of [28,32]){
    const p=register(w)
    apply(w,p,{type:'lesson',species:'trail',actions:opening})
    apply(w,p,{type:'found',to})
  }
  return w
}
function approach(departure=3){
  const w=open()
  act(w,32,move(south))
  at(w,departure)
  act(w,28,move(north))
  at(w,4)
  const s=snapshot(w,resident(w,32),2)
  assert.equal(bendClock(s,s.grounds[0]),'Ford reaches a bend in '+(departure+1)+'s. ')
  return w
}

function race(departure,mode){
  const w=approach(departure)
  if(mode==='queue'||mode==='seed')act(w,32,next(mode==='seed'?2:0))
  at(w,6)
  if(mode==='direct')act(w,32,move(fruit))
  if(mode==='late'){
    at(w,7)
    act(w,32,move(fruit))
  }
  at(w,departure+5)
  act(w,28,move(fruit))
  at(w,36)
  return w
}

test('the visible bend gives a chance to race or take a seed. Early intent earns no priority',()=>{
  const earned=w=>[heron(w).earned,ford(w).earned]
  for(const departure of [2,3]){
    const direct=race(departure,'direct'),queued=race(departure,'queue')
    assert.deepEqual(earned(queued),departure===3?[3,0]:[0,3])
    assert.deepEqual(earned(race(departure,'late')),[0,3])
    assert.deepEqual(earned(race(departure,'seed')),[1,3])
    // The later hand-issued order has its own activity time and a
    // moment of idleness at the bend. Nothing else should differ.
    for(const w of [direct,queued]){
      delete heron(w).idle
      delete heron(w).last
    }
    assert.deepEqual(queued,direct)
  }
})

test('a pickup after a turn is private, survives restart and teaches the actual journey',()=>{
  const w=approach()
  const view=()=>structuredClone(snapshot(w,resident(w,28),2).grounds[0].workers[3])
  const foreign=view()
  const guards=w.nodes[31].guard
  act(w,32,next())
  assert.deepEqual(view(),foreign)
  assert.equal(w.nodes[31].guard,guards)
  assert.deepEqual(heron(w).queue,[fruit])
  const copy=reload(w)
  at(w,6)
  assert.deepEqual(view().leg,{start:6,end:12,to:fruit})
  assert.equal(heron(w).load,null)
  at(w,12)
  assert.equal(heron(w).load,1)
  assert.equal(heron(w).trips,0)
  at(w,32)
  for(let i=4;i<32;i++)advance(copy,1)
  assert.deepEqual(reload(w),reload(copy))
  assert.deepEqual(heron(w).route,[south,fruit])
  act(w,32,{action:'teach'})
  assert.deepEqual(heron(w).paths,[[south,fruit]])
})

test('foreign, late and repeated plans fail before mutation. A fresh direction or recall cancels the queue',()=>{
  const w=approach()
  const reject=(cmd,site=32)=>{
    const before=JSON.stringify(w)
    assert.ok(attempt(w,resident(w,site),order(32,cmd)) instanceof RuleError)
    assert.equal(JSON.stringify(w),before)
  }
  reject(next(),28)
  reject({...next(),ground:3})
  reject({...next(),turnEnd:7})
  reject({...next(),x:593})
  for(const source of [-1,1,3,'2',{},null])reject(next(source))
  const original=reload(w)
  act(w,32,next())
  reject(next(2))
  const redirect=reload(w)
  act(redirect,32,move(seed))
  assert.deepEqual(heron(redirect).queue,[])
  assert.deepEqual(heron(redirect).leg.to,seed)
  act(original,32,next())
  act(original,32,{action:'home'})
  at(original,30)
  assert.equal(heron(original).away,false)
  assert.equal(heron(original).earned,0)
  at(w,6)
  reject(next())
  reject({...next(),...fruit,turnEnd:12})
  at(w,12)
  reject(next())
})

test('a preselected pickup still crosses the mapped channel at its actual return time',()=>{
  for(const [turn,safe] of [[{x:712,y:107},true],[{x:789,y:72},false]]){
    const w=open()
    at(w,51)
    act(w,28,move(turn))
    const leg=ford(w).leg
    act(w,28,{action:'after',turnEnd:leg.end,...turn,source:2})
    const copy=reload(w)
    at(copy,76)
    const a=ford(copy)
    assert.equal(a.earned,safe?1:0)
    assert.deepEqual(a.route,safe?[turn,seed]:[])
    if(!safe)assert.match(a.report,/flood took the load/)
  }
})

test('the same visible Ford approach can be a feint. Turning for seed too late hits a stump',()=>{
  for(const [turn,source,stock] of [[5,2,[0,1]],[5,0,[3,1]],[7,2,[1,0]]]){
    const w=approach(2)
    act(w,32,next(source))
    at(w,turn)
    act(w,28,move(seed))
    assert.equal(!!ford(w).leg.blocked,turn===7)
    at(w,36)
    assert.deepEqual([heron(w).earned,ford(w).earned],stock)
  }
})

test('an immediate cut can still beat the queued bend on the open south bank',()=>{
  const w=approach(2)
  act(w,32,next())
  at(w,5)
  act(w,32,move(fruit))
  assert.deepEqual(heron(w).queue,[])
  at(w,7)
  act(w,28,move(fruit))
  at(w,36)
  assert.deepEqual([heron(w).earned,ford(w).earned],[3,0])
  assert.notDeepEqual(heron(w).route,[south,fruit])
})

test('taking the gate before a turn drops the previous owner’s instruction',()=>{
  const w=open()
  at(w,90)
  for(const [from,to] of [[28,27],[32,28],[32,28]])
    apply(w,resident(w,from),{type:'claim',from,to})
  at(w,99)
  act(w,28,move(north))
  at(w,100)
  act(w,28,{action:'after',...north,turnEnd:104,source:0})
  assert.deepEqual(ford(w).queue,[fruit])
  const copy=reload(w)
  at(copy,102)
  assert.equal(resident(copy,28),resident(copy,32))
  assert.equal(ford(copy),null)
  at(copy,125)
  assert.equal(field(copy),undefined)
})
