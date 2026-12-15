import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,workers,launch} from '../src/campaign.js'
import {start,play,act} from './border-run.js'
import {stamp,recount,witness,challenge,trailPermit,passText,borderCard} from '../src/border.js'
import {point} from '../src/terrain.js'
import {worker,command,createGame} from '../src/sim.js'
import {rivalObserve,rivalSense} from '../src/rival.js'
import {redGoal} from '../src/red-reserve.js'
import {satelliteOrder} from '../src/satellite.js'

test('contact changes scent, never distant enemy reports or stale observations',()=>{
 const w=start(),s=site(w).sim,b=s.border,f=s.foods[b.food],a=s.ants[0],red=s.ants[1]
 f.seen=true
 Object.assign(a,point(f))
 witness(s)
 assert.equal(b.view.marks,0)
 Object.assign(a,s.home)
 Object.assign(red,point(f))
 stamp(s,red,f)
 witness(s)
 assert.equal(b.view.marks,0)
 assert.equal(b.red,undefined)
 assert.ok(!b.ours)
 Object.assign(a,point(f))
 witness(s)
 assert.equal(b.view.marks,-1)
})

test('a plum report requires a real return, six Red residents and either discovery or the Atlas unlock',()=>{
 const w=start(),s=site(w).sim,b=s.border,f=s.foods[b.food]
 const red=s.ants[1]
 worker(s,true);worker(s,true)
 s.rival.sugar=10;s.rival.protein=2
 red.source=f.id;red.load='sugar'
 for(let i=0;i<3;i++)stamp(s,red,f)
 w.unlocked=true
 assert.ok(!challenge(w))
 recount(s,red)
 assert.ok(!challenge(w))
 worker(s,true);worker(s,true)
 assert.ok(challenge(w))
 w.unlocked=false
 assert.ok(!challenge(w))
 s.rival.seen=true
 assert.ok(challenge(w))
 assert.equal(s.rival.sugar,10)
 assert.equal(s.rival.protein,2)
 assert.equal(w.trips.length,0)
})

test('a returned scout can draw a pair to a contested source. A distant nest does not learn through the map.',()=>{
 const w=start(),s=site(w).sim,b=s.border,f=s.foods[b.food]
 const scout=s.ants[1],other=s.ants[2]
 stamp(s,s.ants[0],f)
 rivalObserve(s)
 assert.equal(rivalSense(s,other).get(f.id),undefined)
 Object.assign(scout,point(f))
 rivalObserve(s)
 assert.equal(rivalSense(s,other).get(f.id),undefined)
 Object.assign(scout,point(s.rival))
 rivalObserve(s)
 assert.equal(rivalSense(s,other).get(f.id).race,true)
 assert.equal(redGoal(s),18)
 s.time+=121
 assert.equal(redGoal(s),12)
 assert.equal(rivalSense(s,other).get(f.id).race,false)
})

test('a real harvest in seed 12 unlocks a costed field flight. Save and restore at the trigger',()=>{
 const w=start(12),s=site(w).sim
 for(let t=0;t<500;t++){act(w,t);play(w,1)}
 // Start the assignment only once the plum has actually been seen.
 play(w,1)
 for(let i=0;i<80&&!s.foods[17].seen;i++)play(w,1)
 assert.ok(s.foods[17].seen)
 command(s,{type:'assign',id:17})
 for(let i=0;i<100&&!trailPermit(w);i++)play(w,1)
 assert.ok(trailPermit(w))
 assert.ok(workers(s)<6)
 const clone=JSON.parse(JSON.stringify(w))
 for(const world of [w,clone]){
  const home=site(world).sim,{sugar,protein}=home
  assert.match(launch(world,'garden',2,true),/unavailable/)
  assert.match(launch(world,'house',0,true),/unavailable/)
  assert.match(launch(world,'house',2,true),/flight/)
  assert.equal(home.sugar,sugar-10)
  assert.equal(home.protein,protein-2)
  assert.equal(trailPermit(world),false)
  play(world,28)
  assert.equal(site(world,'house').owner,'us')
 }
 assert.deepEqual(w.log,clone.log)
})

test('opening shortcuts stay out of other local layouts and ongoing games',()=>{
 for(const mode of ['lean','crossing','natoma']){
  const s=createGame(42,mode)
  campaign(s)
  assert.equal(s.border,undefined)
 }
 const s=createGame()
 s.time=50
 campaign(s)
 assert.equal(s.border,undefined)
})

test('a premature return cannot supersede a later pickup, and a new load may close the route',()=>{
 const s=site(start()).sim,b=s.border,a=s.ants[0]
 Object.assign(a,{source:b.food,load:'sugar',crossed:{at:400,strength:3}})
 recount(s,a)
 a.crossed={at:390,strength:1}
 recount(s,a)
 assert.equal(b.ours.strength,3)
 a.crossed={at:410,strength:2}
 recount(s,a)
 assert.equal(b.ours.strength,2)
})

test('a real relay carries the mark on the fruit and reports only from the pantry',()=>{
 const w=start(),s=site(w).sim,b=s.border
 s.ants=s.ants.filter(a=>!a.rival)
 worker(s);worker(s)
 Object.assign(s.foods[b.food],{seen:true,taught:true})
 assert.match(satelliteOrder(s,b.food),/picks fruit/)
 const r=s.satellite
 const picker=s.ants.find(a=>a.id===r.outer),porter=s.ants.find(a=>a.id===r.inner)
 for(let t=0;t<100&&!porter.crossed;t++)play(w,1)
 assert.equal(porter.crossed.number,picker.number)
 const at=porter.crossed.at
 assert.equal(b.ours,undefined)
 for(let t=0;t<100&&!b.ours;t++)play(w,1)
 assert.equal(b.ours.at,at)
 assert.ok(porter.career.delivered)
})

test('first contact, tracking and its report suppress the shortcut prompt and the field action',()=>{
 const s=site(start()).sim,b=s.border
 b.view={at:0,marks:2};b.intro=0
 assert.match(borderCard(s),/See plum/)
 for(const key of ['offer','mission','report']){
  s.track={[key]:{}}
  assert.equal(borderCard(s),'')
  assert.equal(passText(s),undefined)
 }
})
