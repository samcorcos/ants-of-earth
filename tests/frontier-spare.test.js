import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,migrate,register,snapshot} from '../server/region.js'
import {turn} from '../server/sunrise.js'
import {turn as point} from '../server/natoma.js'
import {firstLesson} from '../src/founding-plan.js'
import {atlasTrail} from '../src/frontier-paths.js'
import {cropRace,firstTrip} from '../src/frontier-flight.js'
import {activeSpare,spareChoice} from '../src/frontier-spare.js'
import {workerField} from '../src/shared-field.js'

const ford=28,heron=32
const go=(w,t)=>advance(w,t-w.tick)
const owner=(w,id=ford)=>w.players[w.nodes[id-1].owner-1]
const view=(w,id=ford)=>snapshot(w,owner(w,id),w.nodes[id-1].region)
const field=(w,id=ford)=>workerField(view(w,id),id)
const worker=(w,id=ford)=>{const f=field(w,id);return f.workers[f.sites.indexOf(id)]}
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const atlas=(s,id=ford)=>atlasTrail(s,s.nodes.find(n=>n.id===id),[],x=>x,()=>'<follow>')
const order=(w,action,params={},id=ford)=>apply(w,owner(w,id),{type:'forage',to:id,ground:field(w,id).id,action,...params})
function banner(w,id=ford){
  const s=view(w,id),n=s.nodes.find(n=>n.id===id),f=workerField(s,id)
  const a=f.workers[f.sites.indexOf(id)]
  return firstTrip(a,f,n.guard,s.tick,'',activeSpare(s,n,a))
}
function walk(w,id,{x,y}){
  order(w,'move',{x,y},id)
  go(w,worker(w,id).leg.end)
}
function fruit(w,id){
  const f=field(w,id)
  walk(w,id,f.steps[f.sites.indexOf(id)])
  walk(w,id,f.crops[0])
}
function teach(w,id,at){
  while(worker(w,id).leg)go(w,worker(w,id).leg.end)
  if(w.tick<at)go(w,at)
  order(w,'teach',{},id)
}
const rear=(w,to=ford)=>apply(w,owner(w,to),{type:'rear',to,source:'mixed'})
function founding(id=ford,p=id===ford?turn:point){
  const w=createRegion(42)
  const join=to=>{
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    apply(w,p,{type:'found',to})
  }
  join(id)
  walk(w,id,p)
  walk(w,id,field(w,id).crops[id===ford?2:1])
  teach(w,id,id===ford?13:12)
  assert.equal(w.tick,id===ford?13:12)
  join(id+4)
  go(w,120)
  rear(w,id)
  go(w,128)
  if(id===ford)fruit(w,ford)
  else walk(w,id,field(w,id).crops[0])
  teach(w,id)
  assert.equal(w.tick,id===ford?152:149)
  apply(w,owner(w,id),{type:'policy',policy:'harvest'})
  go(w,180)
  return w
}

test('the same daughter earns both loads, only seed or only fruit depending on the policy decision',()=>{
  const start=founding()
  for(const t of [180,182,183,192,193,null]){
    const w=reload(start)
    go(w,t??183)
    const before=atlas(view(w))
    if(t===193)assert.doesNotMatch(before,/Harvest spare/)
    else{
      assert.match(before,/Harvest spare · Next trip · Worker 2 via ledge · 13s round trip now/)
      assert.match(before,t&&t<=182?/Back by the fallen fruit check/:/Misses the fallen fruit check/)
      assert.match(before,/Gold primary and blue spare trails/)
    }
    if(t)order(w,'duty',{enabled:true})
    go(w,197)
    fruit(w,heron)
    assert.equal(w.tick,209)
    const early=t===180||t===182,late=t===183||t===192
    assert.equal(worker(w,heron).load,late?1:null)
    go(w,210)
    const child=reload(w)
    if(early||late){
      rear(child)
      assert.equal(child.nodes[ford-1].family.brood.born,270)
    }else assert.throws(()=>rear(child),/automatic delivery or a trade/)
    go(w,226)
    assert.equal(worker(w).earned,early?11:late?7:10)
    assert.equal(worker(w).runs,early?2:1)
    assert.equal(worker(w,heron).earned,late?4:0)
  }
})

