import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {distressQueue,birthPriority,coveredNotice,quietFruit} from '../src/distress.js'
import {meal,rememberMeal} from '../src/brood.js'

test('a busy nursery still announces a sister you fed or deliberately raised',()=>{
  const s=createGame()
  assert.equal(birthPriority(s,worker(s)),1)
  for(let i=0;i<6;i++)worker(s)
  const ordinary=worker(s)
  assert.equal(birthPriority(s,ordinary),0)
  const larva={stage:'larva'}
  meal(s,s.ants[0],larva)
  const hand=worker(s)
  rememberMeal(hand,larva)
  assert.equal(birthPriority(s,hand),2)
  const marked={stage:'larva',extra:true}
  meal(s,ordinary,marked)
  meal(s,ordinary,marked)
  const raised=worker(s)
  rememberMeal(raised,marked)
  const restored=JSON.parse(JSON.stringify(s))
  assert.equal(birthPriority(restored,raised),2)
  assert.equal(birthPriority(restored,ordinary),0)
})

test('only routine fruit and repeat deliveries to well-fed colonies stay quiet',()=>{
  const s=createGame(),w=campaign(s)
  for(let i=0;i<7;i++)worker(s)
  const fruit={kind:'info',text:'Fruit fell near the oak · follow the sweet scent'}
  s.sugar=8
  assert.equal(quietFruit(s,fruit),false)
  s.sugar=30
  assert.equal(quietFruit(s,fruit),true)
  assert.equal(quietFruit(s,{...fruit,kind:'alarm'}),false)
  const receipt={text:'Oak Hollow received six sugar',id:'home'}
  assert.equal(coveredNotice(receipt,w),true)
  s.sugar=12
  assert.equal(coveredNotice(receipt,w),false)
  assert.equal(coveredNotice({...receipt,text:'Oak Hollow has run out of sugar'},w),false)
})

test('a stocked, protected bank after mastery retires the flood countdown',()=>{
  const w=campaign(createGame())
  w.unlocked=true
  const n=site(w,'creek')
  const s=n.sim=createGame(44)
  n.owner='us'
  prepareHabitat(s,'creek')
  const flood=()=>distressQueue(w).find(a=>a.kind==='flood')
  s.sugar=28
  Object.assign(s.ecology,{age:144,secured:true})
  assert.equal(flood().seconds,6)
  s.ecology.success=true
  assert.equal(flood(),undefined)
  s.sugar=1
  assert.equal(flood().seconds,6)
  s.sugar=28
  Object.assign(s.ecology,{age:79,secured:false})
  assert.match(flood().actions,/dam:creek/)
})
