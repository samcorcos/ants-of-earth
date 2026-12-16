import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {northRim,rimScent,southRim} from '../src/canopy.js'
import {firstDuration,rimLesson} from '../src/first-duration.js'
import {chooseTrip} from '../src/first-trip.js'
import {firstReturn} from '../src/old-trail.js'
import {patchRoutes} from '../src/patch-routes.js'
import {command,createGame} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {restore} from './peach-pass-run.js'
import {sites} from './shaft-window-run.js'
import {play} from './shoreline-run.js'

const wait=s=>Math.ceil((1-s.brood.find(b=>b.stage==='pupa').progress)*240)

// 01 walks to the fruit then carries it around a single bend. Only the
// peach end of the rim smells fresh until a second carrier renews it.
function opening(name){
  const s=createGame(sites[name][0],'park'),w=campaign(s),a=s.ants[0],f=s.foods[0]
  assert.ok(play(w,45,()=>{
    if(dist(a,f)<32)return true
    command(s,{type:'drive',dx:1,dy:0})
    return false
  }))
  command(s,{type:'food',id:0})
  assert.ok(play(w,8,()=>a.load))
  command(s,{type:'bend',...patchRoutes(s.seed).way[1]})
  assert.ok(play(w,60,()=>a.career.delivered))
  assert.equal(rimScent(s,f,false),undefined)
  assert.ok(rimScent(s,f,true))
  return w
}

function follow(before,repeat,side){
  const w=restore(before),s=site(w).sim
  chooseTrip(s,0,repeat)
  assert.equal(!!s.firstTrip?.repeat,repeat)
  assert.ok(play(w,180,()=>s.issued===2))
  const b=s.ants.find(a=>!a.rival&&a.number===2),start=s.time
  assert.equal(b.source,0)
  assert.ok(b.path.every(p=>p.y===1200||p.y===side))
  if(side!==1200)assert.ok(b.path.some(p=>p.y===side))
  assert.ok(play(w,30,()=>b.load))
  assert.ok(b.path.every(p=>p.y===1200||p.y===side))
  if(side!==1200)assert.ok(b.path.some(p=>p.y===side))
  assert.ok(play(w,30,()=>b.career.delivered))
  assert.equal(b.career.firstTrip.source,0)
  return s.time-start
}

for(const [name,side,level] of [['north','south',1355],['canal','north',1120]]){
  test(name+' · Once can take the cloudy shortcut. Repeat follows renewed '+side+' rim scent.',()=>{
    const w=opening(name),s=site(w).sim,f=s.foods[0],emerge=wait(s)
    const before=JSON.stringify(w),once=firstDuration(s,f,emerge)
    assert.match(rimLesson(s,f,emerge),new RegExp(side+' rim.*peach'))
    assert.equal(JSON.stringify(w),before)
    assert.equal(rimLesson({...s,trails:[]},f,emerge),undefined)
    assert.equal(rimLesson(s,{...f,amount:1},emerge),undefined)
    assert.equal(firstDuration(s,f,210-s.time),undefined) // sun at departure
    const marked=restore(w),n=site(marked),draft=firstReturn(n,0)
    command(n.sim,{type:'trail',id:0,points:draft.points})
    assert.equal(rimLesson(n.sim,n.sim.foods[0],emerge),undefined)
    assert.ok(Math.abs(follow(marked,true,level)-firstDuration(s,f,emerge,draft.points))<.6)

    const faded=restore(w),idle=site(faded).sim
    assert.ok(play(faded,180,()=>wait(idle)<=1))
    assert.equal(rimLesson(idle,idle.foods[0],wait(idle)),undefined)
    assert.ok(Math.abs(follow(faded,true,1200)-once)<.6)

    command(s,{type:'repeat',id:0})
    assert.ok(play(w,180,()=>wait(s)<=1))
    const note=rimLesson(s,f,wait(s))
    assert.match(note,new RegExp('both ends.*'+side+' rim'))
    const saving=Number(note.match(/~(\d+)s/)[1])
    const shortcut=follow(w,false,1200),rim=follow(w,true,level)
    assert.ok(Math.abs(shortcut-once)<.6)
    assert.ok(Math.abs(rim-shortcut-saving)<.6)
  })
}

test('opposing scents, a stale signal and a pending new entrance have no single rim forecast',()=>{
  const s=site(opening('north')).sim,f=s.foods[0],emerge=wait(s)
  const p=northRim[0],d=dist(p,s.home)
  const trails=s.trails.concat([35,70].map(n=>({
    x:s.home.x+(p.x-s.home.x)*n/d,y:s.home.y+(p.y-s.home.y)*n/d,strength:1
  })))
  const mixed={...s,trails}
  assert.equal(rimScent(mixed,f,false).way,northRim)
  assert.equal(rimScent(mixed,f,true).way,southRim)
  assert.equal(rimLesson(mixed,f,emerge),undefined)
  assert.equal(rimLesson(s,{...f,fades:s.time+1},emerge),undefined)
  assert.equal(rimLesson({...s,ants:[{task:'shaft'}]},f,emerge),undefined)
})
