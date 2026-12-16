import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot,migrate} from '../server/region.js'
import {turn} from '../server/sunrise.js'
import {turn as tip} from '../server/natoma.js'
import {firstLesson} from '../src/founding-plan.js'
import {landings,options} from '../src/frontier-flight.js'
import {atlasTrail,trailhead} from '../src/frontier-paths.js'
import {workerField} from '../src/shared-field.js'

const esc=s=>s,button=(id,label)=>'['+id+' '+label+']'
const names=s=>options(s).map(x=>x.n.name)
const screen=s=>landings(s,esc,button)
const atlas=(s,n)=>atlasTrail(s,n,[],esc,button)
function join(w,to){
  const p=register(w)
  apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
  if(to)apply(w,p,{type:'found',to})
  return p
}
test('public approaches sit beside ordinary landings, and a closed bank still has a playable opposite',()=>{
  for(const [seed,near,below,other,river,tip,granite] of [
    [42,'Cove','Granite','Shore','Cottonwood',15,19],
    [2654435761,'Cove','Granite','Boulder','Laurel',15,19]]){
    const w=createRegion(seed),p=join(w)
    const view=id=>snapshot(w,p,id)
    assert.deepEqual(names(view(0)),['Fallen peach','Dry creek','Honeydew stand'])
    assert.match(screen(view(0)),/Explore Lake Natoma.*Explore Sunrise crossing.*Explore Vancouver Island/s)
    assert.deepEqual(names(view(1)),[other,near,below])
    assert.deepEqual(names(view(2)),[river,'Ford','Heron'])
    assert.match(screen(view(1)),/gold point.*Found at Cove · 8 stock/s)
    assert.match(screen(view(2)),/gold ledge.*Found at Ford · 8 stock/s)
    for(const [region,id,back,site,alt] of [[1,tip,granite,near,below],[2,28,32,'Ford','Heron']]){
      join(w,id)
      assert.ok(!names(view(region)).includes(site))
      assert.ok(names(view(region)).includes(alt))
      assert.ok(screen(view(region)).includes('same seed from '+alt))
      const before=p.stock
      assert.throws(()=>apply(w,p,{type:'found',to:id}),/occupied/)
      assert.equal(p.stock,before)
      join(w,back)
      assert.equal(names(view(region)).length,1)
      assert.ok(screen(view(region)).includes(site+' and '+alt+' are occupied'))
      assert.ok(screen(view(region)).includes('[browse:'+id+' Inspect '+site+']'))
    }
  }
})

function fly(to,via){
  const w=createRegion(42),p=join(w,to),n=w.nodes[to-1]
  const view=()=>snapshot(w,p,n.region)
  const field=workerField(view(),n.id),i=field.sites.indexOf(n.id)
  const post=()=>workerField(view(),n.id).workers[i]
  const order=(action,pos)=>apply(w,p,{type:'forage',to,ground:field.id,action,...pos})
  const walk=({x,y})=>{
    order('move',{x,y})
    advance(w,post().leg.end-w.tick)
  }
  if(via)walk(via)
  walk(field.crops[1+i%2])
  while(post().leg)advance(w,post().leg.end-w.tick)
  assert.equal(post().earned,1)
  return {w,n,p,order,post,view,i}
}
test('the opposite gates race the same seed from dry ground',()=>{
  for(const [to,back,via,cost] of [[28,32,turn,13],[15,19,tip,12]]){
    const upper=fly(to,via),lower=fly(back)
    assert.deepEqual(upper.post().route.at(-1),lower.post().route.at(-1))
    assert.equal(upper.w.tick,cost)
    assert.equal(lower.w.tick,9)
  }
})
test('an owned trail keeps its actual bends through paid succession and a cold return',()=>{
  for(const [to,via,bend] of [[28,turn,'East seed via the ledge'],[15,tip,'West seed via the point']]){
    const {w,p,n,order,post,view,i}=fly(to,via)
    const site=n.id,region=n.region,occupation=n.occupation??0,route=post().route
    assert.deepEqual(route[0],via)
    order('teach')
    advance(w,120-w.tick)
    assert.equal(post().runs,2)
    const before=[p.stock,n.guard]
    apply(w,p,{type:'rear',to,source:'mixed'})
    assert.deepEqual([p.stock,n.guard],[before[0]-8,before[1]-2])
    const early=atlas(view(),n)
    assert.match(early,/Daughter in 60s · Field worker 1 · 2 taught deliveries/)
    assert.ok(early.includes('Taught · '+bend))
    assert.ok(early.includes(to===28?'Low water · Seed in 6s':'Soft mud · Seed in 5s'))
    assert.ok(early.includes(via.x+','+via.y+' '+route[1].x+','+route[1].y))
    const remote=atlas(snapshot(w,p,0),n)
    assert.match(remote,/Daughter in 60s/)
    assert.doesNotMatch(remote,/svg|Taught|Field worker 1|water|mud|Seed in/)
    const saved=migrate(JSON.parse(JSON.stringify(w)))
    advance(saved,85)
    const later=snapshot(saved,saved.players[p.id-1],region)
    const held=trailhead(later,site,occupation)
    assert.equal(held.family.generation,1)
    assert.deepEqual(workerField(later,site).workers[i].route,route)
    assert.match(atlas(later,held),/Generation 1 · Field worker 2 · 1 taught delivery/)
    assert.ok(atlas(later,held).includes('Taught · '+bend))
    assert.ok(atlas(later,held).includes(to===28?'High water · Seed in 11s':'Soft mud · Seed in 10s'))
    const outsider=snapshot(saved,join(saved),region)
    assert.equal(atlas(outsider,held),'')
    assert.equal(trailhead(outsider,site,occupation),undefined)
    const next={...later,nodes:[{...held,occupation:occupation+1}]}
    assert.equal(trailhead(next,site,occupation),undefined)
  }
})

