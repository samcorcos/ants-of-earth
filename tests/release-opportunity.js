// node tests/release-opportunity.js DIR
// A fresh opening with ordinary controls, the default unlocks and no time edits.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {campaign,site,workers,order,visit,launch,blocked} from '../src/campaign.js'
import {createGame,command} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {initLessons,unlocks,lockedHint} from '../src/unlocks.js'
import {residentClimate,adaptationProof} from '../src/adaptation.js'
import {lineageOrder,founders,cost} from '../src/lineage.js'
import {biasOf} from '../src/worker-traits.js'
import {inspectorHTML} from '../src/roles.js'
import {expeditionHTML,bloodlineHTML} from '../src/expedition.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
mkdirSync(dir,{recursive:true})
const save=(w,key)=>snapshot(w,'first-'+key,dir)
const atlas=(w,id=w.active)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const has=(html,key)=>html.includes('data-act="'+key+'"')
const tick=w=>run(w,1/30)
const at=w=>Math.round(w.tick/3)/10
const inspect=(s,a)=>inspectorHTML(s,a,()=>'',()=>'')

function opening(){
  const s=createGame(42),w=campaign(s),a=s.ants[0],garden=site(w,'garden')
  initLessons(s,w)
  const send=(id,repeat=false)=>{
    const f=s.foods[id]
    assert.ok(!a.inside&&dist(a,f)<530)
    command(s,f.seen?{type:repeat?'repeat':'food',id}:{type:'move',x:f.x,y:f.y,scentId:id,repeat})
  }
  send(1) // one moth
  let fed,dug,exit,sweet,auto,plan
  for(let t=0;t<30*1200;t++){
    tick(w)
    assert.ok(!s.over)
    if(!fed&&a.load==='protein'){
      command(s,{type:'feed',queue:true})
      fed=at(w)
    }
    if(!dug&&s.stats.fed){
      command(s,{type:'dig'})
      dug=at(w)
    }
    if(!exit&&s.rooms){
      command(s,{type:'exit'})
      exit=at(w)
    }
    if(exit&&!sweet&&!a.inside){
      send(0,true) // repeat peach once back on the surface
      sweet=at(w)
    }
    if(!auto&&workers(s)>=2&&!a.auto&&!a.load&&!a.haul){
      assert.ok(!lockedHint(s,w,'auto',a))
      command(s,{type:'auto'})
      auto=at(w)
    }
    if(!w.unlocked)continue
    if(!plan&&s.rooms===1){
      assert.ok(has(atlas(w),'planwork:home'))
      assert.match(order(w,'plan','home'),/Chamber/)
      plan=at(w)
    }
    if(!blocked(w,garden)){
      const menu=atlas(w,garden.id)
      assert.ok(has(menu,'found:0')&&has(menu,'found:1'))
      assert.ok(!has(menu,'lineages'))
      console.log('launch',JSON.stringify({fed,dug,exit,sweet,auto,plan,ready:at(w),sugar:s.sugar,protein:s.protein}))
      return save(w,'ready')
    }
  }
  assert.fail('No first daughter')
}

function landing(raw,index,key){
  const w=restore(raw),n=site(w,'garden')
  const offer=founders(site(w).sim,n.id)[index]
  assert.match(launch(w,n.id,index),/Queen in flight/)
  for(let t=0;t<30*40&&n.owner!=='us';t++)tick(w)
  assert.ok(has(atlas(w,n.id),'visit:garden'))
  assert.ok(!has(atlas(w,n.id),'branch:garden'))
  const saved=save(w,key+'-landing')
  assert.ok(visit(w,n.id))
  const s=n.sim,climate=cost(biasOf(s,s.ants[0]),n.id)
  assert.match(inspect(s,s.ants[0]),/Raised in generation 1/)
  assert.ok(inspect(s,s.ants[0]).includes('Local climate '+(climate>0?'+':'')+climate+'%'))
  assert.ok(!has(atlas(w),'branch:garden'))
  console.log('landing',key,at(w),offer.name,offer.upkeep,climate)
  return {saved,climate}
}

function chamber(raw,key){
  const w=restore(raw),n=site(w,'garden'),s=n.sim
  if(key==='dig'){
    assert.ok(visit(w,n.id))
    command(s,{type:'dig'})
  }
  for(let t=0;t<30*600&&!s.rooms;t++)tick(w)
  assert.equal(s.rooms,1)
  const check=restore(save(w,key+'-room'))
  assert.ok(visit(check,n.id))
  assert.ok(has(atlas(check),'delegate:garden'))
  assert.ok(has(atlas(check),'branch:garden'))
  assert.ok(has(atlas(check,'home'),'branch:home'))
  assert.ok(!has(atlas(check),'lineages'))
  assert.match(order(check,'releaseHere',n.id),/own lineage/)
  assert.equal(check.active,'home')
  assert.equal(site(check,n.id).owner,'kin')
  assert.ok(has(atlas(check,n.id),'backBranch:garden'))
  console.log('can release',key,at(w),workers(s),'workers',s.sugar,'sugar')
  return w
}

function selection(w){
  const n=site(w,'garden'),s=n.sim
  let six
  for(let t=0;t<30*1100;t++){
    if(!six&&workers(s)>=6)six=at(w)
    if(unlocks(site(w).sim,w).summer&&workers(s)>=6&&s.sugar>=4&&s.protein>=1){
      assert.ok(visit(w,n.id))
      assert.ok(has(atlas(w),'lineages'))
      console.log('selection',at(w),'six at',six,workers(s),'workers',s.sugar,'sugar')
      return save(w,'delegate-choice')
    }
    tick(w)
  }
  assert.fail('No summer unlock')
}

function family(raw,side){
  const w=restore(raw),n=site(w),s=n.sim,l=s.lineage
  const before=residentClimate(s)
  for(const step of [side,'close','era']){
    assert.ok(has(bloodlineHTML(w),'lineage:'+step))
    const action=lineageOrder(s,step)
    if(step==='era')assert.match(action,/Projection/)
  }
  assert.deepEqual(residentClimate(s),before)
  const selected=cost(l.genes.climate,n.id)
  if(has(bloodlineHTML(w),'planwork:'+n.id))order(w,'plan',n.id)
  let egg
  for(let t=0;t<30*520;t++){
    tick(w)
    assert.ok(!s.over)
    if(!egg&&s.brood.some(b=>!b.natal))egg=at(w)
    if(!l.cohort)continue
    const residents=residentClimate(s),a=s.ants.find(a=>a.number===residents.family.number&&!a.rival)
    assert.equal(cost(biasOf(s,a),n.id),selected)
    assert.equal(adaptationProof(w),undefined)
    assert.match(bloodlineHTML(w),/emerged under this projection/)
    console.log('cohort',JSON.stringify({side,egg,emerged:at(w),selected,residents,sugar:s.sugar,protein:s.protein}))
    save(w,side+'-worker')
    return selected
  }
  assert.fail('No new worker')
}

const ready=opening()
if(!process.argv.includes('--ready')){
  const shade=landing(ready,1,'delegate'),sun=landing(ready,0,'sun')
  assert.ok(shade.climate<0&&sun.climate>0)
  if(!process.argv.includes('--landing')){
    const dug=chamber(shade.saved,'dig'),auto=chamber(shade.saved,'delegate')
    assert.ok(dug.tick<auto.tick)
    const compare=selection(auto)
    assert.ok(family(compare,'canopy')<family(compare,'dune'))
  }
}
