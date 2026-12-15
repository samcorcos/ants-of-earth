// node tests/review-shifts.js [--quick]
// Fork an earned colony at the first assignable moment in minutes 4–5.
// A dash in a flight column means the nest did not qualify during the
// observation window. Orders can offer shifts even with the HUD dismissed.
import assert from 'node:assert/strict'
import {command,createGame,step} from '../src/sim.js'
import {advance,blocked,campaign,site,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {openingChoice,openingOrder} from '../src/opening.js'
import {dist} from '../src/terrain.js'

function second(w){
  const s=site(w).sim
  for(let i=0;i<30&&!s.over;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

function prepare(seed,mode,prey){
  const s=createGame(seed,mode)
  const w=campaign(s)
  // Head toward the closest solo load of each kind. Pick up only when
  // the worker has actually discovered a patch.
  const scent=kind=>s.foods.filter(f=>!f.heavy&&f.kind===kind&&dist(f,s.home)<530)
    .sort((a,b)=>dist(a,s.home)-dist(b,s.home))[0]
  const fruit=scent('sugar'),moth=scent('protein')
  for(let t=0;t<320&&!s.over;t++){
    if(t===0)command(s,{type:'move',x:fruit.x,y:fruit.y})
    if(t===6&&fruit.seen)command(s,{type:'food',id:fruit.id})
    if(prey&&t===30)command(s,{type:'move',x:moth.x,y:moth.y})
    if(prey&&t===37&&moth.seen)command(s,{type:'food',id:moth.id})
    if(t===70)command(s,{type:'dig'})
    if(t===120)command(s,{type:'auto'})
    if(t>=228&&openingChoice(s))return w
    second(w)
  }
}

function play(base,role){
  const w=structuredClone(base),s=site(w).sim
  const {a,fruit}=openingChoice(s)
  if(role!=='general'){
    openingOrder(s,role+'-'+a.id+'-'+fruit.id,command)
    assert.equal(s.opening?.role,role)
  }
  let dig=false,firstFlight,empty=0,stock,patches
  for(let t=0;t<620&&!s.over;t++){
    const player=s.ants.find(a=>a.id===s.player)
    if(t===47)command(s,{type:'home'})
    if(t>=47&&!dig&&player.inside&&!player.load){
      command(s,{type:'dig'})
      dig=true
    }
    if(dig&&s.rooms>=2&&!player.auto)command(s,{type:'auto'})
    second(w)
    if(!s.sugar)empty++
    if(t===119){
      patches=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount).length
      stock=s.sugar
    }
    if(!firstFlight&&w.unlocked&&!blocked(w,site(w,'house')))firstFlight=Math.round(s.time)
  }
  return {role,stock,patches,empty,firstFlight:firstFlight??'-',workers:workers(s),lost:s.stats.lost}
}

const quick=process.argv.includes('--quick')
const starts=quick?[['lean',12,false],['crossing',73,true],['oak',42,true]]:
  ['oak','lean','crossing'].flatMap(mode=>[42,12,20,77,73,1234].flatMap(seed=>
    [false,true].map(prey=>[mode,seed,prey])))
const rows=[]
for(const [mode,seed,prey] of starts){
  const w=prepare(seed,mode,prey)
  const start={mode,seed,prey}
  if(!w){
    rows.push({...start,role:'unavailable'})
    continue
  }
  for(const role of ['general','carrier','scout']){
    rows.push({...start,at:w.tick/30,initial:site(w).sim.sugar,...play(w,role)})
  }
}
console.log('Stock and known active fruit patches after two minutes. Empty seconds and final workers over 620 seconds. First flight is earliest Pantry Lane eligibility from birth of the colony.')
console.table(rows)
