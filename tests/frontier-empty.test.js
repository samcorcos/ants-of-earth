import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,migrate,snapshot} from '../server/region.js'
import {firstLesson} from '../src/founding-plan.js'
import {turn} from '../server/sunrise.js'
import {riverAdvice} from '../src/frontier-sunrise.js'

const ford=28,heron=32,seed={x:712,y:205}
const player=(w,id)=>w.players[w.nodes[id-1].owner-1]
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const go=(w,t)=>advance(w,t-w.tick)
const field=w=>snapshot(w,player(w,ford),2).grounds[0]
const post=(w,id=ford)=>field(w).workers[field(w).sites.indexOf(id)]
const move=(w,id,t,p)=>{
  go(w,t)
  apply(w,player(w,id),{type:'forage',to:id,ground:27,action:'move',...p})
}
function season(start=0){
  const w=createRegion(42)
  go(w,start)
  for(const to of [ford,heron]){
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    apply(w,p,{type:'found',to})
  }
  return w
}
test('walking straight back to a seed the same worker took does not accuse a neighbor',()=>{
  const w=season()
  move(w,ford,0,turn)
  move(w,ford,3,seed)
  move(w,ford,13,seed)
  const s=reload(w)
  go(s,18)
  assert.equal(post(s).trips,1)
  assert.equal(post(s).load,null)
  assert.equal(post(s).report,'No seed ready on arrival.')
  assert.equal(post(s,heron),null)
})

test('a seed picked on the committed approach really did go to another worker',()=>{
  const w=season()
  move(w,ford,0,turn)
  move(w,heron,1,seed)
  move(w,ford,3,seed)
  go(w,6)
  assert.equal(post(w).report,'Another worker got there first.')
  assert.equal(post(w,heron).load,3)
})

test('old dry fruit and a later wet pickup can give the same clock. An empty patch alone cannot distinguish them',()=>{
  for(const t of [55,65]){
    const w=season(40)
    const f=field(w),crop=f.crops[0]
    const actions=[[t-12,heron,f.steps[3]],[t-6,heron,crop],[55,ford,f.steps[1]],[61,ford,crop]]
    for(const [time,id,p] of actions.sort((a,b)=>a[0]-b[0]))move(w,id,time,p)
    go(w,66)
    assert.equal(field(w).crops[0].ready,110)
    assert.equal(post(w).load,null)
    assert.equal(post(w).report,'No fallen fruit ready on arrival.')
  }
})

test('a clear late loss still names the other worker and a known west seed remains actionable',()=>{
  const w=season(),f=field(w)
  move(w,heron,15,f.steps[3])
  move(w,ford,17,f.steps[1])
  move(w,heron,21,f.crops[0])
  move(w,ford,23,f.crops[0])
  go(w,28)
  assert.equal(post(w).report,'Another worker got there first.')
  f.crops[2].ready=30
  const a={report:'No seed ready on arrival.',scatter:true}
  const n={name:'Laurel',guard:4,ground:{sown:false}}
  assert.match(riverAdvice({querySelector:()=>null},{f,tick:28},n,a,{}),/No seed ready on arrival. The west seed is ready/)
})
