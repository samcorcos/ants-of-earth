import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {earlyMealGoal,nurseryReadout} from '../src/early-nursery.js'
import {chooseTrip,firstTripHTML,handoffGoal} from '../src/first-trip.js'
import {play} from './shoreline-run.js'

function fresh(){
  const s=createGame(42),w=campaign(s),a=s.ants[0]
  const until=(fn,limit=90)=>assert.ok(play(w,limit,fn),a.task+' at '+s.time)
  const read=inside=>nurseryReadout(s,sec=>sec+'s',inside)
  return {s,w,a,until,read}
}

test('the opening distinguishes a load from a meal and a pupa from her hungry sister',()=>{
  const {s,a,read,until}=fresh()
  assert.match(read(),/02 · Pupa<strong>180s.*03 · Larva<strong>Needs protein/)
  assert.doesNotMatch(read(true),/02 · Pupa/)
  const f=s.foods[1]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id})
  until(()=>a.load)
  assert.match(read(),/03 · Larva<strong>On the way/)
  assert.doesNotMatch(read(),/Fed by/)
  until(()=>s.stats.delivered)
  until(()=>a.task==='idle')
  assert.match(read(),/03 · Larva<strong>Meal ready/)
  assert.equal(earlyMealGoal(s,a)[2],'feed')
  command(s,{type:'feed',queue:true})
  until(()=>a.task==='feed')
  assert.match(read(),/03 · Larva<strong>Feeding · 01/)
  until(()=>s.stats.fed)
  assert.match(read(),/02 · Pupa<strong>1\d\ds.*03 · Fed by 01<strong>240s/)
  assert.equal(earlyMealGoal(s,a),undefined)
  until(()=>s.issued===2,180)
  assert.doesNotMatch(read(),/02 · Pupa/)
  assert.match(read(),/03 · Fed by 01/)
  until(()=>s.issued===3,150)
  assert.equal(read(),undefined)
})

test('a queued stop can be skipped without implying a worker is developing',()=>{
  const {s,a,read,until}=fresh(),f=s.foods[1]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  until(()=>a.load)
  const stop=()=>command(s,{type:'feed',queue:true,resume:true})
  stop()
  assert.match(read(),/Meal queued/)
  stop()
  until(()=>s.stats.delivered)
  assert.match(read(),/Meal ready/)
  assert.equal(s.stats.fed,0)
  assert.equal(earlyMealGoal(s,a),undefined)
  assert.equal(a.haul.source,f.id)
})

test('walking to Peach and pressing E unlocks Repeat only after bringing the load home',()=>{
  const {s,w,a,until}=fresh(),f=s.foods[0]
  const drive=(dx,dy,n)=>{
    for(let i=0;i<n;i++){
      command(s,{type:'drive',dx,dy})
      play(w,1/30)
    }
  }
  drive(0,-1,62)
  drive(1,0,55)
  until(()=>{
    if(Math.hypot(f.x-a.x,f.y-a.y)<70)return true
    command(s,{type:'drive',dx:f.x-a.x,dy:f.y-a.y})
  },8)
  assert.ok(f.seen)
  command(s,{type:'food',id:f.id})
  until(()=>a.load)
  assert.ok(!a.haul)
  assert.equal(firstTripHTML(s,site(w)),'')
  chooseTrip(s,f.id,true)
  assert.ok(!s.firstTrip)
  command(s,{type:'bend',x:1150,y:900})
  until(()=>a.career.delivered)
  until(()=>a.task==='idle')
  const lesson=handoffGoal(s,a,true)
  assert.equal(lesson?.[2],'teachFirst:0',JSON.stringify(lesson))
  assert.match(firstTripHTML(s,site(w)),/Repeat Peach.*Teach this bend/)
  assert.ok(!f.planned)
  chooseTrip(s,f.id,true)
  assert.ok(s.firstTrip.repeat)
  until(()=>s.issued===2,180)
  const b=s.ants.find(x=>x.number===2&&!x.rival)
  assert.equal(b.haul?.source,0)
  until(()=>b.career.delivered)
  assert.equal(b.career.firstTrip.patch,'peach')
  assert.equal(a.career.delivered,1)
})
