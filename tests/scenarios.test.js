import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command, createGame, step} from '../src/sim.js'
import {dist, route, point} from '../src/terrain.js'

function advance(s,seconds){
  for(let i=0;i<seconds*30;i++) step(s)
}

test('unspecified and unknown scenarios keep the original seeded oak yard',()=>{
  const s=createGame(42)
  assert.equal(s.mode,'oak')
  assert.deepEqual(createGame(42,'oak'),s)
  assert.deepEqual(createGame(42,'unknown'),s)
})

for(const mode of ['lean','crossing']){
  test(mode+' keeps both entrances and every food patch distinct and accessible',()=>{
    const s=createGame(42,mode)
    assert.equal(s.mode,mode)
    const identities=game=>game.foods.map(({id,name,kind,heavy})=>({id,name,kind,heavy}))
    assert.deepEqual(identities(s),identities(createGame()))
    const sites=[s.home,s.rival,...s.foods]
    for(const p of sites){
      assert.ok(s.obstacles.every(o=>dist(p,o)>=o.r+80))
      assert.ok(sites.every(q=>q===p||dist(p,q)>=180))
    }
    for(const f of s.foods){
      assert.equal(f.amount,f.max)
      for(const start of [s.home,s.rival]){
        assert.deepEqual(route(s,start,f).at(-1),point(f))
      }
    }
    for(const a of s.ants) assert.equal(dist(a,a.rival?s.rival:s.home),0)
  })

  test(mode+' offers reachable sugar, protein and a two-worker option before exploration',()=>{
    const s=createGame(42,mode)
    const [fruit,moth,beetle]=s.foods
    assert.ok([fruit,moth,beetle].every(f=>dist(s.home,f)<530))
    for(const f of [fruit,moth]){
      command(s,{type:'move',...point(f)})
      advance(s,12)
      assert.ok(f.seen)
      command(s,{type:'food',id:f.id})
      advance(s,20)
    }
    command(s,{type:'feed'})
    advance(s,18)
    assert.equal(s.stats.delivered,2)
    assert.equal(s.stats.fed,1)
    assert.ok(s.sugar>0)
    assert.equal(s.stats.lost,0)
  })
}

test('lean leaves a small local ration and rewards scouting south',()=>{
  const s=createGame(42,'lean')
  const fruit=s.foods.filter(f=>f.kind==='sugar')
  const near=fruit.filter(f=>dist(f,s.home)<530)
  assert.equal(near.length,1)
  assert.equal(near[0].amount,2)
  assert.equal(s.sugar,2)
  const plum=fruit.find(f=>f.y>1800&&f.x<1800)
  assert.ok(plum.amount>=30)
  command(s,{type:'move',...point(plum)})
  advance(s,15)
  assert.ok(plum.seen)
  assert.equal(s.stats.lost,0)
})

test('the crossing brings rival carriers to the shared fruit on their first outing',()=>{
  const s=createGame(42,'crossing')
  const patch=s.foods[6]
  command(s,{type:'move',...point(patch)})
  advance(s,10)
  assert.ok(patch.seen)
  assert.ok(patch.amount<patch.max)
  assert.ok(s.contact)
  assert.equal(s.ants[0].task,'flee')
  advance(s,8)
  assert.ok(dist(s.ants[0],s.home)<5)
  assert.equal(s.stats.lost,0)
})

test('detours preserve tie order, independent paths and clearance across restored sites',()=>{
  const a={x:100,y:300}, b={x:700,y:300}
  const yard={obstacles:[{x:400,y:300,r:80}]}
  const expected=route(yard,a,b)
  assert.equal(expected.length,2)
  assert.ok(expected[0].y>300) // first of the two equally short routes
  const moving=route(yard,a,b)
  moving[0].x=-1
  moving.shift()
  assert.deepEqual(route(yard,a,b),expected)
  const restored=structuredClone(yard)
  assert.deepEqual(route(restored,a,b),expected)
  const wider={obstacles:[{x:400,y:300,r:115}]}
  assert.ok(route(wider,a,b)[0].y>expected[0].y)
  assert.deepEqual(route(yard,a,b),expected)
})
