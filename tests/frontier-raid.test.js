import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,snapshot} from '../server/region.js'
import {raidCue} from '../src/frontier-raid.js'

function replay(early,choice){
  const w=createRegion(42)
  const at=t=>advance(w,t-w.tick)
  const [mill,rose,east]=[4,3,8].map(to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  const raid=()=>apply(w,mill,{type:'raid',from:4,to:3})
  const claim=()=>apply(w,east,{type:'claim',from:8,to:4})
  const pond=w.nodes[3]
  const guards=()=>pond.owner===mill.id?pond.guard:0
  for(const step of [4,5,6])apply(w,mill,{type:'scout',step,to:4})
  apply(w,mill,{type:'teach',to:4})
  raid()
  at(10)
  apply(w,rose,{type:'raid',from:3,to:4})
  at(15)
  if(early)claim()
  at(18)
  const s=snapshot(w,mill,'home')
  const site=s.nodes.find(n=>n.id===4)
  const incoming=s.routes.filter(r=>r.to===4).sort((a,b)=>a.arrival-b.arrival)
  assert.equal(site.guard,4)
  assert.deepEqual(incoming.map(r=>[r.type,r.arrival-s.tick]),early?[['raid',3],['claim',9]]:[['raid',3]])
  const cue=raidCue(s,site,incoming)
  assert.match(cue,/6 stock for 5 guards/)
  assert.match(cue,early?/Claim in 9s/:/No claim visible/)
  assert.equal(raidCue(s,site,incoming.slice(1)),'')
  assert.equal(raidCue(s,{...site,owner:east.id},incoming),'')
  if(choice==='seed')apply(w,mill,{type:'forage',to:4,ground:3,action:'move',x:712,y:205})
  if(choice==='raid')raid()
  if(choice==='carrier'){
    apply(w,mill,{type:'carrier',to:4,action:'leave',road:'root'})
    at(19)
    apply(w,mill,{type:'carrier',to:4,action:'return',road:'root'})
  }
  at(21)
  const afterRaid=[guards(),mill.stock,pond.detour.readyAt]
  at(27)
  const first=guards()
  at(30)
  if(!early)claim()
  at(42)
  const second=guards()
  at(75)
  // A counter-raid can suppress Rose's follow-up even when East wins.
  assert.equal(w.nodes[2].guard>5,choice!=='raid')
  if(w.nodes[2].guard>5)apply(w,rose,{type:'claim',from:3,to:4})
  at(86)
  return {afterRaid,held:[first,second,guards()],stock:mill.stock}
}

for(const early of [true,false])test('Mill pond when East bank claims '+(early?'before':'after')+' the next harvest',()=>{
  const hold=replay(early,'hold'),seed=replay(early,'seed')
  assert.deepEqual(hold.afterRaid,[7,11,96])
  assert.deepEqual(seed.afterRaid,[3,12,0])
  assert.deepEqual(hold.held,early?[2,2,0]:[7,2,0])
  assert.deepEqual(seed.held,early?[0,0,0]:[3,6,1])
  assert.deepEqual(replay(early,'raid').held,early?[0,0,0]:[1,0,0])
  const carrier=replay(early,'carrier')
  assert.deepEqual(carrier.held,early?[0,0,0]:[3,7,2])
  if(!early)assert.deepEqual([seed.stock,carrier.stock],[19,16])
})
