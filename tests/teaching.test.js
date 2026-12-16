import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {recordFieldNotes,notesHTML} from '../src/fieldnotes.js'
import {expeditionHTML,restartHTML} from '../src/expedition.js'
import {queenOrder} from '../src/queens.js'
import {lineageOrder} from '../src/lineage.js'
import {followRim,southRim} from '../src/canopy.js'
import {deck,prepareSunrise} from '../src/sunrise.js'
import {ledgeReturn} from '../src/sunrise-scent.js'

function ready(species='trail'){
  const s=createGame(42)
  for(let i=0;i<5;i++)worker(s)
  s.sugar=30
  s.protein=10
  s.stats.fed=10
  const w=campaign(s,species)
  return {s,w,n:site(w)}
}

test('queen succession needs two local cohorts, including a worker from the new queen',()=>{
  const {s,w,n}=ready()
  const migrant=s.ants[0]
  migrant.origin='Rose Garden'
  migrant.career.homeSeed=73
  assert.match(queenOrder(w,'0'),/model generation/)
  worker(s,false,s.brood[0]) // A worker from an egg laid before the change.
  recordFieldNotes(w,n)
  assert.ok(!w.observations?.sisters)
  worker(s)
  recordFieldNotes(w,n)
  assert.equal(w.observations.sisters.count,2)
  const book=notesHTML(s,structuredClone(w))
  assert.match(book,/Same nest, new queen/)
  assert.match(book,/Worker 02 kept her original traits/)
  assert.doesNotMatch(book,/different fathers|older, larger|next family emerged/)
})

test('an imported worker or a later projection cannot establish local queen turnover',()=>{
  for(const cause of ['transfer','projection']){
    const {s,w,n}=ready()
    queenOrder(w,'0')
    if(cause==='projection')assert.match(lineageOrder(s,'era'),/Projection/)
    else {
      s.ants=s.ants.filter(a=>a.rival||a.id===s.player)
      s.ants[0].origin='Rose Garden'
      s.ants[0].career.homeSeed=73
    }
    worker(s)
    recordFieldNotes(w,n)
    assert.ok(!w.observations?.sisters)
  }
})

test('the player sees simulated ranges while choosing the species and the next settlement',()=>{
  assert.match(restartHTML('guard'),/study sites below are real.*California map are imagined/)
  for(const [kind,name] of [['guard','Formica rufa'],['fungus','Atta cephalotes']]){
    const {w}=ready(kind)
    const html=expeditionHTML(w,'garden')
    const note='At Rose Garden, <i>'+name+'</i> is a simulated introduction.'
    assert.ok(html.includes(note))
    assert.ok(html.indexOf(note)<html.indexOf('Follow queen'))
    assert.match(expeditionHTML(w,'desert'),/At Mojave Wash, .*simulated introduction/)
  }
  assert.doesNotMatch(expeditionHTML(ready().w,'garden'),/simulated introduction/)
})

function marks(from,to,steps){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)
  return steps.map(t=>({x:from.x+dx*t/d,y:from.y+dy*t/d,strength:1}))
}

test('a local scent points to a possible detour at the entrance or pickup',()=>{
  const s=createGame(42,'park'),peach=s.foods[0]
  peach.seen=true
  s.trails=marks(s.home,southRim[0],[28,68])
  assert.match(followRim(s,{},peach,true).reason,/south rim scent by the entrance/)
  assert.ok(!followRim(s,{load:'sugar'},peach,true))
  s.trails=marks(peach,southRim[1],[28,68])
  assert.match(followRim(s,{load:'sugar'},peach,true).reason,/south rim scent at the peach/)

  const creek=createGame(42)
  prepareSunrise(creek)
  const f=creek.foods[12],a={auto:true,load:f.kind,x:f.x,y:f.y}
  f.seen=f.taught=true
  creek.ecology={phase:'Flood'}
  creek.trails=marks(f,deck[1],[28,68,120])
  const choice=ledgeReturn(creek,a,f,deck)
  assert.match(choice.reason,/ledge scent at pickup · trying Sunrise/)
  assert.deepEqual(choice.path.at(-1),creek.home)
  assert.ok(!ledgeReturn(creek,{...a,x:a.x+5},f,deck))
})
