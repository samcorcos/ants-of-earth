import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/campaign.js'
import {createGame,worker,command,surface,step} from '../src/sim.js'
import {dist,point} from '../src/terrain.js'
import {cacheCount} from '../src/cache-news.js'
import {rivalObserve} from '../src/rival.js'
import {satelliteOrder} from '../src/satellite.js'

function situation(){
  const s=createGame()
  campaign(s)
  s.ants=s.ants.filter(a=>!a.rival)
  const sister=s.ants[0],p={x:520,y:1180}
  worker(s)
  worker(s)
  Object.assign(s.foods[3],{seen:true,taught:true,amount:6,x:470,y:1160})
  command(s,{type:'trail',id:3,points:[p]})
  assert.match(satelliteOrder(s,'3-at-1'),/picks fruit/)
  const r=s.satellite
  s.foods[3].amount--
  r.loads.push({})
  const a=worker(s,true),goal={x:930,y:p.y}
  Object.assign(a,{x:p.x+95,y:p.y,target:goal,path:[goal],task:'scout',source:3})
  const messages=[]
  const see=()=>rivalObserve(s,surface,(_,msg)=>messages.push(msg))
  return {s,sister,a,r,p,goal,messages,see}
}

test('smelling unattended fruit starts an actual walk even out of sight',()=>{
  const {s,a,r,p,messages,see}=situation()
  const before=point(a),stock=[s.sugar,s.rival.sugar]
  see()
  assert.deepEqual(point(a),before)
  assert.deepEqual(a.path,[p])
  assert.equal(a.load,null)
  assert.equal(a.source,-1)
  assert.equal(r.loads.length,1)
  assert.deepEqual(messages,[])
  for(let i=0;i<40&&!r.stolen;i++){
    const start=point(a)
    step(s)
    assert.ok(dist(a,start)<=70/30+.01)
    if(r.stolen)assert.ok(dist(start,p)<40)
    else assert.equal(a.load,null)
  }
  assert.equal(a.load,'sugar')
  assert.deepEqual([r.stolen,r.loads.length,r.unseen,cacheCount(r)],[1,0,1,1])
  assert.deepEqual([s.sugar,s.rival.sugar],stock)
  assert.ok(!s.events.some(e=>/Red turned|missing|Red took/.test(e.text)))
})

test('a sister can see a diversion or deter it, even without a Guard job',()=>{
  const {a,sister,p,goal,messages,see}=situation()
  Object.assign(sister,{x:p.x-100,y:p.y})
  a.visible=true
  see()
  assert.deepEqual(a.target,goal)
  sister.x=p.x-115
  see()
  see()
  assert.deepEqual(a.target,p)
  assert.deepEqual(messages,['Red turned toward the fruit cache'])
})

test('no scout can smell a missing load, see through a stone or inspect a distant stack',()=>{
  for(const problem of ['gone','stone','distant']){
    const {s,a,r,p,goal,see}=situation()
    if(problem==='gone'){
      r.loads=[]
      r.stolen=r.unseen=1
    }else if(problem==='stone'){
      s.obstacles=[{x:p.x+47,y:p.y,r:16}]
    }else{
      a.x=p.x+110
      Object.defineProperty(r,'loads',{get(){assert.fail('remote stock')}})
    }
    see()
    assert.deepEqual(a.target,goal,problem)
  }
})

test('a stack cannot divert carriers, committed workers or existing encounters',()=>{
  for(const change of [{load:'sugar'},{task:'forage'},{visiting:true},{inside:true},{raidMate:5},
    {cooldown:3},{emigrating:true},{task:'flee'},{auto:false}]){
    const {a,goal,see}=situation()
    Object.assign(a,change)
    see()
    assert.deepEqual(a.target,goal,JSON.stringify(change))
  }
})
