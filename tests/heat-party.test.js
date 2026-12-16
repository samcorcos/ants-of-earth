import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {order,site,workers} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {muster} from '../src/foray.js'

function heat(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))))
  site(w).sim=s
  return {w,s,a:site(w)}
}
const atlas=w=>expeditionHTML(w,'garden','',['',''],false,{network:true})

test('Keeping eight takes only eligible sisters and charges the same five sugar even at risk',()=>{
  for(const sugar of [5,7,8]){
    const {w,s,a}=heat()
    s.sugar=sugar
    const {party,smaller}=muster(a)
    assert.deepEqual(smaller.party,party.slice(0,2))
    const text=atlas(w)
    assert.match(text,/Contest · 3 vs 4 · 5 sugar · Heat risk/)
    assert.match(text,/Keep 8 home · 2 vs 4 · 5 sugar/)
    assert.equal(text.includes('Keep 8 home · 2 vs 4 · 5 sugar · Heat risk'),sugar<8)
    assert.match(order(w,'raid','garden','hold'),/strength 2/)
    assert.equal(s.sugar,sugar-5)
    assert.equal(workers(s),8)
    assert.equal(s.outgoing,2)
    assert.deepEqual(w.trips.at(-1).party,smaller.party)
    assert.ok(s.ants.includes(party[2]))
    assert.doesNotMatch(atlas(w),/Keep 8 home/)
    assert.match(order(w,'raid','garden','hold'),/Party still away/)
    assert.equal(s.sugar,sugar-5)
  }
})

test('A stale heat choice never spends or removes workers',()=>{
  for(const change of ['cool','short','busy','eight']){
    const {w,s,a}=heat()
    const {party}=muster(a)
    if(change==='cool')s.history.holding=false
    if(change==='short')s.sugar=4
    if(change==='busy')for(const b of s.ants)if(!b.rival&&!party.slice(0,2).includes(b))b.load='sugar'
    if(change==='eight')s.ants=s.ants.filter(b=>!party.slice(1).includes(b))
    assert.equal(muster(a).smaller,null)
    assert.doesNotMatch(atlas(w),/Keep 8 home/)
    const before=structuredClone(s)
    assert.match(order(w,'raid','garden','hold'),/No smaller heat party|Need five sugar/)
    assert.deepEqual(s,before)
  }
})

test('With nine workers, one sister can go without calling a hauler or a guard away',()=>{
  const {w,s,a}=heat()
  const [hauler,guard,free]=muster(a).party
  hauler.haul={id:1}
  s.group={members:[{id:guard.id}]}
  const lost=s.ants.find(b=>!b.rival&&b.load)
  s.ants=s.ants.filter(b=>b!==lost)
  assert.equal(workers(s),9)
  assert.deepEqual(muster(a).smaller.party,[free])
  assert.match(order(w,'raid','garden','hold'),/strength 1/)
  assert.deepEqual(w.trips.at(-1).party,[free])
  assert.equal(workers(s),8)
  assert.ok(s.ants.includes(hauler)&&s.ants.includes(guard))
})

test('Posted strength counts once, a tie warns the right party and the raid clock takes priority',()=>{
  const {w,s,a}=heat(),red=site(w,'garden')
  s.sugar=21
  order(w,'defend','home')
  assert.match(atlas(w),/repair could stop the full party/)
  order(w,'defend','home')
  const text=atlas(w)
  assert.match(text,/Contest · 5 vs 4 · 5 sugar · Heat risk/)
  assert.match(text,/Keep 8 home · 4 vs 4 · 5 sugar/)
  assert.match(text,/repair could stop the smaller party/)
  assert.match(text,/7 workers \(need 8\) · 8 sugar \(need 3\) either way/)
  w.trips.push({kind:'theft',from:red.id,to:a.id,field:true,start:w.time,duration:45,progress:0,
    destSeed:s.seed,redSeed:red.redNest.seed})
  assert.match(atlas(w),/At most 3s to launch/)
  assert.doesNotMatch(atlas(w),/repair could stop/)
  assert.match(order(w,'raid','garden','hold'),/strength 4/)
  assert.equal(a.defense,2)
  assert.equal(s.sugar,8)
  assert.equal(w.trips.at(-1).duration,22)
  assert.equal(w.trips.at(-1).power,4)
})
