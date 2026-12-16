// Pipe into gzip fixtures only from the historical server under test.
// node tests/earn-cargo.js /path/to/prior/server 13 > /tmp/contact-v7.json.gz
import {gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const [source,time]=process.argv.slice(2)
assert.ok(source&&['13','80'].includes(time))
const {createRegion,advance,apply,register}=await import(pathToFileURL(resolve(source,'region.js')))
const w=createRegion(42)
assert.equal(w.version,7)
for(const to of [4,3]){
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
}
advance(w,13)
if(time==='80'){
  advance(w,52)
  apply(w,w.players[32],{type:'watch',from:4,to:3})
  advance(w,6)
  apply(w,w.players[33],{type:'carrier',to:3,action:'leave',road:'root'})
  advance(w,5)
  apply(w,w.players[33],{type:'carrier',to:3,action:'return',road:'root'})
  advance(w,4)
}
assert.equal(w.tick,Number(time))
process.stdout.write(gzipSync(JSON.stringify(w)))
