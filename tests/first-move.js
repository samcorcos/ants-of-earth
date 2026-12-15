// node tests/first-move.js [stay stone plum scout reserve both] [--save=path.json] [--two-rooms]
// The opening uses the near sweet and northwest savory scent labels.
// Diversions only use patches seen by the colony.
import {step,surface,command,createGame} from '../src/sim.js'
import {advance,site,order,campaign} from '../src/campaign.js'
import {recordHistory,initHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {searchOrder,searchHTML} from '../src/resettle.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

function tick(w,s){
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
function opening(twoRooms){
  const s=createGame(42,'oak')
  initHistory(s)
  const w=campaign(s,'trail'),a=s.ants.find(v=>v.id===s.player)
  function until(fn){
    while(!fn()){
      assert.ok(s.time<1000,'Could not reach a shelter choice')
      tick(w,s)
    }
  }
  function scent(id){
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y})
    until(()=>f.seen)
    command(s,{type:'food',id})
  }
  scent(0)
  until(()=>s.stats.delivered)
  command(s,{type:'exit'})
  until(()=>!a.inside)
  scent(1)
  until(()=>a.inside&&a.load)
  command(s,{type:'feed'})
  until(()=>s.stats.fed)
  command(s,{type:'dig'})
  until(()=>s.time>=74)
  chooseTrip(s,1)
  until(()=>s.rooms===1)
  if(twoRooms){
    command(s,{type:'dig'})
    until(()=>s.rooms===2)
  }
  command(s,{type:'auto'})
  until(()=>s.tick%30===0&&searchHTML(s,key=>key).includes('resettle:2'))
  return w
}

function compare(w,plan){
  const s=site(w).sim,base=s.stats.delivered
  const digAt=Math.max(s.time+46,558)
  let dug=s.rooms>=2,handled=false,reserve=false,empty=0,through=0,minute10='-'
  if(plan!=='stay'){
    searchOrder(s,plan==='plum'?'0':'2',surface)
    assert.ok(s.searchNest,'No available crew')
    command(s,{type:'follow',id:s.searchNest.ids[0]})
  }
  while(s.tick<1800*30&&!s.over){
    if(!dug&&s.time>=digAt){
      command(s,{type:'dig'})
      dug=true
    }
    if(!handled&&s.rooms===2&&!s.searchNest){
      if(plan==='scout'||plan==='both')command(s,{type:'role',id:s.player,role:'scout'})
      else command(s,{type:'auto'})
      handled=true
    }
    if((plan==='reserve'||plan==='both')&&!reserve&&w.unlocked){
      order(w,'reserve','home')
      reserve=true
    }
    if(s.history.holding)through++
    tick(w,s)
    if(!s.sugar)empty++
    if(s.tick===600*30)minute10=s.sugar
  }
  return {plan,minute10,settled:Math.floor(s.relocated?.at)||'-',sugar:s.sugar,workers:s.ants.filter(a=>!a.rival).length,
    deliveries:s.stats.delivered-base,deaths:s.stats.lost,emptySeconds:Math.round(empty/30),heatSeconds:Math.round(through/30),won:s.history.won}
}

const args=process.argv.slice(2),file=args.find(a=>a.startsWith('--save='))
const plans=args.filter(a=>!a.startsWith('--'))
const all=['stay','stone','plum','scout','reserve','both']
for(const plan of plans)assert.ok(all.includes(plan),'Unknown plan '+plan)
const w=opening(args.includes('--two-rooms'))
console.log('First inspection offered at',Math.floor(w.time),'seconds')
const rows=(plans.length?plans:all).map(plan=>compare(structuredClone(w),plan))
console.table(rows)
if(!args.includes('--two-rooms')&&rows.some(r=>r.plan==='stone')&&rows.some(r=>r.plan==='both')){
  const unprepared=rows.find(r=>r.plan==='stone'),prepared=rows.find(r=>r.plan==='both')
  assert.ok(unprepared.settled!=='-'&&prepared.settled===unprepared.settled,'Expected the same successful move')
  assert.ok(!unprepared.won&&prepared.won,'Reassess the heat-watch reversal')
  assert.ok(prepared.emptySeconds<unprepared.emptySeconds,'Check the reserve and scout payoff')
}
if(file){
  const n=site(w),s=n.sim
  delete n.sim
  writeFileSync(file.slice(7),JSON.stringify({s,realm:w,muted:true,scents:true}))
}
