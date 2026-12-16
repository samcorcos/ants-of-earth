import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,advance,apply,attempt,migrate,snapshot,RuleError} from '../server/region.js'
import {departure} from '../src/frontier-flight.js'
import {repeatFor,rotation} from '../src/frontier-rotation.js'

const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const at=(w,t)=>{assert.ok(t>=w.tick);advance(w,t-w.tick)}
const ford=w=>w.players[32],heron=w=>w.players[33]
const carrier=w=>w.grounds[27].workers[1]
const gate=w=>w.nodes[27]
const move=(w,t,x,y,to=28)=>{
  at(w,t)
  apply(w,to===28?ford(w):heron(w),{type:'forage',ground:27,to,action:'move',x,y})
}
function land(w,to){
  const p=register(w)
  apply(w,p,{type:'lesson',species:'trail',actions:['forage','defend','defend','nurse','nurse','nurse']})
  apply(w,p,{type:'found',to})
}
const order=(action,more)=>({type:'forage',ground:27,to:28,action,...more})
const change=(plan='crop',picked=81)=>order('switch',{picked,source:0,plan})

function loaded(ledge=true,seed=42){
  const w=createRegion(seed)
  land(w,28)
  move(w,0,594,32)
  move(w,5,435,190)
  at(w,26)
  apply(w,ford(w),order('teach'))
  if(ledge)move(w,28,712,107)
  move(w,ledge?31:28,712,205)
  at(w,44)
  apply(w,ford(w),order('teach'))
  land(w,32)
  at(w,ledge?81:79)
  assert.equal(carrier(w).load,3)
  return w
}

test('a private preset follows the selected veteran and never grants a shared route',()=>{
  const w=loaded()
  const s=snapshot(w,ford(w),2),f=s.grounds[0],n=gate(w),a=carrier(w)
  const local={player:7,history:{won:true,firsts:{store:{time:46}}},
    ants:[{id:8,number:3,haul:{loads:8}},{id:7,number:2,haul:{loads:2}}]}
  const realm={species:'trail',active:'home',nodes:[{id:'home',sim:local}]}
  const flight=departure(realm)
  const preset=repeatFor(flight)
  assert.deepEqual(preset,{worker:2,loads:2,guard:false})
  assert.equal(repeatFor(structuredClone(flight)),undefined)
  assert.equal(rotation(s,n,f,a,preset).plan,'crop')
  assert.equal(rotation(s,n,f,a).plan,'home')
  assert.equal(rotation(s,n,f,{...a,paths:[]},preset),undefined)
  local.gateWatch={size:1}
  assert.equal(rotation(s,n,f,a,repeatFor(departure(realm))).plan,'recall')
  local.player=12
  assert.equal(repeatFor(departure(realm)),undefined)
})

test('one payment changes only the next plan, survives restore and hides instructions from Heron',()=>{
  const w=loaded(),a=carrier(w)
  const active=({leg,queue,load,steps,cohort,picked})=>({leg,queue,load,steps,cohort,picked})
  const trip=structuredClone(active(a))
  const reject=(order,owner=ford(w))=>{
    const before=JSON.stringify(w)
    assert.ok(attempt(w,owner,order) instanceof RuleError)
    assert.equal(JSON.stringify(w),before)
  }
  reject(change(),heron(w))
  reject(change('crop',80))
  reject({...change(),source:2})
  reject({...change(),plan:'bogus'})
  reject({...change(),ground:5})
  const original=ford(w).stock
  const view=()=>snapshot(w,heron(w),2).grounds[0].workers[1]
  const seen=structuredClone(view())
  apply(w,ford(w),change())
  assert.deepEqual(active(a),trip)
  assert.deepEqual(view(),seen)
  assert.equal(ford(w).stock,original-1)
  assert.deepEqual(a.route.at(-1),{x:435,y:190})
  assert.equal(a.wait,true)
  reject(change())
  reject({...change('home'),source:2})
  const resumed=reload(w)
  at(w,88)
  assert.equal(carrier(w).earned,5)
  reject(change())
  at(w,120)
  for(let i=81;i<120;i++)advance(resumed,1)
  assert.deepEqual(reload(resumed),reload(w))
})

