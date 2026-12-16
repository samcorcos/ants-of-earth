import test from 'node:test'
import assert from 'node:assert/strict'
import {windows,windowGrid,nearWindow} from '../src/cover.js'
import {patchRoutes} from '../src/patch-routes.js'
import {bare,parkAnchor,green} from '../src/park.js'
import {createGame,step,command} from '../src/sim.js'
import {northRim,southRim} from '../src/canopy.js'
import {pantryPath} from '../src/tunnels.js'
import {dist} from '../src/terrain.js'
import {placeName} from '../src/place.js'

// Replay the earlier steady-sun comparison on the same vegetation with
// no river cooling. No runtime switch changes rules in a saved game.
function stillAir(seed,via){
  const path=[{x:1150,y:1200},...via,{x:1550,y:1200}]
  let t=3+2*pantryPath.slice(1).reduce((d,p,i)=>d+dist(p,pantryPath[i]),0)/95
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],d=dist(p,q),n=Math.ceil(d/10)
    for(let j=0;j<n;j++){
      const v=(j+.5)/n
      const slow=bare(p.x+v*(q.x-p.x),p.y+v*(q.y-p.y),seed)
      t+=(1/70+1/53)*d/n/(slow ? .26 : 1)
    }
  }
  return Math.ceil(t)
}

test('the selectable Fair Oaks windows round-trip coordinates, field and Atlas outside masked cells',()=>{
  const all=windows()
  assert.equal(all.length,771)
  assert.equal(new Set(all.map(x=>x.seed)).size,all.length)
  const overlap=[]
  let faster=0,still=0,benefit=0,reverse=0
  for(const p of all){
    assert.deepEqual(parkAnchor(1150,1200,p.seed),[p.x,p.y])
    assert.deepEqual(nearWindow(p.x,p.y),p)
    assert.match(placeName(p.seed),/^Fair Oaks/)
    for(const [j,row] of windowGrid(p.seed).entries())for(const [i,n] of row.entries()){
      assert.ok(Number.isFinite(n))
      assert.equal(green(1150+i*80,1120+j*80,p.seed),n)
    }
    const r=patchRoutes(p.seed)
    assert.ok(r.direct>0&&r.direct<90&&r.detour>0&&r.detour<100)
    if(r.overlap)overlap.push(p.seed-1800000000)
    const uncooled=stillAir(p.seed,[])>Math.min(stillAir(p.seed,northRim),stillAir(p.seed,southRim))
    const current=r.direct>r.detour
    if(uncooled)still++
    if(current)faster++
    if(current&&!uncooled)benefit++
    if(!current&&uncooled)reverse++
  }
  assert.deepEqual(overlap,[1269,1270,1321,1392,1436,1496,1550,1746,1897,1950,2011,2066,2121])
  assert.equal(benefit,12)
  assert.equal(reverse,1)
  assert.deepEqual([stillAir(1800001490,[]),stillAir(1800001490,southRim),stillAir(1800001490,northRim)],[36,31,47])
  const flipped=patchRoutes(1800001490)
  assert.deepEqual([flipped.direct,flipped.detour],[19,22])
  assert.equal(still,110)
  assert.equal(faster,121)
})

function walk(seed,start,rim){
  let s=createGame(seed,'park')
  for(let i=0;i<start*30;i++)step(s)
  command(s,{type:'trail',id:0,points:rim?patchRoutes(seed).way:[]})
  command(s,{type:'food',id:0})
  for(let i=0;i<2400&&!s.stats.delivered;i++){
    step(s)
    if(i===200)s=JSON.parse(JSON.stringify(s))
  }
  assert.equal(s.stats.delivered,1)
  return Number((s.time-start).toFixed(2))
}
test('same load changes fastest trail across neighborhoods, then across light conditions',()=>{
  for(const [seed,t,sign] of [[1800001334,0,1],[1800001479,0,-1],[1800001334,60,-1]]){
    const direct=walk(seed,t,false),detour=walk(seed,t,true)
    console.log({seed,t,direct,detour})
    assert.ok(sign*(direct-detour)>(t===0?12:2))
  }
})
