// node tests/kin-supplies-run.js DIR after tests/release-opportunity.js DIR.
// An announcement is conditional. Let Rose spend its own stores, then
// compare keeping both nests with ceding Oak, or leaving the queen alone.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,launch,workers} from '../src/campaign.js'
import {unlocks} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {kinTarget,kinWarning} from '../src/kin-flight.js'
import {cost} from '../src/lineage.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const read=key=>readFileSync(join(dir,key+'.json'))
const save=(w,key)=>snapshot(w,'rose-'+key,dir)
const tick=w=>run(w,1/30)
const atlas=(w,id)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const at=w=>Math.round(w.tick/3)/10

function prepare(){
  const w=restore(read('first-delegate-room')),n=site(w,'garden'),s=n.sim
  assert.ok(visit(w,n.id))
  assert.ok(atlas(w,n.id).includes('data-act="branch:garden"'))
  assert.match(atlas(w,n.id),/FIELD REPORTS/)
  assert.match(order(w,'releaseHere',n.id),/own lineage/)
  assert.match(atlas(w,n.id),/FIELD REPORTS/)
  const target=site(w,'creek')
  function announced(){
    for(let t=0;t<30*600&&!n.intent;t++)tick(w)
    assert.equal(kinTarget(w,n),target)
    const warning=kinWarning(w,target)
    assert.equal(warning.seconds,45)
    assert.match(warning.detail,/Canopy walkers · 15% lower upkeep expected/)
    assert.match(warning.detail,/below 22 sugar or 4 protein/)
    assert.match(atlas(w,n.id),/below 22 sugar or 4 protein/)
    assert.ok(w.log.some(r=>r.id===n.id&&r.text.includes('departure in 45s if stores hold')))
    console.log('notice',at(w),workers(s),'workers',s.sugar,'sugar',s.protein,'protein')
    return w.tick
  }
  const first=announced()
  assert.equal(s.sugar,22)
  save(w,'first-plan')
  while(n.intent&&w.tick<first+45*30)tick(w)
  assert.ok(!n.intent&&s.sugar<22)
  assert.equal(kinWarning(w,target),undefined)
  assert.match(atlas(w,n.id),/called off the Willow Creek flight · 21 sugar left, needs 22/)
  assert.doesNotMatch(atlas(w,n.id),/Reunite now/)
  console.log('withdrawn',at(w),s.sugar,'sugar')
  save(w,'called-off')
  while(w.tick<first+20*30)tick(w)
  assert.equal(kinTarget(w,n),undefined)
  save(w,'old-deadline')
  const second=announced()
  assert.ok(second>first+45*30)
  run(w,20)
  assert.match(atlas(w,n.id),/Queen for Willow Creek in 25s.*Reunite now/s)
  save(w,'new-deadline')
  tick(w)
  assert.match(atlas(w,n.id),/Queen for Willow Creek in 25s.*Reunion cannot stop/s)
}

function play(key,mode){
  const w=restore(read('rose-'+key+'-deadline'))
  const home=site(w),n=site(w,'garden'),target=site(w,'creek'),start=w.tick
  const sugar=home.sim.sugar
  if(mode==='back'){
    assert.match(order(w,'steward',n.id),/Following/)
    assert.equal(home.sim.sugar,sugar)
  }
  if(mode==='early'||mode==='late'){
    if(mode==='late')tick(w)
    assert.match(order(w,'reunite',n.id),/Reunion party to Rose Garden/)
    assert.equal(home.sim.sugar,sugar-12)
    assert.match(atlas(w,n.id),mode==='early'?/due before departure/:/due after departure/)
  }
  while(w.tick<start+25*30)tick(w)
  const leaving=()=>w.trips.find(t=>t.to===target.id)
  if(mode==='early'||mode==='back'){
    assert.equal(n.owner,'us')
    assert.ok(!leaving())
    assert.ok(visit(w,n.id))
    assert.ok(atlas(w,target.id).includes('data-act="found:1"'))
    assert.match(launch(w,target.id,1),/Queen in flight/)
    assert.equal(leaving().kind,'found')
  }else if(key==='new'){
    assert.equal(leaving().kind,'kin')
    if(mode==='late'){
      assert.equal(n.owner,'kin')
      tick(w)
      assert.equal(n.owner,'us')
      assert.equal(leaving().kind,'kin')
    }
  }else assert.ok(!leaving())
  while(w.tick<start+75*30+3)tick(w)
  const summary=b=>[b.owner,b.sim?.sugar,b.sim?.protein,b.sim&&workers(b.sim)]
  const report={key,mode,time:at(w),oak:summary(home),rose:summary(n),creek:summary(target)}
  if(target.sim){
    report.upkeep=cost(target.sim.lineage.genes.climate,target.id)
    assert.equal(target.sim.lineage.history.at(-1).choice,'shade')
  }
  console.log(JSON.stringify(report))
  save(w,key+'-'+mode)
  return report
}
if(!process.argv.includes('--prepared'))prepare()
if(!process.argv.includes('--prepare')){
  const waiting=play('old','wait'),back=play('old','back')
  assert.equal(waiting.creek[0],'wild')
  assert.deepEqual([back.oak[0],back.rose[0],back.creek[0]],['kin','us','us'])
  const free=play('new','wait'),early=play('new','early'),late=play('new','late')
  assert.deepEqual([free.oak[0],free.rose[0],free.creek[0]],['us','kin','kin'])
  assert.deepEqual([early.oak[0],early.rose[0],early.creek[0]],['us','us','us'])
  assert.deepEqual([late.oak[0],late.rose[0],late.creek[0]],['us','us','kin'])
  assert.equal(free.oak[1]-early.oak[1],12)
  assert.equal(free.rose[1]-early.rose[1],4)
  assert.deepEqual(early.oak,late.oak)
  assert.deepEqual(early.rose,late.rose)
  assert.equal(early.upkeep,-13)
  assert.equal(early.upkeep,late.upkeep)
  assert.equal(free.upkeep,early.upkeep)
}
