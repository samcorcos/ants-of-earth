import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {advance,site,visit} from '../src/campaign.js'
import {ecologyOrder,ecologyView,prepareHabitat,tickHabitat} from '../src/ecology.js'
import {rimRadius} from '../src/kitchen.js'
import {recordHistory} from '../src/history.js'
import {dump,load,loadArchive} from '../src/save.js'
import {caretakerStep} from '../src/caretaker.js'
import {command,createGame,worker,step} from '../src/sim.js'
import {windfall} from '../src/windfall.js'

const fixture=gunzipSync(readFileSync(new URL('./fixtures/saves/kitchen-v6.json.gz',import.meta.url))).toString()
function world(raw=fixture){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function pack(w){
  const n=site(w),s=n.sim
  delete n.sim
  const raw=dump({s,realm:w})
  n.sim=s
  return raw
}
function play(w,ticks){
  for(let i=0;i<ticks;i++){
    const {sim:s}=site(w)
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const house=w=>site(w,'house').sim

// At the edge of the ring, one forager approaches while a loaded sister
// leaves. Vary only the evidence at the counter, one signal at a time.
function sample(change=()=>{}){
  const s=createGame(42)
  prepareHabitat(s,'house')
  const f=s.foods[0],a=s.ants[0],b=worker(s)
  tickHabitat(s,64)
  Object.assign(f,{seen:true,amount:35})
  Object.assign(s.ecology.kitchen,{next:'north',at:65})
  Object.assign(a,{inside:false,moving:true,x:f.x+rimRadius,y:f.y,source:0,task:'forage'})
  Object.assign(b,{inside:false,moving:true,x:f.x,y:f.y,source:0,task:'home',load:'sugar'})
  change(s,a,b)
  tickHabitat(s,1)
  return s
}
test('the diner needs a visit and two moving jam workers at the rim',()=>{
  assert.equal(sample().ecology.kitchen.coveredJam,35)
  for(const change of [
    s=>s.ecology.kitchen.next=null,
    (s,a)=>a.x+=.1,
    (s,a)=>a.inside=true,
    (s,a)=>a.moving=false,
    (s,a)=>a.task='guard',
    (s,a,b)=>b.source=1,
    (s,a,b)=>b.rival=true
  ]){
    const s=sample(change)
    assert.equal(s.ecology.kitchen.coveredJam,0,String(change))
    assert.equal(s.foods[0].amount,35)
  }
  const swept=sample(s=>{
    s.ecology.exposure=99
    Object.assign(worker(s),{inside:false,x:1270,y:1150})
  })
  // The cloth is already on the tiles. An incoming lid cannot save a wipe.
  assert.ok(swept.ecology.swept)
  assert.equal(swept.ecology.kitchen.coveredJam,0)
  assert.equal(swept.foods[0].amount,0)
})

test('windfall cannot occupy a covered dish, even after all floor scent fades',()=>{
  const s=sample()
  s.trails=[]
  for(const a of s.ants)if(a.source===0)Object.assign(a,{task:'idle',source:-1,load:null})
  s.time=2041
  s.ecology.age=2041
  const bare=structuredClone(s)
  bare.ecology.kitchen.coveredJam=0
  for(const game of [bare,s])windfall(game)
  assert.equal(bare.foods[0].amount,20)
  assert.equal(s.foods[0].amount,0)
  assert.equal(s.ecology.kitchen.coveredJam,35)
  tickHabitat(s,24)
  assert.equal(s.foods[0].amount,35)
  assert.equal(s.ecology.kitchen.coveredJam,0)
  tickHabitat(s,1)
  assert.equal(s.foods[0].amount,35)
})

test('the cue can space new Auto trips without cancelling committed trips or masking traffic',()=>{
  const w=world(),s=house(w),k=s.ecology.kitchen
  assert.match(ecologyView(s).detail,/two ants meet at the rim/)
  const live=structuredClone(s.ants)
  assert.ok(ecologyOrder(s,'space'))
  assert.deepEqual(s.ants,live)
  assert.equal(k.singleFile,true)
  assert.match(ecologyView(s).detail,/One Auto trip/)
  assert.ok(ecologyOrder(s,'south'))
  const restored=world(pack(w))
  assert.ok(house(restored).ecology.kitchen.singleFile)
  for(const v of [w,restored]){
    const local=house(v)
    let shifted=false
    for(let sec=47;sec<115;sec++){
      play(v,30)
      if(local.ecology.kitchen.next==='south'&&!shifted){
        assert.ok(ecologyOrder(local,'north'))
        shifted=true
      }
    }
    assert.ok(shifted)
    assert.ok(local.ecology.success)
    assert.equal(local.ecology.kitchen.singleFile,false)
    assert.ok(local.ecology.kitchen.banked>0)
    assert.equal(local.ecology.loss,0)
    assert.equal(ecologyOrder(local,'space'),false)
  }
  assert.equal(pack(w),pack(restored))
})

test('the lid, cargo and opening survive exact saves, visits, archive restore and nest loss',()=>{
  let w=world()
  play(w,18*30-1)
  const away=world(pack(w))
  assert.ok(visit(away,'home'))
  play(w,1)
  play(away,1)
  const s=house(w),k=s.ecology.kitchen
  assert.equal(k.coveredJam,20)
  assert.equal(s.foods[0].amount,0)
  assert.equal(s.ecology.harvest+s.ants.filter(a=>!a.rival&&a.source===0&&a.load).length,16)
  assert.equal(s.ecology.swept,false)
  assert.equal(ecologyOrder(s,'hide'),false)
  assert.equal(ecologyOrder(s,'space'),false)
  assert.match(ecologyView(s).detail,/Lid on/)
  const raw=pack(w)
  const archive=loadArchive(JSON.stringify([{id:'dish',memories:[],save:JSON.parse(raw)}]))
  assert.equal(archive[0].save.s.ecology.kitchen.coveredJam,20)
  for(const change of [
    d=>d.s.foods[0].amount=1,
    d=>d.s.ecology.swept=true,
    d=>d.s.ecology.age=115,
    d=>d.s.ecology.kitchen.coveredJam=37,
    d=>d.s.ecology.kitchen.coveredJam=-1,
    d=>d.s.ecology.kitchen.singleFile='yes'
  ]){
    const corrupt=JSON.parse(raw)
    change(corrupt)
    assert.throws(()=>load(JSON.stringify(corrupt)),/Incomplete colony/)
  }
  const fallen=world(raw),dead=house(fallen)
  dead.over=true
  advance(fallen,1/30)
  assert.equal(fallen.active,'home')
  assert.equal(site(fallen,'house').owner,'wild')
  assert.equal(fallen.ledger.find(r=>r.id==='house').fall.sugar,dead.sugar)
  // A dead site stops simulating. Neither kin nor an heir can spend its jam.
  tickHabitat(dead,55)
  assert.equal(dead.foods[0].amount,0)
  assert.equal(house(world(pack(fallen))).ecology.kitchen.coveredJam,20)
  w=world(raw)
  play(w,50*30-1)
  w=world(pack(w))
  assert.equal(house(w).foods[0].amount,0)
  play(w,1)
  play(away,50*30)
  const h=house(w)
  assert.equal(h.foods[0].amount,20)
  assert.equal(h.ecology.harvest,16)
  assert.equal(h.ecology.success,false)
  assert.equal(h.ecology.kitchen.coveredJam,0)
  assert.equal(h.focus,0)
  assert.deepEqual(JSON.parse(JSON.stringify(h)),JSON.parse(JSON.stringify(house(away))))
})

test('Hide holds balancing and delegated jam trips. A hand order can still risk the counter',()=>{
  function family(hide=false){
    const w=world(),s=house(w)
    command(s,{type:'assign',id:-1})
    for(const a of s.ants.filter(a=>!a.rival)){
      command(s,{type:'role',id:a.id,role:'general'})
      Object.assign(a,{inside:false,x:s.home.x,y:s.home.y,load:null,source:-1,
        task:'idle',wait:0,path:[],outbound:null,target:null})
    }
    s.sugar=1
    s.protein=0
    if(hide)assert.ok(ecologyOrder(s,'policy'))
    return w
  }
  const seeking=s=>s.ants.some(a=>!a.rival&&a.source===0&&(a.task==='forage'||a.outbound?.job==='forage'))
  for(const keeper of [false,true]){
    const rush=family(),hidden=family(true)
    for(const w of [rush,hidden]){
      if(keeper){
        assert.ok(visit(w,'home'))
        caretakerStep(w,site(w,'house'),()=>{},true)
      }else play(w,15)
    }
    assert.ok(seeking(house(rush)))
    assert.ok(!seeking(house(hidden)))
    const s=house(hidden)
    assert.match(ecologyView(s).detail,/Auto jam trips paused/)
    assert.ok(visit(hidden,'house'))
    command(s,{type:'food',id:0})
    assert.ok(seeking(s))
    assert.equal(s.ants.find(a=>a.id===s.player).auto,false)
  }
})
