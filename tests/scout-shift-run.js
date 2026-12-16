// After tests/cohort-field.js DIR. At drought peak the migrant is healthy
// and a local scout is in danger. Compare orders at the same world tick.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {inspectorHTML} from '../src/roles.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const raw=readFileSync(join(dir,'open-local-612.json'))
const worker=(s,id)=>s.ants.find(a=>!a.rival&&a.number===id)
const strength=a=>Math.round(a.health*100)

function trial(action){
  const w=restore(raw),s=site(w,'desert').sim,e=s.lineage.economy
  const a=worker(s,4),guest=worker(s,7),before=a.career.delivered
  assert.deepEqual([guest.origin,guest.career.originNumber,strength(guest)],['Willow Creek',8,100])
  assert.ok(!a.origin&&a.auto&&!a.inside&&!a.load&&a.career.brood==='local')
  assert.deepEqual([a.task,before,strength(a)],['scout',5,14])
  assert.deepEqual([s.sugar,e.reserve,workers(s),s.stats.lost],[0,16,10,0])
  const inspect=b=>inspectorHTML(s,b,()=>'',()=>'')
  assert.match(inspect(guest),/Willow Creek · originally Worker 8/)
  assert.match(inspect(a),/14% strength/)
  assert.match(inspect(a),/survived 3 scares/)
  assert.ok(!s.ants.some(b=>b.rival&&b.visible))
  assert.ok(visit(w,'desert'))
  if(action!=='wait'&&action!=='nurse-only'){
    assert.match(lineageOrder(s,'mill'),/Mill now/)
    assert.match(lineageOrder(s,'reserve'),/Weather reserve/)
    assert.deepEqual([s.sugar,e.reserve],[12,4])
  }
  if(action.includes('nurse')){
    const sister=action==='healthy-nurse'?worker(s,1):a
    command(s,{type:'role',id:sister.id,role:'nurse'})
    assert.ok(sister.auto&&sister.role==='nurse')
  }
  if(action==='retreat'||action==='rest'){
    command(s,{type:'switch',id:a.id})
    assert.equal(s.player,a.id)
    command(s,{type:'retreat'})
    assert.equal(a.task,'flee')
  }
  if(action!=='rest')assert.ok(visit(w,'creek'))
  const result={action,losses:[]}
  let alive=s.ants.filter(b=>!b.rival)
  for(let tick=1;tick<=138*30;tick++){
    run(w,1/30)
    if(w.active==='desert'&&a.task==='idle'&&a.health>=.8){
      result.returned=tick/30
      command(s,{type:'auto'})
      assert.ok(visit(w,'creek'))
    }
    if(action==='mill'&&tick===2455)snapshot(w,'scout-last-second')
    if(s.stats.lost>result.losses.length){
      const lost=alive.find(b=>!s.ants.includes(b))
      const cause=s.events.findLast(x=>x.text.startsWith('Worker lost'))?.text
      assert.ok(lost&&cause)
      result.losses.push({seconds:tick/30,number:lost.number,cause})
      alive=alive.filter(b=>b!==lost)
    }
  }
  assert.equal(w.active,'creek')
  assert.ok(s.ants.includes(guest))
  Object.assign(result,{present:s.ants.includes(a),workers:workers(s),sugar:s.sugar,
    seeds:e.reserve,personal:a.career.delivered-before,deliveries:s.stats.delivered})
  if(result.present)result.strength=strength(a)
  if(action==='nurse'||action==='retreat'){
    assert.ok(visit(w,'desert'))
    snapshot(w,'scout-'+action+'-shelf')
    const six=lineageOrder(s,'shelf-6')
    if(action==='nurse')assert.match(six,/Seeds moved/)
    else{
      assert.match(six,/Not enough dry seeds/)
      assert.match(lineageOrder(s,'shelf-3'),/Seeds moved/)
    }
    result.batch=e.tray.n
  }
  console.log(JSON.stringify(result))
  return result
}

const wait=trial('wait'),mill=trial('mill')
assert.deepEqual(wait.losses.map(x=>x.number),[10,4])
assert.match(wait.losses[0].cause,/sugar exhausted/)
assert.deepEqual(mill.losses,wait.losses.slice(1))
assert.match(mill.losses[0].cause,/rivals/)
const shift=trial('nurse')
assert.deepEqual([shift.workers,shift.strength,shift.personal],[10,100,0])
const healthy=trial('healthy-nurse')
assert.deepEqual(healthy.losses,mill.losses)
for(const key of ['deliveries','sugar','seeds'])assert.equal(healthy[key],shift[key])
const retreat=trial('retreat')
assert.deepEqual([retreat.workers,retreat.deliveries,retreat.batch,shift.batch],[10,shift.deliveries,3,6])
assert.ok(retreat.sugar>shift.sugar&&retreat.personal>shift.personal)
const rest=trial('rest')
assert.ok(rest.returned>0&&rest.strength>35)
assert.equal(rest.workers,10)
assert.ok(shift.seeds>rest.seeds&&rest.seeds>retreat.seeds)
const nurse=trial('nurse-only')
assert.deepEqual(nurse.losses,wait.losses.slice(0,1))
assert.ok(nurse.present)

// The player can see the rival here. Both responses must work after
// reloading, even though neither order instantly heals a worker.
const last=readFileSync(join(dir,'scout-last-second.json'))
for(const action of ['wait','nurse','retreat']){
  const w=restore(last),s=site(w,'desert').sim,a=worker(s,4)
  assert.ok(s.ants.some(b=>b.rival&&b.visible&&!b.inside&&Math.hypot(b.x-a.x,b.y-a.y)<120))
  if(action!=='wait'){
    assert.ok(visit(w,'desert'))
    if(action==='nurse')command(s,{type:'role',id:a.id,role:'nurse'})
    else{
      command(s,{type:'switch',id:a.id})
      command(s,{type:'retreat'})
    }
    assert.ok(visit(w,'creek'))
  }
  run(w,1)
  assert.equal(s.ants.includes(a),action!=='wait')
  run(w,9)
  assert.equal(workers(s),action==='wait'?9:10)
  if(action!=='wait')assert.ok(a.health>0&&a.health<=.35)
  console.log('Last second',action,workers(s),a.task)
}
