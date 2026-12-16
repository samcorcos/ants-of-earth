import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'
import {forecast} from '../src/economy.js'
import {recordHistory} from '../src/history.js'
import {sugarHTML,sugarLabel} from '../src/sugar.js'

function play(digAt){
  const s=createGame(42,'oak'),w=campaign(s,'trail'),a=s.ants[0]
  function until(done){
    while(!done()){
      assert.ok(s.time<150)
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  function food(id){
    const {x,y}=s.foods[id]
    command(s,{type:'move',x,y})
    until(()=>s.foods[id].seen)
    command(s,{type:'food',id})
  }
  food(2)
  until(()=>a.task==='waiting')
  command(s,{type:'move',x:s.home.x,y:s.home.y})
  until(()=>a.task==='idle')
  food(1)
  until(()=>a.load)
  command(s,{type:'feed',queue:true})
  until(()=>s.tick===digAt*30)
  assert.equal(s.stats.fed,1)
  assert.equal(s.sugar,digAt<75?4:3)
  assert.equal(sugarLabel(s),'SUGAR')
  command(s,{type:'dig'})
  return {s,until}
}

test('a fed larva, an adult meal and a new chamber account for two sugar',()=>{
  const {s,until}=play(68)
  until(()=>s.tick===73*30)
  assert.match(sugarHTML(s),/Digging/)
  until(()=>s.sugar===3)
  assert.equal(s.rooms,0)
  assert.match(sugarLabel(s),/Food −1/)
  until(()=>s.rooms===1)
  assert.equal(s.sugar,2)
  assert.match(sugarLabel(s),/Food −1 · Dig −1/)
  assert.match(sugarHTML(s),/worker meals −1 · digging −1/)
  const copy=structuredClone(s)
  assert.equal(sugarLabel(copy),'SUGAR')
  assert.doesNotMatch(sugarHTML(copy),/Recent/)
  until(()=>s.tick===90*30)
  assert.equal(sugarLabel(s),'SUGAR')
  assert.match(sugarHTML(s),/worker meals −1 · digging −1/)
  until(()=>s.tick===140*30)
  assert.doesNotMatch(sugarHTML(s),/Recent/)
})

test('a later dig separates the two costs without charging the brood',()=>{
  const {s,until}=play(90)
  until(()=>s.rooms===1)
  assert.equal(s.sugar,2)
  assert.match(sugarLabel(s),/Dig −1/)
  assert.doesNotMatch(sugarLabel(s),/Food/)
  assert.match(sugarHTML(s),/worker meals −1 · digging −1/)
})

test('same-tick fruit and upkeep count the actual worker charge despite a net gain',()=>{
  const s=createGame(),a=s.ants[0]
  Object.assign(a,{task:'deposit',progress:.999,load:'sugar',inside:true,source:0})
  s.energy=74.99
  step(s)
  assert.equal(s.sugar,5)
  assert.equal(s.stats.delivered,1)
  assert.match(sugarLabel(s),/Food −1/)
})

test('a shaft is only charged when construction succeeds',()=>{
  for(const available of [5,6]){
    const s=createGame()
    s.rooms=1
    s.sugar=available
    Object.assign(s.ants[0],{task:'shaft',progress:.9999,inside:true})
    step(s)
    assert.equal(s.sugar,available===6?0:5)
    if(s.shaft)assert.match(sugarHTML(s),/shaft −6/)
    else assert.equal(sugarLabel(s),'SUGAR')
  }
})

test('rival upkeep and sprout meals cannot appear as local sugar spending',()=>{
  const s=createGame()
  campaign(s,'seed')
  s.lineage.economy.tray={n:2,ripe:true,left:4}
  s.energy=s.rival.energy=74.99
  const rival=s.rival.sugar
  step(s)
  assert.equal(s.rival.sugar,rival-1)
  assert.equal(s.sugar,4)
  assert.equal(s.lineage.economy.tray.left,3)
  assert.equal(sugarLabel(s),'SUGAR')
  assert.match(sugarHTML(s),/sprouts/)
})

test('heat needs a reserve while a carried load is still outside',()=>{
  const s=createGame()
  campaign(s,'trail')
  while(s.issued<8)worker(s)
  s.time=656
  s.history.holding=true
  s.sugar=3
  s.energy=72
  const worker1=s.ants[0]
  worker1.load='sugar'
  assert.match(sugarHTML(s),/Keep 3 through the heat/)
  assert.match(sugarHTML(s),/1 fruit load by cooling/)
  assert.match(forecast(s,8),/1 fruit load in total by cooling · 1 in transit/)
  s.history.holding=false
  assert.doesNotMatch(forecast(s,8),/in transit/)
  assert.match(sugarHTML(s),/sugar load/)
  worker1.load=null
  assert.match(sugarHTML(s),/fruit for 2 sugar/)
})

test('a heat forecast distinguishes carried sugar from total demand and stock',()=>{
  const s=createGame()
  campaign(s,'trail')
  while(s.issued<8)worker(s)
  Object.assign(s,{time:600,sugar:3,energy:72})
  s.history.holding=true
  const crew=s.ants.filter(a=>!a.rival)
  for(const a of crew.slice(0,3))a.load='sugar'
  crew[3].load='protein'
  s.ants.find(a=>a.rival).load='sugar'
  s.satellite={outer:crew[2].id}
  assert.match(forecast(s,8),/4 fruit loads in total by cooling · 2 in transit/)
  s.pledge={state:'packing',kind:'sugar'}
  assert.match(forecast(s,8),/2 in transit before exports/)
  assert.equal(s.sugar,3)
  s.sugar=9
  delete s.pledge
  assert.match(forecast(s,8),/1 fruit load in total by cooling · 2 in transit/)
  s.sugar=12
  assert.match(forecast(s,8),/reserves should last/)
})

function hotDig(sugar,progress=.99){
  const s=createGame()
  campaign(s,'trail')
  while(s.issued<8)worker(s)
  Object.assign(s,{rooms:2,capacity:10,sugar,energy:70,time:655,tick:655*30})
  Object.assign(s.history,{holding:true,wasHot:true})
  Object.assign(s.ants[0],{inside:true,task:'dig',progress})
  return s
}

test('same heat watch, opposite dig choices with just one more sugar',()=>{
  for(const [stock,stop,win] of [[4,false,false],[4,true,true],[5,false,true]]){
    const s=hotDig(stock)
    assert.equal(forecast(s,8).includes('Stop your dig with Z'),stock===4)
    assert.equal(sugarLabel(s).includes('Keep 3'),stock===4)
    assert.equal(sugarHTML(s).includes('Esc then Z'),stock===4)
    if(stop)command(s,{type:'cancel'})
    for(let i=0;i<90;i++){step(s);recordHistory(s)}
    assert.equal(s.rooms,stop?2:3)
    assert.equal(s.history.won,win)
    assert.equal(s.sugar,stock-1-Number(!stop))
  }
})

test('no emergency cancellation if a dig ends after cooling or belongs to another worker',()=>{
  const s=hotDig(4,.1)
  assert.doesNotMatch(sugarHTML(s),/Esc then Z/)
  s.ants[0].progress=.99
  s.player=s.ants.find(a=>!a.rival&&a.id!==0).id
  assert.doesNotMatch(sugarHTML(s),/Esc then Z/)
  assert.match(sugarHTML(s),/1 fruit load/)
})

test('sprouts offset only worker meals due before spoilage and never cover a dig',()=>{
  const s=hotDig(4)
  s.lineage.economy.tray={age:0,ripe:true,left:4}
  assert.doesNotMatch(forecast(s,8),/Stop your dig/)
  s.sugar=3
  assert.match(forecast(s,8),/Stop your dig/)
  s.sugar=4
  s.lineage.economy.tray.age=59.9
  assert.match(forecast(s,8),/Stop your dig/)
})
