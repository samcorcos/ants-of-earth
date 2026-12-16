import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,surface,step,command} from '../src/sim.js'
import {searchOrder} from '../src/search.js'
import {recruitOrder,sampleTrails,recruitSense,recruitHTML,carriedReport} from '../src/recruit.js'
import {ordersHTML} from '../src/orders.js'

function search(){
  const s=createGame(42),a=s.ants[0]
  for(const f of s.foods)f.amount=0
  const f=s.foods[0]
  Object.assign(f,{x:a.x+420,y:a.y,amount:6})
  recruitOrder(s,'gate')
  searchOrder(s,'fan')
  a.auto=true
  surface(s,a,{x:a.x-420,y:a.y},'scout','Sweeping unvisited ground · west')
  return {s,a,f}
}

test('a passing General smells fruit without reading map pins or comparing stock',()=>{
  for(const listed of [true,false])for(const amount of [1,25]){
    const {s,a,f}=search()
    Object.assign(f,{seen:listed,amount})
    const far=s.foods[6]
    Object.defineProperty(far,'amount',{get(){throw Error('Remote read')}})
    sampleTrails(s,surface)
    assert.deepEqual(a.target,{x:f.x,y:f.y})
    assert.equal(f.seen,listed)
    assert.equal(s.recruit.memory[a.id][f.id],undefined)
    assert.match(recruitHTML(s),/Worker 1 is checking a sweet scent/)
    assert.doesNotMatch(recruitHTML(s),/Peach/)
    const second=s.foods[3]
    Object.assign(second,{amount:1,x:a.x,y:a.y+200})
    sampleTrails(s,surface)
    assert.equal(a.target.x,f.x,'stick with one scent for this leg')
  }
})

test('only undirected General sweeps in Fan out with Scout reports turn',()=>{
  for(const modify of [
    ({s})=>searchOrder(s,'classic'),({s})=>recruitOrder(s,'old'),
    ({s})=>{s.focus=0},({a})=>{a.load='sugar'},({a})=>{a.role='scout'},
    ({a})=>{a.role='carrier'},({a})=>{a.task='forage'},({a})=>{a.reason='Following a savory scent'},({a})=>{a.auto=false},
    ({a})=>{a.haul={source:0}},({a})=>{a.visiting=true},
    ({a,f})=>{f.x=a.x+530},({f})=>{f.amount=0},({f})=>{f.kind='protein'}
  ]){
    const state=search(),{s,a}=state
    modify(state)
    const target=a.target
    sampleTrails(s,surface)
    assert.equal(a.target,target,String(modify))
  }
})

test('memory suppresses revisits, a fresh fall renews the scent, and a manual order interrupts',()=>{
  const {s,a,f}=search()
  f.seen=true
  s.recruit.memory[a.id]={[f.id]:{amount:2,time:0}}
  s.time=5
  const start=a.target
  sampleTrails(s,surface)
  assert.equal(a.target,start)
  f.fell=3
  sampleTrails(s,surface)
  assert.equal(a.target.x,f.x)
  command(s,{type:'move',x:650,y:1010})
  sampleTrails(s,surface)
  assert.deepEqual(a.target,{x:650,y:1010})
})

test('resuming mid-turn preserves the report until this inspector reaches the gate',()=>{
  const {s,a,f}=search()
  const b=worker(s)
  Object.assign(b,{auto:false,inside:true})
  sampleTrails(s,surface)
  for(const state of [s,JSON.parse(JSON.stringify(s))]){
    const first=state.ants[0]
    const teller=state.ants.at(-1)
    while(!first.load&&state.time<30)step(state)
    assert.equal(first.load,'sugar')
    assert.match(carriedReport(state,first),/news of Peach #1/)
    assert.equal(recruitSense(state,{...teller,auto:true}).get(f.id).amount,0)
    while(!state.recruit.reports[f.id]&&state.time<45)step(state)
    assert.equal(state.recruit.reports[f.id].worker,1)
    assert.equal(recruitSense(state,{...teller,auto:true}).get(f.id).amount,1)
  }
})

test('Orders prompts only for a shortage with two free searchers and no listed fruit',()=>{
  const {s,a,f}=search()
  const b=worker(s)
  worker(s);worker(s)
  b.task='scout'
  const orders=()=>ordersHTML(s,()=>'',{workers:true})
  searchOrder(s,'classic')
  assert.match(orders(),/No fruit listed.*Fan out.*Scout reports.*carriers alone/)
  searchOrder(s,'fan')
  assert.match(orders(),/2 searching for scents/)
  a.auto=false
  assert.doesNotMatch(orders(),/No fruit listed/)
  a.auto=true
  f.seen=true
  assert.doesNotMatch(orders(),/No fruit listed/)
  f.amount=0
  s.sugar=50
  assert.doesNotMatch(orders(),/No fruit listed/)
})
