import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import rose,{stemDefense} from '../src/rose.js'
import {load} from '../src/save.js'
import {launch,site,visit} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {run} from './wood-path-run.js'

const stem={id:3,x:0,y:0,amount:3,max:6}
const worker=(number,rival=false)=>({number,rival,visible:true,x:rival?82:18,y:0,task:'guard'})

test('one rival occupies one defender, with the same physical limits on each side',()=>{
  const ours=[worker(1),worker(2)],red=worker(3,true)
  assert.equal(stemDefense([...ours,red],stem).guards,1)
  assert.equal(stemDefense([...ours,red,worker(4,true)],stem).guards,0)
  assert.equal(stemDefense([red,worker(4,true)],stem).guards,0)
  for(const patch of [{load:'sugar'},{load:'protein'},{task:'flee'},{inside:true},{x:90}]){
    assert.equal(stemDefense([...ours,{...red,...patch}],stem).guards,2)
    assert.equal(stemDefense([{...ours[0],...patch}],stem).guards,0)
  }
})

test('a Garden report needs a local witness and visible rivals, and avoids duplicate warnings',()=>{
  const a=worker(1),b=worker(2),red=worker(1,true)
  const s={time:10,foods:[{id:0},{},{},stem],ecology:{age:10,dues:0,harvest:0},events:[]}
  const noop=()=>{}
  function check(ants){
    s.ants=ants
    const report=(s,text)=>s.events.push({time:s.time,text})
    rose.second(s,s.ecology,ants.filter(a=>!a.rival),[],10,
      {staff:noop,phase:noop,replenish:noop,warn:noop,achieve:noop,report})
  }
  check([red])
  check([a,{...red,visible:false}])
  check([{...a,task:'flee'},red])
  assert.equal(s.events.length,0)
  check([a,red])
  assert.match(s.events.at(-1).text,/Worker 01 saw 1 Red at the rose · send 1 more/)
  check([a,red])
  assert.equal(s.events.length,1)
  check([a,b,red])
  assert.match(s.events.at(-1).text,/1 of 2 free to tend/)
  assert.equal(s.ecology.guarded,true)
  check([a,b,{...red,load:'sugar'}])
  assert.equal(s.ecology.rose.guards,2)
  assert.equal(s.events.length,2)
})

test('a first visitor can tend the rose, collect a drop or retreat during the same bloom',()=>{
  const {s:home,realm:w}=load(readFileSync(new URL('fixtures/saves/established.json',import.meta.url),'utf8'))
  site(w).sim=home
  launch(w,'garden',0)
  run(w,36)
  assert.ok(visit(w,'garden'))
  const s=site(w).sim,f=s.foods[3]
  command(s,{type:'move',x:f.x,y:f.y})
  run(w,18)
  assert.equal(s.ecology.rose.guards,1)
  for(const action of ['wait','food','retreat']){
    const copy=structuredClone(w),s=site(copy).sim
    const a=s.ants.find(a=>a.id===s.player)
    if(action!=='wait')command(s,{type:action,id:f.id})
    run(copy,3/30)
    assert.ok(Math.hypot(a.x-f.x,a.y-f.y)<90)
    assert.equal(s.ecology.rose.guards,action==='wait'?1:0)
    if(action==='retreat')assert.equal(a.task,'flee')
    if(action==='food')assert.equal(a.load,'sugar')
  }
})
