import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {point,route,shadedRoute} from '../src/terrain.js'
import {pantryPath} from '../src/tunnels.js'
import {ordersHTML} from '../src/orders.js'
import {learnedCircuit,planRoute} from '../src/trail.js'

const orders=s=>ordersHTML(s,(_,text)=>text)
// Isolate a regular carrier from combat, queues and changing heat. The
// separate Lean replay uses an opening earned without editing state.
function isolated(){
  const s=createGame(77,'lean'),a=s.ants[0],f=s.foods[12]
  f.seen=f.taught=true
  f.fades=360
  const via=[{x:1350,y:200},{x:2200,y:620},{x:2400,y:1220}]
  f.line=planRoute(s,f,via).path.slice(1)
  s.ants=[a]
  s.rival.brood=[]
  Object.assign(a,s.home,{inside:true,ux:pantryPath.at(-1).x,uy:pantryPath.at(-1).y,walked:pantryPath.slice()})
  command(s,{type:'role',role:'carrier',id:a.id})
  command(s,{type:'assign',id:f.id})
  return {s,a,f,via}
}

test('Orders prices the taught walk outward and the ordinary way back, then a marked path both ways',()=>{
  for(const marked of [false,true]){
    const {s,a,f,via}=isolated(),direct=planRoute(s,f)
    const learned=learnedCircuit(s,f)
    assert.ok(learned.seconds>direct.seconds+20)
    assert.match(orders(s),new RegExp('Auto ~'+learned.seconds+'s · Direct ~'+direct.seconds+'s'))
    const out=f.line.map(point)
    let price=learned.seconds
    if(marked){
      command(s,{type:'trail',id:f.id,points:via})
      assert.equal(learnedCircuit(s,f),undefined)
      assert.doesNotMatch(orders(s),/Auto ~/)
      price=planRoute(s,f,via).seconds
      assert.ok(price>learned.seconds)
    }
    let outward,home
    for(let t=0;t<160*30&&!s.stats.delivered;t++){
      step(s)
      if(a.task==='forage')outward??=a.path.slice()
      if(a.task==='home')home??=a.path.slice()
    }
    assert.deepEqual(outward,out)
    assert.deepEqual(home,marked?[point(f),...out.slice(0,-1).reverse(),point(s.home)]:route(s,f,s.home))
    assert.equal(s.stats.delivered,1)
    assert.ok(Math.abs(price-s.time)<1.3,price+'s estimate vs '+s.time+'s walk')
  }
})

test('the ordinary return can seek shade and only visible Red can warn of a risky outward leg',()=>{
  const {s,f}=isolated()
  const rival={...f.line[1],rival:true,visible:false,inside:false}
  s.ants.push(rival)
  assert.equal(learnedCircuit(s,f).risk,false)
  rival.visible=true
  assert.equal(planRoute(s,f).risk,false)
  assert.equal(learnedCircuit(s,f).risk,true)
  assert.match(orders(s),/ · Rival/)
  rival.inside=true
  assert.equal(learnedCircuit(s,f).risk,false)
  const sunny={x:2510,y:1040,seen:true,taught:true,amount:4,line:[{x:2510,y:1040}]}
  s.heat=1
  s.obstacles=[]
  const back=route(s,sunny,s.home),shade=shadedRoute(s,sunny,s.home,back)
  assert.notDeepEqual(shade,back)
  assert.deepEqual(learnedCircuit(s,sunny).path.slice(2),shade)
  for(const exception of [{mode:'park'},{habitat:'garden'},{shaft:{x:1510,y:1200}}])
    assert.equal(learnedCircuit({...s,...exception},f),undefined)
})
