// node tests/trail-path-run.js
// Both branches start from the same earned desktop expansion start.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mature} from './mature.js'
import {advance,site,visit,order,campaign,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {describePath} from '../src/trail-path.js'
import {choosePath} from '../src/paths.js'

export function train(starting,id){
  const w=campaign(structuredClone(starting),'trail')
  const sim=k=>site(w,k).sim
  const home=sim('home'),departure=w.tick
  order(w,'reserve','home')
  launch(w,'house',0)
  while(!sim('house')&&w.tick-departure<60*30){
    step(home);recordHistory(home);advance(w,1/30)
  }
  const house=sim('house')
  assert.ok(house)
  const start=w.tick
  choosePath(w,id)
  assert.equal(w.path.id,id)
  function until(done,limit=120){
    for(let i=0;!done()&&i<limit;i++){
      for(let j=0;j<30;j++){
        const current=site(w).sim
        step(current);recordHistory(current);advance(w,1/30)
      }
    }
    assert.ok(done(),String(done))
  }
  for(const name of ['home','house']){
    visit(w,name)
    const s=sim(name),need=id==='trunk'?1:2
    const choices=()=>s.foods.filter(f=>f.seen&&f.amount>=3&&!f.heavy&&!(f.alarm>s.time))
    const crew=()=>s.ants.filter(a=>!a.rival&&!a.haul&&!a.load&&!a.visiting&&a.health>=.8&&['idle','move','scout','forage'].includes(a.task))
    until(()=>choices().length>=need&&crew().length>=need,420)
    const workers=crew().slice(0,need)
    for(const [i,f] of choices().slice(0,need).entries()){
      const a=workers[i]
      command(s,{type:'switch',id:a.id})
      command(s,{type:'trail',id:f.id,points:[]})
      command(s,{type:'repeat',id:f.id})
      assert.ok(a.haul,s.message)
    }
    until(()=>s.trailPractice?.story)
    console.log(name,(w.tick-start)/30,describePath(w,w.path))
  }
  until(()=>w.path.completed)
  if(id==='trunk'){
    until(()=>house.sugar>=8)
    const before=house.sugar
    order(w,'supply','home')
    assert.equal(before-house.sugar,7)
    assert.equal(w.trips.find(t=>t.kind==='supply').duration,17)
  }else{
    until(()=>home.trailPractice.fast>home.time||house.trailPractice.fast>house.time,160)
  }
  return w
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const start=mature(42).s
  train(start,'trunk')
  train(start,'mesh')
}
