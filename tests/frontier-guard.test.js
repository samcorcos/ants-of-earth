import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,snapshot,migrate} from '../server/region.js'
import {turn} from '../server/sunrise.js'
import {firstLesson} from '../src/founding-plan.js'
import {workerField} from '../src/shared-field.js'
import {atlasTrail} from '../src/frontier-paths.js'
import {guardReturn} from '../src/frontier-guard.js'

function run(plan){
  const w=createRegion(42),to=28,ground=27,seed={x:712,y:205}
  const go=t=>advance(w,t-w.tick)
  const found=id=>{
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    apply(w,p,{type:'found',to:id})
    return p
  }
  const p=found(to)
  const order=(action,pos)=>apply(w,p,{type:'forage',to,ground,action,...pos})
  const rear=()=>apply(w,p,{type:'rear',to,source:'mixed'})
  const state=()=>{
    const s=structuredClone(snapshot(w,p,2)),n=s.nodes.find(n=>n.id===to)
    const f=workerField(s,to),a=f?.workers[1],wave=s.routes.find(r=>r.to===to)
    const cue=guardReturn(s,n,f,a,wave)
    const card=atlasTrail(s,n,wave?[wave]:[],x=>x,()=>'-')
    return {s,n,f,a,wave,cue,card}
  }
  order('move',turn)
  go(3)
  order('move',seed)
  go(13)
  const rival=found(32)
  order('teach')
  go(120)
  rear()
  go(210)
  rear()
  apply(w,p,{type:'claim',from:28,to:plan==='last'?9:27})
  assert.equal(state().n.guard,5)
  if(plan!=='stay')order('move',turn)
  go(plan==='delay'?212:plan==='early'?210:211)
  apply(w,rival,{type:'claim',from:32,to:28})
  go(213)
  const before=state()
  if(plan!=='stay'){
    assert.equal(before.n.guard,4)
    assert.match(before.cue,/Home before pickup/)
    assert.ok(before.card.includes(before.cue))
    assert.match(before.cue,plan==='delay'?/1s before/:plan==='early'?/1s after/:/loaded return would tie/)
    if(plan==='recall')order('home')
    else order('move',seed)
  }
  go(219)
  const loaded=state()
  go(224)
  return {w,p,rival,before,loaded,after:state()}
}

test('keeping the fifth guard home can beat a claim that ties the loaded return',()=>{
  for(const plan of ['stay','recall','take','delay']){
    const {p,rival,before,loaded,after}=run(plan)
    assert.equal(before.a.cohort.generation,1)
    assert.equal(before.n.family.brood.generation,2)
    if(plan==='stay')assert.equal(before.cue,'')
    if(plan==='stay'||plan==='recall'){
      assert.equal(loaded.n.guard,5)
      assert.equal(loaded.cue,'')
    }else{
      assert.equal(loaded.a.leg.end,223)
      assert.equal(loaded.a.load,3)
      assert.match(loaded.cue,plan==='take'?/Gate tie/:/Due 1s before/)
      assert.ok(loaded.card.includes(loaded.cue))
    }
    if(plan==='take'){
      assert.equal(after.n.owner,rival.id)
      assert.equal(after.n.family,undefined)
      assert.equal(after.a,null)
    }else{
      assert.equal(after.n.owner,p.id)
      assert.equal(after.n.guard,0)
      assert.equal(after.n.family.brood.generation,2)
      assert.equal(after.a.earned-before.a.earned,plan==='delay'?1:0)
    }
  }
})

test('only the owner sees a visible claim against a gate with one missing guard',()=>{
  const s={tick:50,me:{id:3}},n={id:5,guard:4,owner:3},gate={x:25,y:35}
  const f={sites:[5],gates:[gate]},a={owner:3,away:true,auto:true}
  const r={owner:4,to:5,type:'claim',arrival:55}
  const cue=(ant={},wave={},node={})=>guardReturn(s,{...n,...node},f,{...a,...ant},{...r,...wave})
  assert.match(cue(),/Recall before pickup/)
  for(const ant of [{away:false},{owner:6}])assert.equal(cue(ant),'')
  for(const wave of [{type:'raid'},{to:9},{owner:3},{arrival:50},{outpost:true}])assert.equal(cue({},wave),'')
  for(const node of [{owner:4},{guard:3},{guard:5}])assert.equal(cue({},{},node),'')
  const leg={end:56,to:gate}
  const back={returning:true,leg}
  assert.match(cue(back),/Due 1s after/)
  for(const extra of [{queue:[gate]},{leg:{...leg,blocked:true}},{leg:{...leg,to:{x:33,y:34}}}]){
    assert.doesNotMatch(cue({...back,...extra}),/Due|Gate tie|Recall/)
  }
})

test('a ledge projection needs the one paid turn, no spill and a ripe cache by arrival',()=>{
  const {s,n,f,a,wave}=run('take').before
  const read=(worker=a,r=wave)=>guardReturn(s,n,f,worker,r)
  assert.match(read(),/loaded return would tie/)
  for(const change of [{steps:[turn,turn]},{steps:[{x:712,y:108}]},{x:711},{auto:true},{site:32}])
    assert.doesNotMatch(read({...a,...change}),/loaded return would tie/)
  assert.match(read(a,{...wave,arrival:222}),/1s after/)
  assert.match(read(a,{...wave,arrival:216}),/Even Home/)
  f.crops[2].until=216
  assert.doesNotMatch(read(),/loaded return would tie/)
  delete f.crops[2].until
  f.crops[2].ready=217
  assert.doesNotMatch(read(),/loaded return would tie/)
})

test('a tied loss survives reload in the former owner’s history alone',()=>{
  for(const plan of ['take','last','early']){
    const {w,p,rival}=run(plan)
    const saved=migrate(JSON.parse(JSON.stringify(w)))
    const mine=snapshot(saved,saved.players[p.id-1],2)
    const enemy=snapshot(saved,saved.players[rival.id-1],2)
    const record=mine.me.milestones[plan==='last'?'defeat':'loss']
    assert.equal(record.site,28)
    assert.match(record.text,/took Ford/)
    const tie=/Field worker 2 was due home that second. The claim settled first, with 4 guards at the gate/
    assert.equal(tie.test(record.text),plan!=='early')
    assert.doesNotMatch(JSON.stringify(enemy),tie)
    assert.doesNotMatch(JSON.stringify(mine.log),tie)
  }
})
