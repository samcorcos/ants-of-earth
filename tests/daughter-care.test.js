import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,advance,order,launch,visit,workers} from '../src/campaign.js'
import {caretakerStep,delegateHTML} from '../src/caretaker.js'
import {createGame,step,worker} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {mature} from '../src/mature.js'

function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}

test('fifteen minutes at the new Rose Garden opens a room while Oak keeps sugar',()=>{
  const home=mature(42).s,w=campaign(home)
  assert.equal(site(w).firstRoom,undefined)
  assert.match(launch(w,'garden',0),/flight/)
  const rose=site(w,'garden')
  for(let i=0;i<60*30&&!rose.sim;i++)tick(w)
  assert.ok(visit(w,'garden'))
  assert.match(delegateHTML(w,rose),/Leave the first chamber to me/)
  const s=rose.sim
  let min=home.sugar,digging=false
  for(let i=0;i<15*60*30;i++){
    tick(w)
    min=Math.min(min,home.sugar)
    if(!digging&&s.ants.some(a=>!a.rival&&a.auto&&a.task==='dig'))digging=true
  }
  assert.equal(w.active,'garden')
  assert.ok(min>0)
  assert.ok(!s.over&&workers(s)>0)
  assert.equal(s.rooms,1)
  assert.equal(s.capacity,7)
  assert.ok(digging)
  assert.equal(rose.firstRoom,undefined)
  assert.equal(rose.delegated,undefined)
  assert.doesNotMatch(delegateHTML(w,rose),/manualRoom/)
})

function family(){
  const w=campaign(createGame(42)),n=site(w,'garden'),s=createGame(13)
  w.unlocked=true
  Object.assign(n,{sim:s,owner:'us',firstRoom:true})
  worker(s)
  s.sugar=8
  for(const a of s.ants)a.auto=true
  return {w,n,s}
}
const check=(w,n)=>caretakerStep(w,n,()=>{})
const digs=s=>s.ants.filter(a=>!a.rival&&a.job==='dig').length

test('starter order only assigns one idle General, after priorities and weather clear',()=>{
  const {w,n,s}=family()
  s.sugar=7
  check(w,n)
  assert.equal(digs(s),0)
  s.sugar=8;s.focus=0
  check(w,n)
  assert.equal(digs(s),0)
  s.focus=-1
  w.climateStart=4500;w.time=8500
  check(w,n)
  assert.equal(digs(s),0)
  w.time=10400
  const [a,b]=s.ants.filter(a=>!a.rival)
  a.auto=false;b.load='sugar'
  check(w,n)
  assert.equal(digs(s),0)
  b.load=null
  check(w,n);check(w,n)
  assert.equal(digs(s),1)
  assert.equal(b.job,'dig')
  assert.equal(b.auto,true)
  assert.equal(a.auto,false)
  assert.equal(s.sugar,8)
  assert.equal(n.delegated,undefined)
})

test('opting out persists across visits and reload, independent of full delegation or a manual plan',()=>{
  for(const kind of ['manualRoom','plan','delegate']){
    const {w,n,s}=family()
    if(kind==='plan')visit(w,n.id)
    order(w,kind,n.id)
    assert.equal(n.firstRoom,undefined)
    if(kind==='delegate'){
      assert.equal(n.delegated,'standing')
      order(w,kind,n.id)
    }
    if(kind==='plan'){
      assert.equal(s.buildTo,1)
      order(w,kind,n.id)
    }
    const copy=JSON.parse(JSON.stringify(w))
    visit(copy,'home');visit(copy,n.id)
    const garden=site(copy)
    check(copy,garden)
    assert.equal(digs(garden.sim),0)
  }
})
