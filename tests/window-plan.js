// node tests/window-plan.js
// All times are simulated seconds. Seek the near sweet scent at second 5.
// Teach on the second receipt and leave just outside the gate after N
// loads. At a protein pickup, queue a meal and a dig. Control branches
// either teach and leave the route alone, or never order a second action.
import assert from 'node:assert/strict'
import {command,createGame} from '../src/sim.js'
import {tick} from './relay-yard.js'
import {campaign} from '../src/campaign.js'
import {initHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {dist} from '../src/terrain.js'

function run(seed,wait){
  const s=createGame(seed),w=campaign(s),a=s.ants[0]
  initHistory(s)
  let taught,shift,queued,feed,hatch,dig,second,lesson,at120,at180,at300
  const rounded=t=>Math.round(t*10)/10
  function follow(id){
    const f=s.foods[id]
    assert.ok(dist(a,f)<530&&!a.load)
    command(s,{type:'move',x:f.x,y:f.y,scentId:id,repeat:true})
  }
  for(let i=0;i<=30*520&&!s.over;i++){
    const t=rounded(s.time)
    if(i===150)follow(0)
    if(!taught&&wait!=='untouched'&&a.career.delivered===2){
      chooseTrip(s,0,true)
      assert.ok(s.firstTrip?.repeat)
      taught=t
    }
    if(!shift&&a.career.delivered===wait&&!a.inside&&!a.load&&dist(a,s.home)<=20){
      follow(1)
      shift=t
    }
    if(shift&&!queued&&a.load==='protein'){
      command(s,{type:'feed',queue:true,resume:true})
      command(s,{type:'dig',queue:true})
      queued=t
    }
    if(s.rooms&&!dig)dig=t
    if(s.stats.fed&&!feed)feed=t
    const b=s.ants.find(a=>a.number===2&&!a.rival)
    if(b&&!second)second=t
    if(b?.career?.firstTrip&&!lesson)lesson=[t,b.career.firstTrip.source]
    if(s.issued>=3&&!hatch)hatch=t
    if(i===30*120)at120=[s.sugar,s.stats.delivered,s.rooms]
    if(i===30*180)at180=[s.sugar,s.stats.delivered,s.rooms]
    if(i===30*300)at300=[s.sugar,s.protein,s.stats.delivered,s.issued]
    if(i<30*520)tick(w)
  }
  return {seed,wait,taught,shift,queued,feed,dig,second,lesson,hatch,at120,at180,at300,
    final:[s.sugar,s.stats.delivered,s.issued,s.rooms,s.stats.lost]}
}
for(const seed of [42,20,73,77,1234,12]){
  for(const wait of [2,3,4,6,8,9,'keep','untouched'])
    console.log(JSON.stringify(run(seed,wait)))
}
