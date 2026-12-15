// node tests/district-race.js
// A public route preview compares pace laws separately from actual races.
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register} from '../server/region.js'
import {habitat,spot,outwardPace} from '../server/habitat.js'

const paths=[]
for(const cover of ['scrub','roots','marsh']){
  for(let v=0;v<16;v++){
    const land=habitat(cover+'-1-'+v)
    land.gates.forEach((g,i)=>{
      const path=[g,land.steps[i],land.crops[0]].filter(Boolean)
      const legs=path.slice(1).map((q,j)=>Math.hypot(path[j].x-q.x,path[j].y-q.y))
      paths.push({cover,legs})
    })
  }
}
const models={
  legacy:b=>outwardPace(b,false),
  linear:b=>1+Math.sign(b)*Math.min(.2,.0025*Math.abs(b)),
  quadratic:b=>1+Math.sign(b)*Math.min(.3,.000035*b*b),
  district:b=>outwardPace(b,true)
}
const forecast=[]
for(const [model,pace] of Object.entries(models)){
  const eta=(p,b)=>p.legs.reduce((t,d)=>t+Math.ceil(d/(48*pace(b))),0)
  let prior=0
  for(let gen=1;gen<=4;gen++){
    // Zero draw for each generation. Repeated Sun, then a hypothetical
    // Mixed daughter. Count gates, not population-weighted probabilities.
    const bias=Math.round((prior+100)/2),mixed=Math.round(bias/2)
    const count=test=>paths.filter(test).length
    forecast.push({model,gen,bias,
      faster:count(p=>eta(p,bias)<eta(p,prior)),
      slowerWet:count(p=>eta(p,-bias)>eta(p,-prior)),
      mixedKeepsDryImprovesWet:count(p=>eta(p,mixed)===eta(p,bias)&&eta(p,-mixed)<eta(p,-bias)),
      dryAtMost9:count(p=>p.cover==='scrub'&&eta(p,bias)<=9),
      wetAtMost7:count(p=>p.cover==='marsh'&&eta(p,bias)<=7)})
    prior=bias
  }
}
console.table(forecast)

// Two registered colonies start from the same live Folsom Lake. Native AI
// keeps operating. Rival and owner start together unless given a head start.
const w=createRegion(42),a=register(w),b=register(w)
const gate=18,other=13
const {local,i}=spot(w,w.nodes[gate-1])
const land=habitat(local.code)
for(const [player,to] of [[a,gate],[b,other]]){
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,player,{type:'yard',action})
  apply(w,player,{type:'found',to})
}
const field=(to,action)=>({type:'forage',action,to,ground:local.id})
const move=(to,food=0)=>({...field(to,'move'),...land.crops[food]})
apply(w,a,move(gate,2))
advance(w,15)
apply(w,a,field(gate,'teach'))
advance(w,105)
assert.equal(a.skill.roads.from,gate)
const checkpoint=JSON.stringify(w)

function race(mates,lead,weather){
  let world=JSON.parse(checkpoint)
  const wait=t=>advance(world,t-world.tick)
  const worker=()=>world.grounds[local.id].workers[i]
  const us=()=>world.players[a.id-1]
  const them=()=>world.players[b.id-1]
  for(const [j,t] of [120,180].entries()){
    wait(t)
    if(mates[j]){
      apply(world,us(),{type:'rear',to:gate,source:mates[j]})
      world=JSON.parse(JSON.stringify(world))
    }
  }
  apply(world,us(),field(gate,'home'))
  const starts=Array.from({length:6},(_,j)=>240+j*120)
  const races=weather==='both'?starts.flatMap(t=>[t,t+75]):starts
  const before=worker().earned,trips=worker().trips
  const legs={}
  for(const t of races){
    wait(t-lead)
    assert.equal(world.nodes[gate-1].owner,a.id)
    assert.equal(world.nodes[other-1].owner,b.id)
    assert.ok(world.grounds[local.id].ready[0]<=world.tick)
    apply(world,them(),move(other))
    wait(t)
    apply(world,us(),move(gate))
    const leg=worker().leg
    assert.ok(!leg.blocked)
    legs[land.moist(t)?'wet':'dry']=leg.end-t
    wait(t+26)
  }
  return {mates:mates.join(' + ')||'founder',lead,weather,...legs,races:races.length,
    won:worker().trips-trips,credited:worker().earned-before,stock:us().stock}
}
const table=[]
for(const lead of [0,1,3]){
  const rows=[[],['sun'],['sun','sun']].map(mates=>race(mates,lead,'dry'))
  assert.deepEqual(rows.map(r=>r.dry),[9,8,7])
  if(lead===0)assert.ok(rows[1].stock>rows[2].stock)
  if(lead===1)assert.ok(rows[1].stock<rows[2].stock)
  if(lead===3)assert.ok(rows.every(r=>!r.won)&&rows[0].stock>rows[1].stock)
  table.push(...rows)
}
const both=[[],['sun'],['sun','sun'],['sun','shade'],['sun','mixed']].map(mates=>race(mates,0,'both'))
assert.ok(both.at(-1).won>both[1].won)
console.table([...table,...both])
