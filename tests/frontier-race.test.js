import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,snapshot} from '../server/region.js'
import {cropRace,firstTrip} from '../src/frontier-flight.js'

function land(w,to){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  return p
}
function cue(w,p,to){
  const s=snapshot(w,p,'home')
  const f=s.grounds?.find(g=>g.sites.includes(to))
  const label=cropRace(s,f)
  return {label,banner:f&&firstTrip(f.workers[f.sites.indexOf(to)],f,5,w.tick,label)}
}

test('an immediate landing warning distinguishes a public crop leg from a bend',()=>{
  const w=createRegion(42)
  advance(w,16)
  const willow=land(w,9),tule=land(w,38)
  assert.equal(cue(w,willow,9).label,'Rival moving')
  const direct=cue(w,tule,38)
  assert.equal(direct.label,'Rival to nectar · 9s')
  assert.match(direct.banner,/First delivery.*Rival to nectar.*Click Seed/)
  advance(w,5)
  assert.equal(cue(w,willow,9).label,'Rival to fallen fruit · 5s')
  advance(w,5)
  assert.equal(cue(w,willow,9).label,'')
})

test('a missing guard next door and your own departing worker cannot announce a race',()=>{
  const w=createRegion(42)
  advance(w,16)
  const dry=land(w,5)
  const s=snapshot(w,dry,'home')
  assert.equal(s.nodes.find(n=>n.id===1).guard,6)
  assert.equal(s.grounds,undefined)
  assert.equal(cropRace(s,s.field),'')
  const other=createRegion(42),rose=land(other,3),east=land(other,4)
  const f=snapshot(other,rose,'home').grounds[0]
  const {x,y}=f.crops[0]
  const go=(x,y)=>apply(other,rose,{type:'forage',action:'move',ground:f.id,to:3,x,y})
  go(150,40)
  assert.equal(cue(other,rose,3).label,'')
  assert.equal(cue(other,east,4).label,'Rival moving')
  go(f.crops[1].x,f.crops[1].y)
  assert.equal(cue(other,east,4).label,'')
  go(x,y)
  assert.equal(cue(other,rose,3).label,'')
})
