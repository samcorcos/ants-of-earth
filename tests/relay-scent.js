// node tests/relay-scent.js [Oak-860.json]
// The same marked cache and two workers. Change the post, the length of
// the watch, the chosen turn or whether to tie up a crew in the first place.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {dist,point} from '../src/terrain.js'
import {command} from '../src/sim.js'
import {satelliteOrder,relayOffer} from '../src/satellite.js'
import {opening,restore,tick} from './relay-yard.js'

const raw=process.argv[2]?readFileSync(process.argv[2]):opening(860)
const turn={x:1750,y:1062},hold={x:1718,y:1116}
function run(choice,cache=turn,post,release=39){
  const w=restore(raw),s=site(w).sim,start=w.tick,me=s.ants.find(a=>a.id===s.player)
  const now=()=>+((w.tick-start)/30).toFixed(2)
  const f=s.foods[17]
  command(s,{type:'trail',id:17,points:[cache]})
  const {picker,porter}=relayOffer(s,f)
  if(choice!=='ordinary')assert.match(satelliteOrder(s,'17-at-1'),/#04 picks fruit · #03 hauls/)
  const r=s.satellite
  if(post)command(s,{type:'move',...post})
  const row={choice,cache,post,drops:[],passed:[],stored:[],turns:[],thefts:[],redPaid:[],contact:[]}
  let guarding=0,carrying=false
  const received=[s.stats.delivered,s.rival.stats.delivered]
  const state=new Map()
  for(let i=0;i<65*30;i++){
    if(post&&i===release*30&&!me.auto)command(s,{type:'auto'})
    if(!me.auto)guarding++
    const left=picker.career.relayed||0,collected=r?.passed,taken=r?.stolen
    const held=porter.career.delivered
    for(const a of s.ants){
      const old=state.get(a)??{}
      Object.assign(old,point(a),{inside:a.inside,load:a.load,delivered:a.career.delivered,escapes:a.career.escapes})
      state.set(a,old)
    }
    tick(w)
    if(!r)continue
    if(picker.career.relayed>left)row.drops.push(now())
    if(r.passed>collected){row.passed.push(now());carrying=true}
    if(carrying&&porter.career.delivered>held)row.stored.push(now())
    if(!porter.load)carrying=false
    for(const a of s.ants){
      const old=state.get(a)
      if(!old)continue
      if(a.career.escapes>old.escapes&&dist(a,cache)<180)
        row.contact.push([now(),a.rival?'Red':'ours',a.number,old.load,+a.health.toFixed(2)])
      if(!a.rival)continue
      if(a.reason==='Checking a fruit cache'&&!old.detour){
        old.detour=true
        row.turns.push([now(),a.number,Math.round(dist(a,cache))])
        assert.ok(!a.load&&dist(a,cache)>=40&&dist(a,cache)<110)
      }
      if(r.stolen>taken&&!old.load&&a.load==='sugar'&&a.source===-1){
        assert.ok(dist(old,cache)<40)
        row.thefts.push([now(),a.number])
        old.took=true
      }
      if(old.detour&&!old.inside&&!a.inside)assert.ok(dist(old,a)<=5)
      if(old.took){
        if(a.career.delivered>old.delivered)row.redPaid.push([now(),a.number])
        if(!a.load)old.took=false
      }
    }
    if(!s.satellite&&!row.end)row.end=[now(),s.lastRelay.text,s.lastRelay.lost]
  }
  Object.assign(row,{manual:guarding/30,delivered:s.stats.delivered-received[0],
    redDelivered:s.rival.stats.delivered-received[1],sugar:s.sugar,redSugar:s.rival.sugar,left:f.amount})
  console.log(JSON.stringify(row))
  return row
}
const leave=run('leave')
const wide=run('too far',turn,{x:1614,y:1118})
const guard=run('watch',turn,hold)
const short=run('leave early',turn,hold,18)
const intercept=run('intercept',turn,{x:1710,y:990})
const back=run('short haul',{x:1690,y:1072})
const old=run('old turn',{x:1786,y:1054})
run('ordinary')
for(const branch of [wide,guard,short,intercept])assert.deepEqual(branch.drops,leave.drops)
for(const branch of [leave,wide]){
  assert.equal(branch.stored.length,1)
  assert.equal(branch.turns.length,1)
  assert.equal(branch.thefts.length,1)
  assert.equal(branch.redPaid.length,1)
  assert.ok(branch.turns[0][0]<branch.thefts[0][0]&&branch.thefts[0][0]<branch.redPaid[0][0])
}
for(const branch of [guard,intercept,back]){
  assert.equal(branch.stored.length,2)
  assert.equal(branch.thefts.length,0)
  assert.ok(branch.sugar>leave.sugar&&branch.redSugar<leave.redSugar)
}
assert.ok(short.manual<guard.manual&&short.thefts[0][0]>short.manual)
assert.notEqual(leave.thefts[0][1],short.thefts[0][1])
assert.equal(guard.manual,wide.manual)
assert.equal(guard.contact.length,0)
assert.ok(intercept.contact.some(c=>c[1]==='Red'))
assert.ok(old.thefts[0][0]<22)
