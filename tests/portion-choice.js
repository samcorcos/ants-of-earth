// node tests/portion-choice.js [--early] [--save=/tmp/beetle.json]
// Play the same first two trips. Ask for a drag or two separate portions
// with either two or three hungry larvae. No changes to colony resources.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {campaign,site,advance,workers} from '../src/campaign.js'
import {command,createGame,step,surface,harvest} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {dragOrder,pullHTML} from '../src/drag.js'

const beetle=2
const save=process.argv.find(arg=>arg.startsWith('--save='))?.slice(7)
const early=process.argv.includes('--early')
function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
function opening(second){
  const s=createGame(42,'oak'),w=campaign(s,'trail')
  function at(t,c){
    while(s.tick<t*30)tick(w)
    if(c)command(s,c)
  }
  at(0,{type:'move',x:1460,y:1060})
  at(8,{type:'food',id:0})
  at(34,{type:'food',id:0})
  at(64,{type:'dig'})
  at(115,{type:'move',x:1300,y:1550})
  at(140,{type:'home'})
  at(179,{type:'assign',id:0})
  at(second)
  command(s,{type:'assign',id:-1})
  command(s,{type:'auto'})
  assert.equal(workers(s),2)
  assert.ok(s.ants.filter(a=>!a.rival).every(a=>a.auto&&!a.load&&a.task==='idle'))
  assert.equal(s.larvae,second===180?2:3)
  assert.equal(s.protein,0)
  assert.ok(s.foods[beetle].seen)
  const choices=pullHTML(s,key=>'['+key+']')
  assert.ok(choices.includes('[drag:cut-2]')&&choices.includes('[drag:2]'))
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  const data=JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true})
  if(save&&second===(early?180:270))writeFileSync(save,data)
  return data
}
function play(data,mode){
  const {s,realm:w}=JSON.parse(data)
  site(w).sim=s
  const start=s.tick,portions=s.foods[beetle].amount
  if(mode==='drag'){
    dragOrder(s,String(beetle),surface)
    assert.equal(s.drag?.ids.length,2)
  }else dragOrder(s,'cut-'+beetle,surface,harvest)
  const fed=[],born=[]
  let stored
  while(s.tick-start<360*30&&!s.over){
    const last=s.stats.fed,n=workers(s)
    tick(w)
    const elapsed=Number(((s.tick-start)/30).toFixed(1))
    if(s.protein>0)stored??=elapsed
    if(s.stats.fed>last)fed.push(elapsed)
    if(workers(s)>n)born.push(elapsed)
    if(s.tick-start===12*30)assert.equal(portions-s.foods[beetle].amount,mode==='drag'?3:2)
  }
  assert.ok(!s.over&&fed.length>=3&&born.length>=3)
  return {mode,stored,fed:fed.slice(0,3),born:born.slice(0,3)}
}
for(const second of [180,270]){
  const data=opening(second)
  const split=play(data,'cut'),drag=play(data,'drag')
  console.log(second+' seconds',split,drag)
  assert.ok(split.stored<drag.stored)
  assert.ok(split.fed[0]<drag.fed[0]&&split.fed[1]<drag.fed[1])
  assert.ok(split.born[0]<drag.born[0]&&split.born[1]<drag.born[1])
  assert.equal(drag.fed[2]<split.fed[2],second===270)
  assert.equal(drag.born[2]<split.born[2],second===270)
}
