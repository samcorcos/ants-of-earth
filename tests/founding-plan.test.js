import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,snapshot,apply} from '../server/region.js'
import {veterans,nextLesson} from '../src/founding-plan.js'

for(const species of ['trail','guard','seed','fungus'])test(species+' veteran teaching uses seven normal commands and exactly the usual stock',()=>{
  const w=createRegion(),p=register(w)
  const mentor=veterans({species,nodes:[{id:'home',sim:{history:{won:true},seed:777}}]})
  assert.deepEqual(Object.keys(mentor).sort(),['label','species'])
  for(let i=0;i<=6;i++){
    const me=snapshot(w,p).me
    const cmd=nextLesson(mentor,{...me,orderKey:'test'},i)
    assert.ok(cmd)
    assert.deepEqual(Object.keys(cmd).sort(),i===6?['key','species','type']:['action','key','type'])
    apply(w,p,cmd)
  }
  assert.ok(p.qualified)
  assert.equal(p.stock,20)
  assert.equal(p.charter,species)
  assert.equal(nextLesson(mentor,{...p,orderKey:'test'},0),null)
})
test('new colony and changed orders do not automatically spend a turn',()=>{
  assert.equal(veterans({species:'guard',nodes:[{id:'home',sim:{history:{won:false}}}]}),null)
  const w=createRegion(),p=register(w)
  apply(w,p,{type:'yard',action:'defend'})
  assert.equal(nextLesson({species:'trail'},{...p,orderKey:'test'},1),null)
})
