// node tests/load-dormant.js /path/to/trusted/prior/server [seed] [hours] [pairs] [empty|replay|nurse]
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as current from '../server/region.js'
import * as replay from '../server/replay.js'

const [source,seedText='72',hoursText='24',pairText='1',mode='empty']=process.argv.slice(2)
const seed=Number(seedText),hours=Number(hoursText),pairs=Number(pairText)
assert(source&&Number.isInteger(seed)&&Number.isInteger(hours)&&hours>0&&hours<=(mode==='nurse'?72:24)&&Number.isInteger(pairs)&&pairs>0)
assert(mode==='empty'||mode==='replay'||(mode==='nurse'&&seed===45),'use 45 for the nurse opening')
const prior=await import(pathToFileURL(resolve(source,'region.js')))
const reference=mode==='empty'?null:await import(pathToFileURL(resolve(source,'replay.js')))
const hash=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
// Mirror server-return-browser.py. Two synthetic clients earn every order, then
// the partner advances the world for two days. Reopen on the third day.
function opening(api){
  const w=api.createRegion(seed)
  if(mode!=='nurse')return JSON.stringify(w)
  function settle(p,to){
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])api.apply(w,p,{type:'yard',action})
    api.apply(w,p,{type:'found',to})
  }
  const a=api.register(w),b=api.register(w)
  settle(a,4)
  settle(b,3)
  api.apply(w,a,{type:'offer',to:b.id})
  api.apply(w,b,{type:'accept',to:a.id})
  api.advance(w,15)
  api.apply(w,b,{type:'supply',from:3,to:4})
  api.advance(w,105)
  api.apply(w,a,{type:'duty',action:'start',to:4})
  assert.equal(a.duty.until,28920)
  return JSON.stringify(w)
}
const initial=opening(prior)
assert.equal(opening(current),initial)
function returnHome({api,w}){
  const [a,b]=w.players.filter(p=>!p.ai)
  const home=api.snapshot(w,a,'home'),partner=api.snapshot(w,b,'home')
  const views=[hash(home),hash(partner)]
  assert.equal(JSON.stringify(partner).includes('Nurses called'),false)
  const outcomes=[]
  if(hours===72){
    assert.equal(home.me.milestones.duty.tick,4002)
    assert.equal(home.me.milestones.defeat.tick,4002)
    assert.equal(home.me.milestones.rally.tick,3942)
    for(const clue of ['Grove 2 reinforced your colony at Mill pond','Nurses called 48 reserve guards for 132 stock','Sable took Mill pond'])
      assert.ok(JSON.stringify(home).includes(clue),clue)
    api.advance(w,180)
    assert.equal(api.snapshot(w,b,'home').me.landing.id,123)
    api.apply(w,b,{type:'found',to:123})
    assert.equal(api.snapshot(w,a,'home').me.landing.id,126)
    for(const rally of [false,true]){
      const copy=JSON.parse(JSON.stringify(w)),p=copy.players[a.id-1],q=copy.players[b.id-1]
      api.apply(copy,p,{type:'found',to:126,rally})
      assert.equal(p.stock,rally?60:72)
      const wave=()=>api.apply(copy,p,{type:'claim',from:126,to:127})
      if(rally){wave();wave()}
      api.advance(copy,15)
      api.apply(copy,q,{type:'claim',from:123,to:127})
      if(!rally)wave()
      api.advance(copy,30)
      if(!rally)wave()
      api.advance(copy,15)
      assert.equal(copy.nodes[125].owner,p.id)
      assert.equal(copy.nodes[122].owner,q.id)
      const owner=copy.nodes[126].owner
      assert.equal(owner,rally?q.id:p.id)
      outcomes.push({rally,owner,world:hash(copy),views:[p,q].map(x=>hash(api.snapshot(copy,x,'home')))})
    }
  }
  return {views,outcomes}
}
const make=(api,worker)=>({api,worker,w:JSON.parse(initial),thread:0,cpu:0,wall:0})
const ms=v=>(v.user+v.system)/1000
const totals=run=>[run.thread,run.cpu,run.wall].map(Math.round)
function hour(run){
  const hashes=[]
  for(let i=0;i<30;i++){
    const wall=performance.now(),cpu=process.cpuUsage(),thread=process.threadCpuUsage()
    let result
    if(run.draft)result=run.worker.replayStep(run.draft)
    else run.api.advance(run.w,120)
    run.thread+=ms(process.threadCpuUsage(thread))
    run.cpu+=ms(process.cpuUsage(cpu))
    run.wall+=performance.now()-wall
    if(run.draft)run.w=run.draft.world
    if(result)assert.equal(result.data,JSON.stringify(run.w))
    hashes.push(hash(run.w))
  }
  return hashes
}
function join({api,w}){
  const p=api.register(w)
  const joined=hash(w)
  const initial=hash(api.snapshot(w,p,'home'))
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])api.apply(w,p,{type:'yard',action})
  const preview=api.snapshot(w,p,'home')
  const to=preview.me.landing?.id??preview.nodes.find(n=>!n.owner).id
  api.apply(w,p,{type:'found',to})
  api.advance(w,60)
  return {joined,initial,to,world:hash(w),home:hash(api.snapshot(w,p,'home'))}
}
console.log(JSON.stringify({seed,hours,pairs,mode,node:process.version,units:['thread ms','process ms','wall ms']}))
for(let pair=1;pair<=pairs;pair++){
  const a=make(prior,reference),b=make(current,replay)
  for(let i=1;i<=hours;i++){
    // Each replay request settles at most one day. Simulate the committed
    // JSON reread before the next request. No checkpoint I/O in this timer.
    if(mode!=='empty'&&(i-1)%24===0)for(const run of [a,b]){
      const source=JSON.stringify(run.w)
      run.w=JSON.parse(source)
      run.draft=run.worker.prepareReplay(':memory:',source,run.w,run.w.tick,3600*Math.min(24,hours-i+1),0)
    }
    const [first,second]=(pair+i)%2?[b,a]:[a,b]
    const checks=hour(first)
    assert.deepEqual(hour(second),checks,'120-second replay slices up to hour '+i)
    console.log(JSON.stringify({pair,through:i,prior:totals(a),current:totals(b),world:checks.at(-1).slice(0,16)}))
  }
  const finish=mode==='nurse'?returnHome:join
  const result=finish(a)
  assert.deepEqual(finish(b),result)
  console.log(JSON.stringify({pair,...result}))
}
