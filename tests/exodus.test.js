import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {briefScout,migrationSense,proposeMove,moveHint} from '../src/exodus.js'
import {recolonize} from '../src/recolonize.js'
import {point,dist} from '../src/terrain.js'
import {entrance} from '../src/tunnels.js'

function fixture(brood=true){
  const s=createGame(90477),r=s.rival
  campaign(s)
  const [guide,nurse]=s.ants.filter(b=>b.rival)
  r.sugar=3
  r.protein=4
  r.stats.delivered=40
  r.brood=brood?[{stage:'pupa',progress:.99}]:[]
  for(const b of [guide,nurse])Object.assign(b,{auto:false,inside:true,walked:[entrance],task:'idle'})
  Object.assign(guide,{source:12,load:'sugar',reports:{12:{amount:34,at:0}}})
  return {s,r,guide,nurse}
}

function depart(brood=true){
  const {s,guide}=fixture(brood)
  Object.assign(guide,{task:'deposit',progress:.999})
  for(let i=0;i<90;i++)step(s)
  return s
}

test('only first-hand nearby odor can redirect a scout who expects hunger',()=>{
  const {s,r,guide}=fixture(false)
  const f=s.foods[12]
  let picked
  const sniff=()=>migrationSense(s,(_s,_a,food)=>{picked=food.id})
  r.sugar=12
  briefScout(s,guide)
  Object.assign(guide,{inside:false,load:null,x:f.x,y:f.y-360,source:-1,task:'scout'})
  r.sugar=0
  sniff()
  assert.equal(picked,undefined)
  s.time=guide.scarceAt+.1
  guide.reports[12].guarded=s.time+10
  sniff()
  assert.equal(picked,undefined)
  s.time+=11
  sniff()
  assert.equal(picked,12)
  assert.equal(r.exodus,undefined)
})

test('a depleted patch, short walk, fresh colony or enough stores prevent the move',()=>{
  for(const change of [
    ({guide})=>guide.reports[12].amount=2,
    ({s})=>Object.assign(s.foods[12],point(s.rival)),
    ({r})=>r.stats.delivered=39,
    ({r})=>r.sugar=7,
    ({r})=>r.outgoing=3,
    ({s})=>s.climate={closed:true}
  ]){
    const f=fixture()
    change(f)
    proposeMove(f.s,f.guide)
    assert.ok(!f.r.exodus)
  }
})

test('a real brood escort holds development during transit and stays identical after reload',()=>{
  const s=depart(),r=s.rival,old=point(r)
  assert.equal(r.exodus.ids.length,2)
  assert.equal(s.ants.find(a=>a.emigrating==='brood').inside,false)
  assert.equal(moveHint(s),undefined)
  assert.equal(r.brood[0].progress,.99)
  const clone=JSON.parse(JSON.stringify(s))
  for(const game of [s,clone]){
    const c=game.rival
    for(let i=0;i<90*30&&c.exodus;i++)step(game)
    assert.ok(dist(c,old)>1000)
    assert.ok(dist(c,game.foods[12])<180)
    assert.equal(c.seen,false)
    assert.equal(c.brood[0].progress,.99)
    assert.ok(!game.ants.some(b=>b.rival&&(b.inside||b.emigrating)))
    assert.equal(c.protein,0)
    assert.ok(c.sugar<=2)
    for(let i=0;i<100;i++)step(game)
    assert.equal(game.ants.filter(b=>b.rival).length,3)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(clone)))
})

test('if a party is scattered, original gate survives and escorts resume duties',()=>{
  const s=depart(),r=s.rival,guide=s.ants.find(a=>a.emigrating==='queen')
  const old=point(r)
  guide.visible=true
  assert.match(moveHint(s)[0],/queen/)
  guide.cooldown=s.time+5
  for(let i=0;i<6;i++)step(s)
  assert.ok(!r.exodus&&r.deferred)
  assert.deepEqual(point(r),old)
  assert.equal(r.protein,4)
  assert.ok(s.ants.every(a=>!a.rival||a.auto&&!a.emigrating))
})

test('a new Red family can use the abandoned gate but must earn its own experience',()=>{
  const {s,r}=fixture(false)
  const old=point(r)
  Object.assign(r,{moved:{at:1},deferred:{at:2},diversions:10,exodus:{guide:99}})
  s.ants=s.ants.filter(a=>!a.rival)
  const a=createGame()
  for(let i=0;i<4;i++)worker(a,true)
  a.rival.protein=5
  a.rival.sugar=12
  const w={time:5000,nodes:[{id:'creek',sim:a,owner:'us'},{id:'desert',sim:s,owner:'us'}]}
  const run=t=>{w.time+=t;s.time+=t;recolonize(w,()=>{})}
  run(0)
  for(const key of ['moved','deferred','diversions','exodus'])assert.equal(r[key],undefined)
  run(601)
  assert.ok(s.reclaim)
  run(75)
  for(let i=0;i<1500&&s.reclaim;i++){step(s);if(i%30===0)run(0)}
  assert.ok(!s.reclaim)
  const queenGuide=s.ants.find(b=>b.rival)
  assert.ok(queenGuide)
  assert.deepEqual(point(r),old)
  briefScout(s,queenGuide)
  assert.equal(queenGuide.scarceAt,undefined)
  r.stats.delivered+=40
  briefScout(s,queenGuide)
  assert.ok(Number.isFinite(queenGuide.scarceAt))
})