test('the daughter can still race the regrowing seed after following the card',()=>{
  const {w,n,p,order,post,view}=fly(28,turn)
  order('teach')
  advance(w,120-w.tick)
  apply(w,p,{type:'rear',to:28,source:'mixed'})
  advance(w,90)
  const route=post().route,earned=post().earned
  assert.match(atlas(view(),n),/Field worker 2.*High water · Seed in 6s/)
  const wait=migrate(JSON.parse(JSON.stringify(w)))
  const shortcut=migrate(JSON.parse(JSON.stringify(w)))
  order('move',turn)
  assert.doesNotMatch(atlas(view(),n),/Seed in/)
  advance(w,3)
  order('move',route.at(-1))
  advance(w,10)
  assert.equal(post().earned,earned+1)
  assert.equal(post().auto,false)
  assert.deepEqual(post().route,route)
  order('teach')
  assert.ok(post().auto)

  const worker=other=>workerField(snapshot(other,other.players[p.id-1],n.region),28).workers[1]
  advance(wait,13)
  assert.equal(worker(wait).earned,earned)
  advance(wait,15)
  assert.equal(worker(wait).earned,earned+1)
  assert.ok(worker(wait).auto)

  advance(shortcut,2)
  apply(shortcut,shortcut.players[p.id-1],{type:'forage',to:28,ground:27,action:'move',...route.at(-1)})
  advance(shortcut,11)
  assert.equal(worker(shortcut).earned,earned)
  assert.match(worker(shortcut).report,/Sunrise flood took the load/)
})

test('losing Ford and winning it back cannot resurrect the prior crew or its atlas link',()=>{
  const {w,n,p,order,post,view}=fly(28,turn)
  const rival=join(w,32)
  const arrive=t=>advance(w,t-w.tick)
  const claim=(owner,from,to)=>apply(w,owner,{type:'claim',from,to})
  order('teach')
  arrive(120)
  apply(w,p,{type:'rear',to:28,source:'mixed'})
  arrive(211)
  const first=post().route
  assert.match(atlas(view(),n),/Field worker 2.*Taught.*trailhead:28:0/s)
  claim(p,28,27)
  claim(p,28,9)
  claim(rival,32,28)
  assert.equal(n.guard,2)
  arrive(223)
  assert.equal(n.owner,rival.id)
  assert.equal(n.family,undefined)
  assert.equal(post(),null)
  assert.equal(trailhead(view(),28,0),undefined)
  assert.doesNotMatch(atlas(view(),n),/Follow Ford/)
  assert.doesNotMatch(atlas(snapshot(w,rival,2),n),/Follow Ford/)

  arrive(255)
  claim(p,27,28)
  claim(p,27,28)
  arrive(270)
  assert.equal(n.owner,p.id)
  assert.equal(n.family,undefined)
  assert.equal(post(),null)
  assert.equal(trailhead(view(),28,0),undefined)
  assert.equal(trailhead(view(),28,2).id,28)
  assert.throws(()=>order('teach'),/Bring food back/)
  order('move',turn)
  arrive(273)
  order('move',{x:712,y:205})
  arrive(283)
  assert.deepEqual(post().route,first)
  assert.equal(post().trips,1)
  assert.match(atlas(view(),n),/Last delivery.*trailhead:28:2/s)
  assert.doesNotMatch(atlas(view(),n),/Generation 1|Field worker 2|Taught/)
})
