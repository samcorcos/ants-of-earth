import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,apply,migrate,register,snapshot} from '../server/region.js'
import {cropSight} from '../src/frontier-sight.js'

function race(guard){
  const w=migrate(JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/fig-v3.json.gz',import.meta.url)))))
  const [west,east]=w.players.slice(-2)
  const command=action=>apply(w,west,{type:'forage',action,to:5,enabled:true})
  command('wait')
  if(guard)command('duty')
  advance(w,8)
  return {w,west,east}
}

const inspect=s=>cropSight(s,s.nodes.find(n=>n.id===5),s.nodes.find(n=>n.id===6))

test('residents see a wait on the map but cannot distinguish standing orders until a worker turns',()=>{
  const before=[]
  for(const guard of [false,true]){
    const {w,east}=race(guard)
    const s=snapshot(w,east,0)
    const sight=inspect(s)
    assert.equal(sight.home.id,6)
    assert.equal(sight.label,'Waiting · 21s')
    assert.match(sight.detail,/first in line at the split fig/)
    before.push(sight)
    advance(w,4)
    apply(w,east,{type:'raid',from:6,to:5})
    const seen=inspect(snapshot(w,east,0))
    assert.equal(seen.label,guard?'Gate · 8s':'Waiting · 17s')
    if(guard)assert.match(seen.detail,/empty-handed/)
    advance(w,17)
    const pickup=inspect(snapshot(w,east,0))
    if(guard)assert.equal(pickup,undefined)
    else {
      assert.match(pickup.detail,/with split fig/)
      assert.equal(pickup.label,'Gate · 11s')
      advance(w,11)
      assert.equal(inspect(snapshot(w,east,0)),undefined)
    }
  }
  assert.deepEqual(before[0],before[1])
})

test('a neighboring observer with a visible guard count cannot see the shared crop',()=>{
  const {w}=race(false)
  const third=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,third,{type:'yard',action})
  apply(w,third,{type:'found',to:9})
  const s=snapshot(w,third,0)
  assert.ok(Number.isInteger(s.nodes.find(n=>n.id===5).guard))
  assert.equal(s.field,undefined)
  assert.equal(inspect(s),undefined)
})

test('losing a nest clears old sightings and removes the route into the field',()=>{
  const {w,east,west}=race(false)
  advance(w,18)
  for(let i=0;i<2;i++)apply(w,east,{type:'claim',from:6,to:5})
  advance(w,11)
  assert.equal(w.nodes[4].owner,east.id)
  assert.equal(inspect(snapshot(w,west,0)),undefined)
  assert.equal(inspect(snapshot(w,east,0)),undefined)
})