test('high water strips an exposed load even after payment. The next route waits for low water',()=>{
  const w=loaded(false)
  assert.equal(carrier(w).leg.blocked,true)
  apply(w,ford(w),change('crop',79))
  const next=reload(w)
  at(next,82)
  assert.equal(carrier(next).load,null)
  assert.equal(ford(next).stock,35)
  assert.match(carrier(next).report,/flood took/)
  at(next,105)
  assert.equal(carrier(next).away,false)
  at(next,120)
  assert.deepEqual(carrier(next).leg.to,{x:594,y:32})
})

function pressure(w,mode,t){
  apply(w,ford(w),{type:'watch',from:28,to:32})
  at(w,86)
  apply(w,ford(w),{type:'raid',from:28,to:32})
  if(mode==='harvest'){
    apply(w,ford(w),{type:'policy',policy:'harvest'})
    apply(w,ford(w),order('duty',{enabled:true}))
  }else if(mode!=='stay'&&mode!=='manual')apply(w,ford(w),change(mode))
  w=reload(w)
  move(w,89,594,378,32)
  if(mode==='manual'){
    // A player still present at the exact departure can take the
    // conditional spare after guard recruitment and return to Guard.
    at(w,90)
    apply(w,ford(w),{type:'policy',policy:'harvest'})
    for(const enabled of [true,false])apply(w,ford(w),order('duty',{enabled}))
    apply(w,ford(w),{type:'policy',policy:'guard'})
  }
  at(w,t)
  for(let i=0;i<2;i++)apply(w,heron(w),{type:'claim',from:32,to:28})
  move(w,95,435,190,32)
  at(w,119)
  const held=gate(w).owner===ford(w).id
  if(!held)assert.ok(!carrier(w))
  return [held,ford(w).stock,w.grounds[27].workers[3].earned]
}

test('three seconds reverse the price of leaving Ford. A player timing four orders can save the fee',()=>{
  const start=loaded()
  for(const [mode,early,late] of [
    ['stay',[true,46,4],[true,46,4]],
    ['crop',[false,42,0],[true,49,0]],
    ['recall',[true,45,4],[true,45,4]],
    ['harvest',[false,46,0],[false,52,0]],
    ['manual',[false,43,0],[true,50,0]]
  ]){
    assert.deepEqual(pressure(reload(start),mode,92),early,mode)
    assert.deepEqual(pressure(reload(start),mode,95),late,mode)
  }
})

test('a carrier who misses the fruit can hold its next ripening through a siege or return to guard',()=>{
  for(const loads of [2,1]){
    const w=loaded()
    apply(w,ford(w),{type:'claim',from:28,to:27})
    const local={player:7,history:{won:true,firsts:{store:{time:46}}},ants:[{id:7,number:2,haul:{loads}}]}
    const preset=repeatFor(departure({species:'trail',active:'home',nodes:[{id:'home',sim:local}]}))
    const s=snapshot(w,ford(w),2)
    const {plan}=rotation(s,gate(w),s.grounds[0],carrier(w),preset)
    assert.equal(plan,loads===2?'crop':'home')
    apply(w,ford(w),change(plan))
    move(w,88,594,378,32)
    move(w,94,435,190,32)
    for(let i=0;i<2;i++)apply(w,heron(w),{type:'claim',from:32,to:28})
    at(w,119)
    assert.equal(gate(w).guard,plan==='crop'?0:1)
    assert.equal(w.grounds[27].workers[3].earned,4)
    at(w,163)
    assert.equal(carrier(w).earned,plan==='crop'?8:5)
    assert.equal(ford(w).stock,plan==='crop'?58:55)
  }
})

test('an AI carrying away the fruit or a shorter route for Heron can overturn the late payoff',()=>{
  for(const seed of [5,7,42]){
    const w=loaded(true,seed),preview=reload(w)
    apply(preview,ford(preview),{type:'watch',from:28,to:32})
    at(preview,86)
    apply(preview,ford(preview),{type:'raid',from:28,to:32})
    const s=snapshot(preview,ford(preview),2),f=s.grounds[0]
    const fruit=f.crops[0]
    assert.equal(fruit.x,seed===42?435:455)
    assert.equal(Math.max(0,fruit.ready-s.tick),seed===5?44:0)
    assert.equal(f.workers.some(a=>a?.load===1&&a.owner<=32),seed===5)
    const stay=pressure(reload(w),'stay',95)
    const paid=pressure(reload(w),'crop',95)
    assert.ok(paid[0]&&stay[0])
    assert.equal(paid[1]-stay[1],seed===42?3:-1)
    assert.equal(paid[2],seed===7?4:0)
  }
})
