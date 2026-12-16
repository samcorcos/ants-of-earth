import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {nestClick,nestTargets} from '../src/nest.js'
import {mealScent} from '../src/meal-scent.js'
import {canSeek,nurserySeek as seek} from '../src/nursery-seek.js'

function until(s,done){
  for(let i=0;i<1800&&!done();i++)step(s)
  assert.ok(done(),s.time)
}
function start(){
  seek.cancel()
  mealScent.clear()
  const s=createGame(38628406),a=s.ants[0]
  campaign(s)
  const act=(type,opts)=>{seek.cancel();command(s,{type,...opts})}
  const choose=(id,repeat)=>act('move',{scentId:id,x:s.foods[id].x,y:s.foods[id].y,repeat})
  choose(0,false) // Shift-click takes one trip and leaves 01 in the chamber.
  until(s,()=>a.load==='sugar')
  act('dig',{queue:true})
  until(s,()=>s.rooms===1&&a.task==='idle')
  const lookup=()=>nestTargets(s,1366,768).find(t=>t.type==='feed')
  const begin=()=>seek.begin(s,a,true,true,act,()=>{})
  const badge=f=>{if(mealScent.observe(s,a,f))seek.observe(s,a,f)}
  const draw=(following=true)=>seek.finish(s,a,true,following,choose,()=>{})
  return {s,a,act,lookup,begin,badge,draw}
}

test('at West Bend the nursery can request one visible NW scent during a manual exit',()=>{
  const {s,a,act,lookup,begin,badge,draw}=start()
  assert.ok(canSeek(s,a))
  act('exit')
  for(let i=0;i<180;i++)step(s)
  const p=lookup()
  assert.equal(nestClick(s,p.x,p.y,1366,768).type,'seekMeal')
  assert.match(p.title,/1 trip/)
  const path=a.path
  begin()
  assert.equal(a.path,path)
  draw()
  until(s,()=>!a.inside)
  badge(s.foods[1])
  draw()
  assert.equal(a.scentId,1)
  assert.ok(!a.haul)
  until(s,()=>s.protein===1)
  assert.equal(s.stats.delivered,2)
  assert.ok(!a.haul)
})

test('a plain exit, a pinned camera, a new order and missing cues never trigger a scent job',()=>{
  const {s,a,act,begin,badge,draw}=start()
  begin()
  draw(false)
  until(s,()=>!a.inside)
  badge(s.foods[1])
  draw()
  assert.equal(a.task,'idle')
  for(const mode of ['plain','interrupt','unobserved','south']){
    act('enter')
    until(s,()=>a.inside&&a.task==='idle')
    if(mode!=='plain')begin()
    if(mode==='plain'||mode==='interrupt')act('exit')
    until(s,()=>!a.inside)
    if(mode==='south')badge(s.foods.find(f=>f.kind==='protein'&&f.y>s.home.y))
    else if(mode!=='unobserved')badge(s.foods[1])
    draw()
    assert.equal(a.task,'idle',mode)
  }
  a.haul={source:0}
  assert.ok(!canSeek(s,a))
})
