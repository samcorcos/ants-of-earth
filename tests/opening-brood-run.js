// node tests/opening-brood-run.js [directory for playable saves]
// Start each branch at the same Oak opening, with the real 30 Hz game clock.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {advance,campaign,site,workers} from '../src/campaign.js'
import {createGame,command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {openingBrood} from '../src/cohorts.js'
import {dump,load} from '../src/save.js'

const dir=process.argv[2]
if(dir)mkdirSync(dir,{recursive:true})
const now=s=>Math.round(s.time*1000)/1000
const snapshot=(w,key)=>{
  if(!dir)return
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  const raw=dump({s,realm,muted:true,scents:true})
  assert.deepEqual(openingBrood(load(raw).s),openingBrood(s))
  writeFileSync(join(dir,key+'.json'),raw)
}

function select(s,id,repeat){
  const f=s.foods[id]
  if(f.seen)return command(s,{type:repeat?'repeat':'food',id})
  command(s,{type:'move',x:f.x,y:f.y,scentId:id,repeat})
}

function play(plan){
  const s=createGame(42),w=campaign(s,'trail'),a=s.ants[0]
  const sweet=['sugar','none','late'].includes(plan)
  const repeat=['repeat','n','switch'].includes(plan)
  const feed=['early','late','n','switch'].includes(plan)
  const report={plan,samples:{}}
  select(s,sweet?0:1,sweet||repeat)
  for(let tick=1;tick<=30*480;tick++){
    if(plan==='late'&&!report.left&&tick>70*30&&!a.load){
      select(s,1,false)
      report.left=now(s)
    }
    if(feed&&a.load==='protein'&&!report.queued){
      assert.equal(openingBrood(s).next,'carrying')
      if(plan==='switch')snapshot(w,'incoming')
      command(s,{type:'feed',queue:true,resume:!!a.haul})
      assert.equal(openingBrood(s).next,'queued')
      report.queued=now(s)
    }
    const before=a.career.delivered,food=a.load
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(a.career.delivered>before&&food==='protein'&&!report.stored){
      report.stored=now(s)
      if(plan==='auto')command(s,{type:'auto'})
      if(plan==='shelf'){
        assert.equal(openingBrood(s).next,'stored')
        snapshot(w,'stored')
        select(s,0,true)
      }
    }
    if(s.stats.fed&&!report.served){
      const p=openingBrood(s)
      assert.equal(p.next,'pupa')
      assert.equal(p.seconds,240)
      Object.assign(report,{served:now(s),feeder:p.feeder,hand:p.hand,trip:p.trip,sugarAtMeal:s.sugar})
      if(['early','late','switch'].includes(plan))select(s,0,true)
      if(plan==='switch')snapshot(w,'served')
    }
    // An intentionally restrictive control. Stop after six peach deliveries
    // and keep the new worker in the nursery. In the ordinary sugar branch
    // the helpers can find protein on their own, even if the player never does.
    if(plan==='none'){
      if(a.auto&&a.career.delivered>=6)command(s,{type:'cancel'})
      const sister=s.ants.find(b=>!b.rival&&b.number===2)
      if(sister&&sister.role!=='nurse')command(s,{type:'role',role:'nurse',id:sister.id})
      assert.equal(s.protein,0)
    }
    for(const b of s.ants){
      if(b.rival)continue
      if(b.number===2)report.second??=now(s)
      if(b.number!==3)continue
      if(!report.third){
        report.third=now(s)
        const p=openingBrood(s)
        assert.equal(p.next,'emerged')
        assert.equal(p.feeder,report.feeder)
        assert.equal(p.trip,report.trip)
        if(plan==='switch')snapshot(w,'emerged')
      }
      if(b.task!=='idle')report.firstJob??=[now(s),b.task]
      if(b.career.delivered)report.firstLoad??=now(s)
    }
    if([60,180,300,480].includes(tick/30)){
      report.samples[tick/30]={sugar:s.sugar,protein:s.protein,workers:workers(s),
        loads:s.stats.delivered,fed:s.stats.fed,lost:s.stats.lost}
      if(tick===9000)snapshot(w,plan+'-300')
    }
  }
  console.log(JSON.stringify(report))
  assert.equal(report.second,180)
  if(report.served)assert.ok(Math.abs(report.third-report.served-240)<.04)
  return report
}

const [early,late,sugar,none,stored,auto,repeat,n,swap]=
  ['early','late','sugar','none','shelf','auto','repeat','n','switch'].map(play)
assert.equal(early.stored,stored.stored)
assert.equal(stored.stored,auto.stored)
assert.equal(early.hand,true)
assert.equal(auto.hand,false)
assert.ok(early.served<late.served&&late.served<stored.served)
assert.ok(sugar.served>sugar.second)
assert.equal(none.served,undefined)
assert.equal(none.third,undefined)
assert.equal(repeat.stored,n.stored)
assert.ok(n.trip&&n.served<repeat.served)
assert.equal(n.served,swap.served)
assert.ok(sugar.samples[60].sugar>swap.samples[60].sugar)
assert.ok(swap.samples[300].workers>sugar.samples[300].workers)
assert.ok(swap.firstLoad<300&&late.third>300)
