import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,harvest,command,step} from '../src/sim.js'
import {ordersHTML} from '../src/orders.js'

const buttons=s=>{
  const labels={}
  ordersHTML(s,(key,text)=>{labels[key]=text;return text})
  return id=>labels['focus:'+id]
}

// Isolate the approach to Beetle #10 seen at 646 seconds in Lean 73.
// Start the walks at different distances. Let the workers meet and lift.
function approach(){
  const s=createGame(73,'lean'),a=s.ants[0],b=worker(s),f=s.foods[9]
  s.foods[2].seen=f.seen=s.foods[17].seen=true
  command(s,{type:'auto'})
  Object.assign(a,{x:f.x,y:f.y})
  harvest(s,a,f)
  harvest(s,b,f)
  for(let i=0;i<30&&a.task!=='waiting';i++)step(s)
  assert.equal(a.task,'waiting')
  assert.equal(b.task,'forage')
  return {s,a,b,f}
}

test('a rush to fruit or another beetle calls off the staged lift, even from a loaded worker',()=>{
  for(const id of [17,2]){
    const {s,a,b,f}=approach()
    const c=worker(s)
    Object.assign(c,{task:'home',job:'deposit',load:'protein',source:2})
    command(s,{type:'follow',id:c.id})
    const before=buttons(s)
    assert.match(before(id),/Ignores alarms.*Breaks #10 pair/)
    assert.doesNotMatch(before(f.id),/Breaks|Risks/)
    command(s,{type:'assign',id})
    assert.equal(c.load,'protein')
    assert.equal(c.task,'home')
    assert.equal(a.task,'idle')
    assert.equal(b.task,'idle')
    assert.doesNotMatch(buttons(s)(f.id),/Breaks|Risks/)
    step(s)
    assert.deepEqual([a.source,b.source],[id,id])
  }
})

test('after pickup the two loads stay on the way home through another Focus',()=>{
  const {s,a,b}=approach()
  for(let i=0;i<45*30&&!b.load;i++)step(s)
  assert.deepEqual([a.load,b.load],['protein','protein'])
  assert.doesNotMatch(buttons(s)(17),/Breaks|Risks/)
  command(s,{type:'assign',id:17})
  for(const ant of [a,b]){
    assert.equal(ant.task,'home')
    assert.equal(ant.load,'protein')
    assert.equal(ant.source,9)
  }
})

test('a called sister may leave for fruit, but she can still answer when the new beetle needs two',()=>{
  for(const [id,third,target] of [[17,false,17],[2,false,9],[2,true,2]]){
    const {s,a,b,f}=approach()
    if(third)worker(s)
    command(s,{type:'switch',id:a.id})
    command(s,{type:'help'})
    assert.equal(b.source,f.id)
    const before=buttons(s)
    assert.match(before(id),/Ignores alarms.*Risks #10 pair/)
    assert.doesNotMatch(before(f.id),/Breaks|Risks/)
    command(s,{type:'assign',id})
    assert.equal(a.task,'waiting')
    assert.equal(b.task,'idle')
    step(s)
    assert.equal(b.source,target)
    if(target===f.id){
      for(let i=0;i<45*30&&!a.load;i++)step(s)
      assert.deepEqual([a.load,b.load],['protein','protein'])
    }
  }
})

test('taking control on the approach protects the incoming worker but can pull her partner away',()=>{
  const {s,a,b,f}=approach()
  command(s,{type:'switch',id:b.id})
  assert.match(buttons(s)(17),/Risks #10 pair/)
  command(s,{type:'assign',id:17})
  assert.equal(a.task,'idle')
  assert.equal(b.task,'forage')
  step(s)
  assert.deepEqual([a.source,b.source],[17,f.id])
})

test('an already loaded sister, lone waiter or rival cannot suggest a pending pair',()=>{
  for(const change of [{source:2},{load:'protein'},{rival:true}]){
    const {s,b}=approach()
    Object.assign(b,change)
    assert.doesNotMatch(buttons(s)(17),/Breaks|Risks/)
  }
})

test('a specialist or a helper still in the tunnel can stay on course through Focus',()=>{
  for(const change of [{role:'guard'},{task:'tunnel',outbound:{job:'forage'}}]){
    const {s,a,b}=approach()
    Object.assign(b,change)
    assert.match(buttons(s)(17),/Risks #10 pair/)
    command(s,{type:'switch',id:a.id})
    assert.doesNotMatch(buttons(s)(17),/Breaks|Risks/)
  }
})
