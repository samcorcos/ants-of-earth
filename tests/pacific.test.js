import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {advancePacific,launchPacific,choosePacific,watchPort,portReason} from '../src/pacific.js'
import {pacificWatch,inBand} from '../src/pacific-pace.js'
import {veterans} from '../src/founding-plan.js'
import {layout} from '../src/pacific-site.js'

function fixture(){
  const w=campaign(createGame(42))
  const coast=site(w,'coast')
  coast.owner='us'
  coast.sim=createGame(104)
  prepareHabitat(coast.sim,'coast')
  coast.sim.lineage=createLineage('trail')
  Object.assign(coast.sim,{sugar:18,protein:3})
  coast.sim.ecology.success=true
  site(w).sim.history.won=true
  w.won=true
  w.finale={status:'won',id:'relay'}
  return w
}
function go(w,ticks){
  for(let i=0;i<ticks;i++){w.tick++;advancePacific(w,1/30)}
}
function travel(id,month,choice){
  const w=fixture()
  assert.equal(launchPacific(w,id,month,choice),'')
  go(w,45*30)
  return w
}

test('watch requires victory, living port, beach mastery and one payment',()=>{
  const w=fixture(),n=site(w,'coast')
  w.won=false
  assert.match(portReason(w),/finale/)
  assert.match(launchPacific(w,'hilo',10),/finale/)
  w.won=true
  for(const owner of ['kin','red','wild']){
    n.owner=owner
    assert.match(portReason(w),/Reclaim/)
  }
  n.owner='us'
  n.sim.ecology.success=false
  assert.match(portReason(w),/Master/)
  n.sim.ecology.success=true
  n.sim.protein=0
  assert.match(portReason(w),/Reserve/)
  n.sim.protein=3
  assert.match(launchPacific(w,'__proto__',10),/Choose/)
  const proof=veterans(w),home=structuredClone(site(w))
  assert.equal(launchPacific(w,'hilo',10),'')
  assert.match(launchPacific(w,'honolulu',5),/already/)
  assert.deepEqual(veterans(w),proof)
  assert.deepEqual(site(w),home)
  assert.equal(n.sim.sugar,10)
  assert.equal(n.sim.protein,2)
  go(w,45*30-1)
  assert.equal(w.pacific.phase,'voyage')
  assert.equal(w.pacific.sim,undefined)
  go(w,1)
  assert.equal(w.pacific.sim.lineage.generation,n.sim.lineage.generation+1)
  assert.equal(w.nodes.length,7)
})

test('month and coast reverse the winner through actual deliveries',()=>{
  for(const id of ['hilo','honolulu'])for(const month of [5,10]){
    const wins=id==='hilo'&&month===10?'road':'beach'
    for(const route of ['road','beach']){
      const w=travel(id,month,route),p=w.pacific
      go(w,120*30)
      assert.equal(p.sim.stats.delivered,2)
      assert.equal(p.history[0].early,route===wins)
      assert.equal(p.residents,route===wins?3:2)
      assert.equal(watchPort(w).credit,route===wins)
      assert.equal(watchPort(w).debt,route===wins?0:3)
    }
  }
})

test('a failed first route teaches a later season, with reload and no repeated subsidy',()=>{
  const w=travel('hilo',10,'auto')
  go(w,40*30)
  const copy=JSON.parse(JSON.stringify(w))
  for(const state of [w,copy]){
    go(state,90*30)
    const p=state.pacific,n=site(state,'coast')
    assert.equal(p.learned[10],'road')
    assert.equal(p.residents,2)
    pacificWatch(n.sim,n.sim.ecology,0)
    assert.equal(n.sim.sugar,7)
    go(state,150*30)
    pacificWatch(n.sim,n.sim.ecology,0)
    assert.equal(n.sim.ecology.secured,true)
    assert.equal(watchPort(state).secured,1)
    go(state,150*30)
    assert.equal(p.history[2].early,true)
    assert.equal(p.history[2].route,'road')
    assert.equal(watchPort(state).credit,false)
    assert.equal(p.residents,2)
  }
  assert.equal(JSON.stringify(copy.pacific),JSON.stringify(w.pacific))
})

test('one-season orders wait for the next run and cannot credit a replacement port',()=>{
  const w=travel('hilo',5,'road')
  go(w,15*30)
  choosePacific(w,'road')
  assert.equal(w.pacific.month,5)
  site(w,'coast').sim.seed++
  go(w,256*30)
  assert.equal(watchPort(w),null)
  assert.equal(w.pacific.history[1].route,'road')
  assert.equal(w.pacific.choice,'auto')
  assert.equal(site(w,'coast').sim.pacificWatch.credit,false)
})

function onLand({shore},x,y){
  let land=false
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i]
    if((a.y>y)!==(b.y>y)&&x<a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))land=!land
  }
  return land
}

test('each worker stays on mapped land and rainfall alone reverses the Hilo time advantage',()=>{
  function walk(id,route,mm){
    const w=travel(id,10,route),p=w.pacific,place=layout(id,10)
    if(mm!==undefined)p.sim.pacific.mm=mm
    let wet=0,dry=0
    for(let i=0;i<120*30&&!p.history.length;i++){
      go(w,1)
      const a=p.sim.ants.find(a=>a.id===p.sim.player)
      if(a.inside)continue
      assert.ok(onLand(place,a.x,a.y),id+' '+route+' crossed the sea')
      if(inBand(place,a.x,a.y))wet++
      else dry++
    }
    assert.ok(wet>0)
    assert.equal(dry>0,route==='road')
    return p.history[0].seconds
  }
  assert.ok(walk('hilo','road')<walk('hilo','beach'))
  assert.ok(walk('honolulu','beach')<walk('honolulu','road'))
  const dry=layout('honolulu',10).mm
  assert.ok(walk('hilo','beach',dry)<walk('hilo','road',dry))
})
