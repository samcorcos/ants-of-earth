// node tests/relay-approach.js
// At Plum 9 put the same pair on either turn of one trail. Also compare
// leaving both workers alone, an automatic split, and two nearby turns.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command} from '../src/sim.js'
import {site,visit} from '../src/campaign.js'
import {relayOffer,satelliteOrder} from '../src/satellite.js'
import {dist} from '../src/terrain.js'
import {restore,tick} from './relay-yard.js'

const raw=gunzipSync(readFileSync(new URL('../src/turns/crop.json.gz',import.meta.url)))
const path=[{x:1510,y:2060},{x:1708,y:2082}]
function place(mark,points=path){
  const w=restore(raw),start=w.tick
  assert.ok(visit(w,'home'))
  const s=site(w).sim,f=s.foods[8],time=()=>+((w.tick-start)/30).toFixed(2)
  command(s,{type:'repeat',id:8})
  command(s,{type:'follow',id:s.ants.find(a=>!a.rival&&a.number===4).id})
  command(s,{type:'trail',id:8,points})
  const {picker,porter,sites}=relayOffer(s,f)
  const turn=sites.find(a=>a.mark===mark)
  const row={mark,turn,crew:[picker.number,porter.number],stack:[],taken:[],stored:[]}
  const seen=s.ants.filter(a=>a.rival&&a.visible&&!a.visiting&&!a.inside&&a.moving&&!a.load)
  if(mark!==null){
    assert.match(satelliteOrder(s,mark?'8-at-'+mark:'8'),/#07 picks fruit · #05 hauls/)
    const r=s.satellite
    if(mark)assert.deepEqual(r.innerPath.concat(r.outerPath.slice(1)),f.planned.path)
  }
  const r=s.satellite,base=s.stats.delivered
  let carrying=false
  for(let i=0;i<39*30;i++){
    const held=porter.career.delivered,passed=r?.passed,left=picker.career.relayed||0
    tick(w)
    if(!r)continue
    if(picker.career.relayed>left)row.stack.push(time())
    if(!row.approach&&seen.some(a=>!a.inside&&dist(a,r.cache)<40))row.approach=time()
    if(r.passed>passed){row.taken.push(time());carrying=true}
    if(carrying&&porter.career.delivered>held)row.stored.push(time())
    if(!porter.load)carrying=false
    if(!row.end&&!s.satellite)row.end=[time(),s.lastRelay.text,s.lastRelay.lost]
  }
  Object.assign(row,{stolen:r?.stolen,left:f.amount,delivered:s.stats.delivered-base,sugar:s.sugar,protein:s.protein})
  console.log(JSON.stringify(row))
  return row
}
const close=place(2),far=place(1)
place(0)
place(null)
const second=place(1,[{x:1696,y:2076}]),side=place(1,[{x:1650,y:2070}])
for(const row of [close,second]){
  assert.equal(row.turn.warning,'Red heading toward cache')
  assert.ok(row.approach<=3)
  assert.equal(row.stored.length,0)
}
assert.deepEqual([close,second,side].map(row=>row.end[2]),[2,1,0])
// A blank cache warning does not make the walk to the fruit safe.
assert.equal(side.turn.warning,'')
assert.equal(side.stored.length,0)
assert.equal(far.turn.warning,'')
assert.ok(far.stored.length>0)