test('the globe follows a spare through the actual turn, a policy change and a cold return',()=>{
  let w=founding()
  assert.match(banner(w),/path to the fallen fruit/)
  order(w,'duty',{enabled:true})
  for(const t of [180,183,186,189]){
    go(w,t)
    if(t===183)order(w,'duty',{enabled:false})
    if(t===186)w=reload(w)
    const card=atlas(view(w))
    assert.match(banner(w),t<186?/Spare trail · Heading to the east seed site/:/Spare trail · Bringing a load home from the east seed site/)
    assert.match(banner(w),/Primary trail · fallen fruit/)
    assert.match(card,/Current spare trail/)
    assert.match(card,/825,56 712,107 712,205/)
    assert.match(card,/Following spare · East seed via the ledge/)
    assert.doesNotMatch(card,/Taught · Fallen fruit|594,32 435,190/)
    const remote=atlas(snapshot(w,owner(w),0))
    assert.doesNotMatch(remote,/svg|spare|ledge/)
    const peer=view(w,heron),other=workerField(peer,heron).workers[1]
    assert.equal(other.paths,undefined)
    assert.equal(other.queue,undefined)
    assert.doesNotMatch(atlas(peer),/Following spare|ledge/)
    if(t===186){
      const recalled=reload(w)
      order(recalled,'home')
      assert.match(atlas(view(recalled)),/Following spare/)
      assert.match(banner(recalled),/Spare trail · Bringing a load home from the east seed site. Repeats stopped/)
      go(recalled,193)
      assert.doesNotMatch(banner(recalled),/Spare trail/)
      assert.match(atlas(view(recalled)),/Last guided · East seed via the ledge/)
    }
  }
  go(w,193)
  assert.equal(worker(w).earned,7)
  assert.match(atlas(view(w)),/Taught · Fallen fruit/)
  assert.match(banner(w),/path to the fallen fruit/)
  order(w,'home')
  const stopped=atlas(view(w))
  assert.match(stopped,/Last guided · Fallen fruit/)
  assert.doesNotMatch(stopped,/Last delivery|Following spare/)
})

test('a rival reaching the spare first changes the local explanation, while the primary remains taught',()=>{
  const w=founding()
  order(w,'duty',{enabled:true})
  walk(w,heron,field(w,heron).crops[2])
  assert.equal(worker(w,heron).load,3)
  go(w,186)
  assert.equal(worker(w).load,null)
  assert.match(banner(w),/Spare trail · Returning empty from the east seed site. Primary trail · fallen fruit/)
})

test('a taught point at Lake Natoma also survives the change to a different crop',()=>{
  const cove=15,w=reload(founding(cove))
  assert.match(atlas(view(w,cove),cove),/Worker 2 via point · 12s round trip now.*seed head check in 30s/)
  order(w,'duty',{enabled:true},cove)
  go(w,185)
  assert.match(banner(w,cove),/Spare trail .* west seed site. Primary trail · seed head/)
  assert.match(atlas(view(w,cove),cove),/Following spare · West seed via the point/)
  const stock=worker(w,cove).earned
  go(w,192)
  assert.equal(worker(w,cove).earned,stock+1)
  assert.equal(worker(w,cove).runs,1)
})

test('a rival can teach the fruit she won and change the fourth worker’s route generations later',()=>{
  const start=founding()
  for(const delayed of [false,true]){
    let w=reload(start)
    go(w,delayed?183:180)
    order(w,'duty',{enabled:true})
    go(w,197)
    fruit(w,heron)
    go(w,210)
    rear(w)
    go(w,227)
    assert.equal(!!worker(w,heron).route.length,delayed)
    if(delayed)order(w,'teach',{},heron)
    go(w,280)
    rear(w)
    go(w,285)
    w=reload(w)
    assert.match(atlas(view(w)),/Field worker 3.*Following spare · East seed via the ledge/)
    go(w,298)
    assert.equal(worker(w).runs,1)
    go(w,355)
    assert.equal(owner(w).stock,80)
    assert.equal(field(w).crops[0].ready,delayed?387:320)
    if(delayed){
      assert.match(atlas(view(w)),/Full pantry.*8 stock \+ 2 guards.*Worker 4 could take the ledge in 5s/)
      for(const change of [
        (s,n)=>{n.guard=7},
        (s,n)=>{n.readyAt=360},
        (s,n)=>{n.family.brood={generation:4,born:400}},
        s=>{delete s.me.skill},
        s=>{s.me.harvest={}},
        s=>{workerField(s,ford).crops[0].ready=360}
      ]){
        const s=structuredClone(view(w))
        change(s,s.nodes.find(n=>n.id===ford))
        assert.doesNotMatch(atlas(s),/Full pantry/)
      }
    }else assert.doesNotMatch(atlas(view(w)),/Full pantry/)
    const idle=reload(w)
    go(idle,360)
    assert.equal(worker(idle).away,false)
    assert.match(worker(idle).report,/Pantry full/)
    rear(w)
    assert.equal(owner(w).stock,72)
    assert.doesNotMatch(atlas(view(w)),/Full pantry/)
    go(w,360)
    const card=atlas(view(w))
    assert.match(card,/Field worker 4/)
    assert.match(card,delayed?/Following spare · East seed via the ledge/:/Taught · Fallen fruit/)
    assert.deepEqual(worker(w).leg.to,delayed?turn:{x:594,y:32})
    go(w,373)
    assert.equal(worker(w).runs??0,delayed?1:0)
  }
})

