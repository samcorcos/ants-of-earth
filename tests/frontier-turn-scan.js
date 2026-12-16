// Enumerate every integer turn inside the two ordinary snap circles. Each
// trial spends real server travel from the same earned, uncontested opening.
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,snapshot} from '../server/region.js'
import {turn as point} from '../server/natoma.js'
import {turn as ledge} from '../server/sunrise.js'
import {firstLesson} from '../src/founding-plan.js'
import {nearTurn} from '../src/frontier-aim.js'
import {riverTrip} from '../src/frontier-sunrise.js'
import {lakeTrip} from '../src/frontier-natoma.js'

function probe(to,tick,sample=false){
  const w=createRegion(42)
  const join=id=>{
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    apply(w,p,{type:'found',to:id})
    return p
  }
  const us=join(to)
  join(to+4)
  advance(w,tick)
  assert.equal(w.nodes[to-1].owner,us.id)
  const f=snapshot(w,us,to===28?2:1).grounds.find(f=>f.sites.includes(to))
  const i=f.sites.indexOf(to),seed=f.crops[i+1]
  const marker=i?ledge:point,forecast=i?riverTrip:lakeTrip
  const durations={}
  let checked=0
  const step=sample?11:1
  for(let dx=-23;dx<=23;dx+=step)for(let dy=-23;dy<=23;dy+=step){
    const p={x:marker.x+dx,y:marker.y+dy}
    if(!nearTurn(p,marker))continue
    const now=structuredClone(w)
    const send=({x,y})=>apply(now,now.players[us.id-1],{type:'forage',action:'move',to,ground:f.id,x,y})
    const post=()=>now.grounds[f.id].workers[i]
    const finish=()=>advance(now,post().leg.end-now.tick)
    const expected=forecast(f,tick,0,p)
    const tag=to+' at '+tick+' via '+p.x+','+p.y
    send(p)
    finish()
    send(seed)
    finish()
    assert.equal(now.tick,expected.pickup,tag)
    assert.equal(post().load,i+2,tag)
    while(post().leg)finish()
    const end=post()
    assert.equal(end.away,false,tag)
    assert.equal(end.earned,expected.lost?0:1,tag)
    if(expected.lost)assert.match(end.report,/Sunrise flood/,tag)
    else assert.equal(now.tick-tick,expected.seconds,tag)
    const k=expected.lost?'lost':now.tick-tick
    durations[k]=(durations[k]??0)+1
    checked++
  }
  console.log(JSON.stringify({to,tick,checked,durations}))
}

const sample=process.argv.includes('--sample')
for(const t of [0,57,60,114])probe(28,t,sample)
for(const t of [9,32,57])probe(15,t,sample)
