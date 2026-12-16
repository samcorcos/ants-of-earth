import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {site,advance,leadFlight} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {clutchHint} from '../src/founding.js'

// Earn the first worker through the same Creek turn as the trial.
const {realm:w,s:home}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/creek.json.gz',import.meta.url))))
site(w).sim=home
leadFlight(w,'creek',1)
w.journey.scout=3
for(let i=0;i<2000&&w.journey;i++){
  step(site(w).sim)
  advance(w,1/30)
}
assert.equal(w.active,'creek')
function visit(){
  const s=structuredClone(site(w).sim),a=s.ants[0]
  const follow=(id,repeat=true)=>{
    const f=s.foods[id]
    command(s,{type:'move',scentId:id,x:f.x,y:f.y,repeat})
  }
  const until=check=>{
    for(let i=0;i<1800&&!check();i++)step(s)
    assert.ok(check(),a.task+' at '+s.time)
  }
  function goal(){
    const g=clutchHint(s,a)
    assert.match(g[0],/Second batch/)
    assert.ok(g[1].length<=140)
    return g
  }
  return {s,a,follow,until,goal}
}

test('a lone worker stuck on heavy prey can backtrack and find a small meal',()=>{
  const {s,a,follow,until,goal}=visit()
  follow(2)
  assert.match(goal()[1],/savory scent/)
  assert.doesNotMatch(goal()[1],/beetle/i)
  until(()=>a.task==='waiting')
  assert.equal(goal()[2],'help')
  assert.match(goal()[1],/Press C/)
  command(s,{type:'move',x:s.home.x,y:s.home.y})
  until(()=>a.task==='idle')
  follow(1)
  until(()=>a.inside&&a.load==='protein')
  assert.match(goal()[1],/Press N/)
  assert.equal(goal()[2],'feed')
  command(s,{type:'feed',queue:true,resume:true})
  assert.match(goal()[1],/Meal queued.*skip/)
  assert.doesNotMatch(goal()[1],/Find a savory/)
  until(()=>a.task==='feed')
  assert.match(goal()[1],/Feeding a larva/)
  until(()=>s.stats.fed===1&&!a.inside)
  assert.match(goal()[1],/K ends Repeat/)
  command(s,{type:'dig',queue:true})
  assert.ok(!a.haul)
  assert.match(goal()[1],/making room/)
  until(()=>s.rooms===1)
})

test('the confirmed fruit order and a manually queued meal keep their own feedback',()=>{
  const {s,a,follow,until,goal}=visit()
  command(s,{type:'food',id:3})
  assert.match(goal()[1],/Going to Plum/)
  until(()=>a.load==='sugar')
  assert.match(goal()[1],/bringing sugar/)
  until(()=>s.stats.delivered===1)
  follow(1,false)
  until(()=>a.load==='protein')
  command(s,{type:'feed',queue:true})
  assert.match(goal()[1],/Meal queued/)
  assert.doesNotMatch(goal()[1],/repeat|skip/i)
  until(()=>s.stats.fed===1)
})
