import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {initRival,rivalNote} from '../src/rival.js'
import {redGoal,redReceipt} from '../src/red-reserve.js'
import {seasonStep} from '../src/seasons-long.js'

const run=(s,seconds)=>{for(let i=0;i<seconds*30;i++)step(s)}
const residents=s=>s.ants.filter(a=>a.rival)

test('weather can change demand only after real sugar receipts at the resident gate',()=>{
  const s=createGame(42)
  initRival(s)
  const a=residents(s)[0]
  a.load='sugar'
  redReceipt(s,a)
  assert.equal(s.rival.intel.reserve,undefined)
  s.climate={level:1}
  for(const wrong of [{rival:false},{visiting:true},{load:'protein'},{load:null}]){
    redReceipt(s,{...a,...wrong})
  }
  assert.equal(s.rival.intel.reserve,undefined)
  const stock=s.rival.sugar
  redReceipt(s,a)
  s.time+=21
  redReceipt(s,a)
  assert.equal(redGoal(s),12)
  s.time+=19
  redReceipt(s,a)
  assert.equal(redGoal(s),16)
  for(let i=0;i<50;i++){
    s.time+=10
    redReceipt(s,a)
  }
  assert.equal(redGoal(s),44)
  assert.equal(s.rival.sugar,stock)
  const saved=JSON.parse(JSON.stringify(s))
  assert.equal(redGoal(saved),44)
  saved.time+=40
  redReceipt(saved,a)
  assert.equal(redGoal(saved),42)
  delete saved.rival.intel
  initRival(saved)
  assert.equal(redGoal(saved),12,'a new local society starts without reports')
})

test('taking the last shared peach before Red interrupts reinforcement',()=>{
  function race(pickup){
    const s=createGame(42)
    s.climate={level:1}
    Object.assign(s.rival,{sugar:8,protein:6,brood:[],pupae:0,larvae:0})
    for(const f of s.foods)Object.assign(f,{amount:0,known:false})
    Object.assign(s.foods[0],{x:2100,y:760,amount:2,seen:true,known:true})
    Object.assign(s.ants[0],{x:2010,y:760})
    command(s,pickup?{type:'food',id:0}:{type:'home'})
    run(s,16)
    assert.equal(redGoal(s),12,'a pickup still in transit teaches nothing')
    run(s,14)
    return [s.stats.delivered,s.rival.stats.delivered,s.rival.sugar,redGoal(s)]
  }
  assert.deepEqual(race(false),[0,2,12,16])
  assert.deepEqual(race(true),[1,1,10,12])
})

test('a rich harvest before a dry peak can keep Red alive at the cost of the fruit',()=>{
  function trial(mild){
    const s=createGame(42)
    Object.assign(s,{habitat:'garden',sugar:32,capacity:1,brood:[]})
    Object.assign(s.rival,{sugar:8,protein:6,brood:[],pupae:0,larvae:0})
    while(residents(s).length<7)worker(s,true)
    for(const f of s.foods)Object.assign(f,{amount:0,known:false})
    for(const id of [6,13])Object.assign(s.foods[id],{amount:14,seen:true,known:true})
    const w={time:mild?4500:3900,climateStart:4500,nodes:[{id:'garden',sim:s,owner:'us'}]}
    function period(seconds){
      for(let i=0;i<seconds;i++){
        seasonStep(w,()=>{})
        run(s,1)
        w.time++
      }
    }
    period(180)
    const before=s.rival.sugar,loads=s.rival.stats.delivered
    assert.equal(before,8+loads*2-Math.floor(7*180*(mild?1.09:1)/75))
    // Jump only the weather dial. Both cohorts face the same garden
    // closure for nine minutes, then two minutes with no replacement fruit.
    w.time=4500+2040*2+360
    period(660)
    return {loads,before,survivors:residents(s).length}
  }
  const calm=trial(false),prepared=trial(true)
  assert.ok(prepared.loads>calm.loads&&prepared.before>calm.before)
  assert.equal(calm.survivors,0)
  assert.ok(prepared.survivors>0)
})

test('the field hint requires two visible surface carriers and reveals no stock or location',()=>{
  const s=createGame(42)
  const team=residents(s)
  for(const a of team)Object.assign(a,{visible:true,load:'sugar'})
  assert.equal(rivalNote(s),'')
  s.climate={level:1}
  const hint=rivalNote(s)
  assert.match(hint,/Guard the fruit/)
  s.rival.sugar=100
  assert.equal(rivalNote(s),hint)
  for(const conceal of [{visible:false},{inside:true},{load:'protein'},{visiting:true}]){
    const copy=structuredClone(s)
    Object.assign(residents(copy)[1],conceal)
    assert.equal(rivalNote(copy),'')
  }
})
