// Run with the v7 server from 87aaaec. Only ordinary local commands.
// node tests/frontier-gate-save.js tests/fixtures/frontier/ford-v7.json.gz
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
import {apply,advance,register,createRegion,VERSION} from '../server/region.js'
import {firstLesson} from '../src/founding-plan.js'

assert.equal(VERSION,7)
const w=createRegion(42)
const go=t=>advance(w,t-w.tick)
function join(to){
  const p=register(w)
  apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
  apply(w,p,{type:'found',to})
  return p
}
const p=join(28)
const walk=(action,x,y)=>apply(w,p,{type:'forage',to:28,ground:27,action,x,y})
walk('move',712,76)
go(3)
walk('move',712,205)
go(14)
const q=join(32)
walk('teach')
go(120)
apply(w,p,{type:'rear',to:28,source:'mixed'})
go(211)
apply(w,p,{type:'claim',from:28,to:27})
apply(w,p,{type:'claim',from:28,to:9})
apply(w,q,{type:'claim',from:32,to:28})
go(222)
assert.equal(w.nodes[27].owner,p.id)
writeFileSync(process.argv[2],gzipSync(JSON.stringify(w),{level:9}),{flag:'wx'})
