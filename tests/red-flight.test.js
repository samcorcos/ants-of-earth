import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,act,play} from './border-run.js'
import {site,cost} from '../src/campaign.js'
import {command,worker} from '../src/sim.js'
import {redCache,redFlight} from '../src/red-flight.js'

test('a queen cannot borrow from tomorrow’s foragers, visitors or the other colony',()=>{
  const w=start(),n=site(w),s=n.sim,r=s.rival,price=cost(site(w,'garden'))
  Object.assign(r,price)
  for(let i=0;i<3;i++)worker(s,true)
  assert.equal(redFlight(n,price),undefined)
  const visitor=worker(s,true)
  visitor.visiting=true
  assert.equal(redFlight(n,price),undefined)
  delete visitor.visiting
  for(const resource of ['sugar','protein']){
    r[resource]--
    assert.equal(redFlight(n,price),undefined)
    r[resource]++
  }
  assert.ok(redFlight(n,price))
  assert.equal(r.sugar,0)
  assert.equal(r.protein,0)
  Object.assign(r,price)
  s.time+=144
  assert.equal(redFlight(n,price),undefined)
  s.time++
  assert.ok(redFlight(n,price))
})

test('a real worker can cross to the stores before takeoff and delay Red’s first settlement',()=>{
  const source=start(42),s=site(source).sim
  for(let t=0;t<1600&&!redCache(s);t++){act(source,t);play(source,1)}
  const cache=redCache(s)
  assert.ok(cache)
  assert.ok(!source.trips.some(t=>t.kind==='red'))
  assert.ok(!source.log.some(l=>l.text.startsWith('Red settled')))
  function first(raid){
    const w=JSON.parse(JSON.stringify(source)),home=site(w).sim
    if(raid){
      const free=home.ants.find(a=>!a.rival&&!a.load)
      command(home,{type:'switch',id:free.id})
      command(home,{type:'move',...cache.point})
    }
    let stole=false
    for(let i=0;i<320;i++){
      play(w,1)
      if(home.rival.flight?.raided&&home.ants.find(a=>a.id===home.player)?.load==='protein')stole=true
      if(w.nodes.some(n=>n.owner==='red')){
        assert.equal(stole,raid)
        return i+1
      }
    }
    assert.fail('No Red settlement')
  }
  const passive=first(false),raid=first(true)
  console.log({cue:Math.round(source.time),passive,raid})
  assert.ok(passive>=40+26)
  assert.ok(raid>=passive+15)
})
