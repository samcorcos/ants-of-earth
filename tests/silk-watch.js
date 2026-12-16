// node tests/silk-watch.js
// Practice the decision at a rival's crossing. No food, weather, opponents,
// workers or spider are supplied. The matched walks differ by four map units.
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {point,dist,passable} from '../src/terrain.js'
import {visibleWeb} from '../src/webs.js'
import spider,{webHint} from '../src/mechanics/webs.view.js'

const round=x=>Math.round(x*100)/100
const advance=s=>{step(s);tickHabitat(s)}
const delays=[24,25,26,27,28,29,30]

function scout(){
  const s=createGame(2)
  prepareHabitat(s,'garden')
  // Fixed yard marker from the seed 2 scouting walk. Before sight of the
  // peach this is an ordinary ground order, with no access to its stock.
  command(s,{type:'move',x:2598,y:1139})
  for(let i=0;i<105*30&&!visibleWeb(s);i++)advance(s)
  const w=visibleWeb(s),a=s.ants[0],f=s.foods[6]
  assert.ok(w?.source===6&&f.seen&&a.task==='idle'&&a.health===1)
  const angle=Math.atan2(a.y-w.y,a.x-w.x)
  const p=d=>({x:w.x+d*Math.cos(angle),y:w.y+d*Math.sin(angle)})
  const edge=p(58),inside=p(54)
  for(const mark of [edge,inside]){
    assert.ok(dist(mark,passable(s,mark))<.01)
    assert.equal(spider.hit(s,mark),undefined)
  }
  console.log('Choice',JSON.stringify({seed:s.seed,time:round(s.time),start:point(a),edge,inside,
    web:point(w),visits:w.visits,home:round(dist(w,s.home)),foreign:round(dist(w,s.rival))}))
  return {raw:JSON.stringify(s),edge,inside,red:s.rival.stats.delivered}
}

// Compare actual rival trips and their local observations before the snag.
// Visibility to the player's scout need not match during the walk.
function traffic(s){
  return JSON.stringify([s.foods.map(f=>f.amount),s.rival.intel,s.rival.stats,
    s.ants.filter(a=>a.rival).map(a=>[a.id,a.x,a.y,a.inside,a.source,a.task,a.load,a.health,a.reports])])
}

function approach({raw,edge,inside},mode){
  const s=JSON.parse(raw),w=s.web,t=s.tick,a=s.ants[0],origin=point(a)
  const elapsed=()=>round((s.tick-t)/30)
  const observations=[],snapshots=new Map(),log={mode}
  if(mode==='pull'){
    const strand=[point(w),{x:w.x+34,y:w.y},{x:w.x-34,y:w.y}]
      .find(p=>s.ants.every(b=>b.inside||!b.visible||dist(b,p)>22))
    assert.ok(strand)
    command(s,spider.hit(s,strand))
  }else if(mode!=='stay')command(s,{type:'move',...(mode==='edge'?edge:inside)})
  for(let i=0;i<=30*delays.at(-1);i++){
    if(i===10*30&&mode!=='stay'){
      if(mode==='guard')command(s,{type:'switch',id:a.id})
      command(s,{type:'move',...origin})
    }
    if(delays.includes(i/30)){
      // A late decision can be taken away by an encounter on this very
      // ground. Keep that trial, including the injury. Do not cancel flight.
      assert.ok(a.task==='idle'&&a.health===1&&dist(a,origin)<.01||
        a.task==='flee'&&a.health<1,JSON.stringify({mode,task:a.task,health:a.health}))
      snapshots.set(i/30,JSON.stringify(s))
    }
    if(i===30*delays.at(-1))break
    advance(s)
    if(!log.arrival&&a.task==='idle'&&i<300){
      log.arrival=[elapsed(),round(dist(a,w))]
      if(mode==='guard')command(s,{type:'role',role:'guard',id:a.id})
    }
    if(mode==='guard'){
      assert.notEqual(a.reason,'Clearing silk')
      if(log.arrival&&a.task==='move'&&i<300){
        assert.ok(dist(a.target,s.home)<1)
        log.left??=elapsed()
      }
    }
    if(webHint(s)?.[1].includes('heading toward you'))log.warning??=elapsed()
    if(a.task==='flee')log.scatter??=elapsed()
    if(s.spider.cleared)log.cleared??=elapsed()
    if(w.losses)log.snatched??=elapsed()
    if(!w.losses&&(mode==='edge'||mode==='inside'))observations.push(traffic(s))
  }
  if(mode==='inside'||mode==='guard')assert.equal(log.arrival[1],54)
  if(mode==='guard')assert.ok(log.left)
  if(mode==='edge'){
    assert.equal(log.arrival[1],58)
    assert.ok(log.warning<log.scatter)
  }
  if(mode==='pull')assert.equal(log.arrival[1],0)
  console.log('Approach',JSON.stringify(log))
  return {snapshots,observations}
}

function pickup(trial,mode,delay){
  const s=JSON.parse(trial[mode].snapshots.get(delay))
  const f=s.foods[6],a=s.ants[0],before=s.rival.stats.delivered-trial.red
  assert.ok(f.seen&&f.amount)
  const stock=f.amount
  const blocked=a.task==='flee'
  if(!blocked)command(s,{type:'food',id:f.id})
  for(let i=0;i<(90-delay)*30;i++)advance(s)
  return {mode,delay,blocked,stock,before,delivered:s.stats.delivered,red:s.rival.stats.delivered-trial.red,
    escapes:a.career.escapes,left:f.amount}
}

const start=scout(),trial={red:start.red}
for(const mode of ['stay','edge','inside','pull','guard'])trial[mode]=approach(start,mode)
const rows=trial.edge.observations
const split=rows.findIndex((r,i)=>r!==trial.inside.observations[i])
assert.equal(split,-1,'A rival trip, a report or a food count already differed before contact')
console.log('Matched rival observations before the strike',rows.length)
for(const delay of delays){
  const modes=[26,28].includes(delay)?['edge','inside','stay','pull','guard']:['edge','inside']
  for(const mode of modes)console.log(JSON.stringify(pickup(trial,mode,delay)))
}
