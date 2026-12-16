import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {advance,campaign,site} from '../src/campaign.js'
import {initHistory,recordHistory} from '../src/history.js'
import {initLessons} from '../src/unlocks.js'
import {woodOrder} from '../src/wood.js'
import {dump,load} from '../src/save.js'
import {dist} from '../src/terrain.js'

function play(w,until){
  const s=site(w).sim
  while(!s.over&&s.tick<Math.round(until*30)){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
  assert.equal(s.tick,Math.round(until*30))
  return s
}
function resume(w){
  const {s,realm}=load(dump({s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>
    n===site(w)?{...n,sim:undefined}:n)},muted:true,scents:true}))
  site(realm).sim=s
  return realm
}
const guard=s=>s.ants.find(a=>!a.rival&&a.number===2)
const red=s=>s.ants.find(a=>a.rival&&a.number===1)
const report=s=>red(s).reports[6]
const board=s=>s.rival.intel.board[6]
function repeat(s,f){
  command(s,f.seen?{type:'repeat',id:f.id}:{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
}
function opening(){
  const s=createGame(42,'crossing'),w=campaign(s,'guard')
  initHistory(s)
  initLessons(s,w)
  const peach=s.foods[6]
  repeat(s,peach)
  play(w,180)
  command(s,{type:'role',id:guard(s).id,role:'guard'})
  assert.match(woodOrder(s,'wood-6'),/Peach 7/)
  play(w,189+10/30)
  assert.ok(!s.ants[0].load)
  repeat(s,s.foods[1])
  play(w,194.4)
  assert.ok(!guard(s).moving&&dist(guard(s),peach)<25)
  assert.ok(report(s).lone>s.time&&red(s).task==='forage')
  assert.equal(report(s).defeat,undefined)
  play(w,196.6)
  assert.equal(red(s).task,'flee')
  assert.equal(report(s).defeat,s.time)
  assert.equal(board(s).defeat,undefined)
  play(w,199.6)
  assert.equal(board(s).defeat,report(s).defeat)
  play(w,242.9)
  assert.ok(report(s).avoid<s.time&&report(s).lone>s.time)
  assert.equal(report(s).amount,peach.amount)
  return w
}

export {play,resume,guard,red,report,board,opening}

// Allow another full round trip after the warning expires. Neither fork
// sends a fresh patrol, overrides combat, edits memory or changes stock.
function watch(origin,recall){
  const w=resume(origin),s=site(w).sim,worker=guard(s),f=s.foods[6]
  const result={order:recall?'Roam at 245':'Hold'}
  for(let i=s.tick+1;i<=420*30&&!s.over;i++){
    play(w,i/30)
    const t=Number(s.time.toFixed(2))
    if(i===245*30&&recall)woodOrder(s,'wood-roam')
    if(i===250*30)result.nextFruit=red(s).source+1
    if(i===300*30)result.health=Number(worker.health.toFixed(2))
    if(!result.warned&&board(s).guarded>s.time)result.warned=t
    if(t>=344&&!result.retry&&s.ants.some(a=>a.rival&&a.task==='forage'&&a.source===f.id))
      result.retry=t
    if(!result.lost&&!s.ants.includes(worker))result.lost=t
  }
  return {...result,remaining:f.amount,escapes:worker.career.escapes,deliveries:[s.stats.delivered,s.rival.stats.delivered]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=opening()
  for(const recall of [false,true])console.log(watch(w,recall))
}