test('the owner can still react to a rival leaving after the late seed trip',()=>{
  const start=founding()
  go(start,183)
  order(start,'duty',{enabled:true})
  go(start,197)
  const f=field(start,heron)
  order(start,'move',f.steps[f.sites.indexOf(heron)],heron)
  const turnAt=worker(start,heron).leg.end
  for(const t of [198,200]){
    const w=reload(start)
    go(w,t)
    assert.equal(cropRace(view(w),field(w)),'Rival moving')
    assert.equal(worker(w).away,false)
    order(w,'duty',{enabled:false})
    assert.deepEqual(worker(w).leg.to,{x:594,y:32})
    go(w,turnAt)
    walk(w,heron,field(w,heron).crops[0])
    assert.equal(w.tick,209)
    go(w,226)
    assert.equal(worker(w,heron).earned,t===198?0:4)
    assert.equal(worker(w).earned,t===198?11:7)
  }
})

test('the spare forecast needs the current owner, an open cache and a worker able to go now',()=>{
  const w=founding()
  const state=()=>{
    const s=structuredClone(view(w)),n=s.nodes.find(n=>n.id===ford),f=workerField(s,ford)
    return [s,n,f,f.workers[1]]
  }
  assert.match(spareChoice(...state()),/Back by the fallen fruit check in 15s/)
  for(const change of [
    (s,n)=>{n.guard=5},s=>{s.me.stock=80},s=>{s.me.policy='guard'},
    s=>{s.me.job={job:'roads',from:ford,until:500}},
    (s,n,f)=>{f.crops[0].ready=s.tick},(s,n,f)=>{f.crops[2].ready=s.tick+1},
    (s,n,f)=>{f.crops[2].until=s.tick+2},(s,n,f,a)=>{a.wait=true},(s,n,f,a)=>{a.duty=true},
    (s,n,f,a)=>{a.retry=s.tick+1},(s,n,f,a)=>{a.auto=false},(s,n,f,a)=>{a.away=true},
    (s,n,f)=>{delete f.crops[0].ready},(s,n,f)=>{delete f.crops[2].ready},
    (s,n,f,a)=>{a.paths[1][0].x+=24},(s,n,f,a)=>{a.paths.pop()}
  ]){
    const args=state()
    change(...args)
    assert.equal(spareChoice(...args),undefined)
  }
  const [s,n,f,a]=state()
  a.paths[1].shift()
  assert.match(spareChoice(s,n,f,a),/High water/)
  Object.defineProperty(a,'paths',{get(){throw Error('read a rival route')}})
  s.me.id++
  assert.equal(spareChoice(s,n,f,a),undefined)
  a.away=true
  assert.equal(activeSpare(s,n,a),undefined)
})

test('a hand-placed turn can buy one more second for the primary harvest. A nearby exposed line cannot earn a daughter',()=>{
  const inside={x:705,y:111},exposed={x:711,y:111}
  for(const [p,t,score] of [[inside,183,11],[inside,184,7],[turn,183,7],[exposed,183,5]]){
    const w=reload(founding(ford,p))
    go(w,t)
    const before=atlas(view(w))
    if(p!==turn)assert.match(before,/Worker 2 via your turn/)
    if(p===inside){
      assert.match(before,/12s round trip now/)
      assert.match(before,t===183?/Back by the fallen fruit check in 12s/:/Misses the fallen fruit check in 11s/)
    }else if(p===turn)assert.match(before,/13s round trip now.*Misses the fallen fruit check in 12s/)
    else assert.match(before,/High water would take this load/)
    order(w,'duty',{enabled:true})
    assert.deepEqual(worker(w).leg.to,p)
    if(p!==turn)assert.match(atlas(view(w)),/Following spare · East seed via your turn/)
    go(w,195)
    assert.equal(worker(w).leg?.to.x===594,score===11)
    go(w,197)
    fruit(w,heron)
    go(w,210)
    if(p===exposed)assert.throws(()=>rear(w),/automatic delivery or a trade/)
    else rear(w)
    go(w,227)
    assert.equal(worker(w).earned,score)
    assert.equal(worker(w,heron).earned,score===11?0:4)
    if(p===exposed)continue
    if(worker(w,heron).route.length)order(w,'teach',{},heron)
    go(w,280)
    rear(w)
    go(w,355)
    if(score===11)assert.doesNotMatch(atlas(view(w)),/Full pantry/)
    else if(p===inside)assert.match(atlas(view(w)),/Full pantry.*Worker 4 could take your turn in 5s/)
    rear(w)
    go(w,360)
    assert.deepEqual(worker(w).leg.to,score===11?{x:594,y:32}:p)
  }
})
