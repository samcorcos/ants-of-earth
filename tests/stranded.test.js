import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load,dump} from '../src/save.js'
import {command,step} from '../src/sim.js'
import {advance,site,order} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {groupOrder,groupHTML} from '../src/groups.js'
import {distressQueue,respond} from '../src/distress.js'
import {raiding,raidFor} from '../src/raids.js'
import {ordersHTML} from '../src/orders.js'
import {expeditionHTML} from '../src/expedition.js'
import {atlasView} from '../src/unlocks.js'
import {welcomeHTML} from '../src/welcome.js'

function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function fork(w){
  return restore(dump({s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)}}))
}
function play(w,seconds){
  const s=site(w).sim
  for(let i=0;i<seconds*30;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function approach(){
  const w=restore(gunzipSync(readFileSync(new URL('fixtures/saves/summer-v6.json.gz',import.meta.url))).toString())
  for(let i=0;i<150&&!raidFor(w);i++)play(w,1/30)
  const s=site(w).sim,a=s.ants.find(a=>!a.rival&&a.number===5)
  assert.equal(raidFor(w)?.side,'NW')
  assert.ok(a.health>.35&&a.health<.7)
  command(s,{type:'switch',id:a.id})
  command(s,{type:'move',x:815,y:750})
  command(s,{type:'assign',id:11})
  order(w,'defend','home')
  order(w,'defend','home')
  return w
}
function warning(){
  const w=approach()
  play(w,6)
  assert.match(order(w,'raid',raidFor(w).from),/1, 2, 3/)
  play(w,1)
  return w
}

test('arriving one tick before Red enters stops the raid but a tied arrival does not',()=>{
  const w=approach(),source=raidFor(w).from
  const atlas=w=>expeditionHTML(w,source,'',['',''])
  assert.match(atlas(w),/keep Red out of Oak Hollow. At most 3s to launch/)
  assert.match(welcomeHTML(w),/Raid · Red in 25s/)
  play(w,89/30)
  const early=fork(w)
  assert.match(atlas(early),/At most 1s to launch/)
  order(early,'raid',source)
  assert.doesNotMatch(atlas(early),/keep Red out/)
  const underway=fork(early)
  play(underway,1/30)
  assert.match(atlas(underway),/arrives in 22s/)
  assert.doesNotMatch(atlas(underway),/Cover the entrance/)
  play(w,1/30)
  assert.match(atlas(w),/Red reaches Oak Hollow first. A win can prevent theft/)
  order(w,'raid',source)
  assert.match(atlas(w),/arrives in 22s. Cover the entrance/)
  for(const branch of [early,w]){
    play(branch,23)
    assert.equal(site(branch,source).owner,'wild')
    assert.ok(branch.log.some(e=>e.id===source&&e.text.endsWith('site open to queens')))
  }
  assert.equal(site(early).sim.incursion,undefined)
  assert.equal(raidFor(early),undefined)
  assert.ok(early.trips.some(t=>t.kind==='theft'),'the withdrawal is still scheduled')
  for(const network of [true,false]){
    assert.ok(!atlasView(early,{network}).trips.some(t=>t.kind==='theft'))
    assert.ok(atlasView(w,{network}).trips.includes(raidFor(w)))
  }
  assert.doesNotMatch(atlas(early),/Red raid → Oak Hollow/)
  assert.doesNotMatch(welcomeHTML(early),/Raid ·|Raid in|Red still at/)
  assert.match(welcomeHTML(w),/Red still at Oak Hollow · 19s left. No theft possible/)
  assert.match(atlas(w),/Red raid → Oak Hollow · no theft · 19s left/)
  assert.equal(raidFor(w)?.raiders.length,3)
  assert.ok(site(w).sim.incursion)
})

test('taking Rose Garden stops theft but an assigned defense must still face Red in the yard',()=>{
  const w=warning(),s=site(w).sim
  assert.match(groupOrder(s,'gate',raidFor(w)),/2 assigned/)
  play(w,22)
  const copy=fork(w),yard=site(copy).sim,t=raidFor(copy)
  assert.equal(site(copy,'garden').owner,'wild')
  assert.ok(t&&t.raiders.length===3)
  assert.equal(raiding(copy,t),false)
  assert.ok(atlasView(copy,{network:true}).trips.includes(t))
  assert.equal(yard.group?.mode,'gate')
  const alert=distressQueue(copy).find(a=>a.kind==='raid')
  assert.ok(alert.live&&alert.stranded)
  assert.match(alert.status,/No theft/)
  assert.doesNotMatch(alert.actions,/post:/)
  assert.equal(respond(copy,'post','home'),'The situation has changed.')
  play(copy,17)
  assert.equal(yard.stats.lost,0)
  assert.equal(yard.group,null)
  assert.ok(!yard.incursion&&!raidFor(copy))
  assert.ok(!atlasView(copy,{network:true}).trips.some(t=>t.kind==='theft'))
  assert.equal(site(copy).defense,2)
  assert.equal(yard.stats.delivered,107)
})

test('take an injured scout inside or inherit her sister’s actual delivery and rethink Focus',()=>{
  const w=warning(),s=site(w).sim
  play(w,19)
  assert.match(groupHTML(s,raidFor(w)),/data-act="home">Shelter inside/)
  assert.ok(s.events.some(e=>e.text.includes('H to shelter')))
  const safe=fork(w),a=site(safe).sim
  command(a,{type:'home'})
  play(safe,6)
  assert.equal(a.stats.lost,0)
  assert.equal(a.ants.find(b=>b.id===a.player).inside,true)

  play(w,3)
  const html=ordersHTML(s,(id,text)=>text,undefined,w)
  assert.match(html,/Red still here/)
  assert.doesNotMatch(html,/pay 4 sugar per post/)
  assert.match(groupOrder(s,'gate',raidFor(w)),/Need a free/)
  play(w,3)
  assert.deepEqual([s.clash.number,s.clash.ours,s.clash.theirs,s.clash.fallen],[5,3,3,true])
  const b=s.ants.find(a=>a.id===s.player)
  assert.deepEqual([b.number,b.auto,b.load,b.task],[4,true,'protein','home'])
  assert.ok(s.events.some(e=>e.text.includes('T to take over')))
  const panel=groupHTML(s,raidFor(w))
  assert.match(panel,/following Worker 4 carrying protein · Auto/)
  assert.ok(panel.includes('data-act="take:'+b.id+'"'))
  assert.match(panel,/data-act="balance">Restore balance/)
  const manual=fork(w),other=site(manual).sim
  command(other,{type:'switch',id:b.id})
  const c=other.ants.find(a=>a.id===other.player)
  assert.deepEqual([c.auto,c.load,c.task],[false,'protein','home'])
  command(s,{type:'assign',id:-1})
  const before=b.career.delivered
  play(w,40)
  assert.equal(b.career.delivered,before+2)
  assert.ok(s.sugar>=15)
  assert.ok(b.auto)
  assert.equal(s.stats.lost,1)
})
