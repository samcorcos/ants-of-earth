// Follow the same worker after Grant independence, with and without
// first paying for a chamber and permanently moving an experienced Nurse.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {available} from '../src/migration.js'
import {expeditionHTML} from '../src/expedition.js'
import {releaseAdvice,caretakerHTML} from '../src/caretaker.js'
import {run,summary,restore,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
if(!dir)throw Error('Pass the earned cultivar-run.js output directory')
const out=join(dir,'kin')
mkdirSync(out,{recursive:true})
const read=file=>readFileSync(join(dir,file+'-report.json'))
const show=n=>{
  const s=n.sim
  return {...summary(n),delivered:s.stats.delivered,rooms:s.rooms,
    crew:s.ants.filter(a=>!a.rival).map(a=>a.number+' '+a.role+' '+a.task)}
}
const daughter=w=>site(w,'desert')
const mother=w=>site(w,'creek')
const first=w=>daughter(w).sim.ants.find(a=>!a.rival&&a.number===1)

function send(w,role){
  const d=daughter(w),s=d.sim
  assert.equal(w.active,d.id)
  command(s,{type:'dig'})
  for(let t=0;t<60&&!s.rooms;t++)run(w,1)
  assert.equal(s.rooms,1)
  assert.ok(visit(w,'creek'))
  const a=available(mother(w).sim).find(a=>a.role===role)
  assert.ok(a,'no '+role+' to move')
  const response=order(w,'chooseMigrant',d.id,a.id)
  const migrant=w.trips.find(t=>t.kind==='move'&&t.to===d.id)
  assert.ok(migrant,response)
  return {role,number:a.number,duration:migrant.duration,origin:mother(w).name}
}

function play(raw,plan,end=210){
  let w=restore(raw),m=mother(w),d=daughter(w)
  const start=w.time
  const clock=()=>Math.round(w.time-start)
  const row={plan,start:show(d),home:show(m)}
  if(plan==='general')command(d.sim,{type:'role',role:'general',id:first(w).id})
  if(['return','wait','helper'].includes(plan)){
    row.sent=send(w,plan==='helper'?'general':'nurse')
    row.left=clock()
    if(plan!=='return'){
      run(w,row.sent.duration+1)
      assert.equal(d.sim.incoming,0)
      assert.ok(d.sim.ants.some(a=>!a.rival&&a.origin===row.sent.origin))
    }
  }
  assert.ok(visit(w,m.id))
  row.split=clock()
  const advice=releaseAdvice(w,d)
  if(plan==='now')assert.match(advice,/Dig a chamber and send a Nurse/)
  if(plan==='return')assert.match(advice,/Workers still crossing cannot settle.*40s/)
  if(plan==='wait')assert.equal(advice,'')
  if(plan==='matched')assert.match(advice,/garden needs leaves/)
  if(advice)assert.ok(expeditionHTML(w,d.id,'').includes(advice))
  snapshot(w,plan+'-release',out)
  if(plan!=='kept')assert.match(order(w,'split',d.id),/own lineage/)
  for(let t=clock();t<end;t++){
    run(w,1)
    if(d.owner==='wild')break
    const s=d.sim,e=s.lineage.economy
    if(first(w)?.role==='general')row.general??=clock()
    if(s.stats.delivered>row.start.delivered)row.delivery??=clock()
    if(e.harvest>row.start.harvest)row.crop??=clock()
    if(s.ants.some(a=>!a.rival&&a.number>1&&!a.origin))row.sister??=clock()
    if(clock()===90)row.ninety=show(d)
    if(clock()===145){
      row.critical=show(d)
      row.source=show(m)
    }
    if(clock()===row.split+5){
      const prior=show(d),report=caretakerHTML(w,d)
      w=restore(snapshot(w,plan+'-decided',out))
      d=daughter(w)
      m=mother(w)
      assert.deepEqual(show(d),prior)
      assert.equal(caretakerHTML(w,d),report)
      if(plan==='now')assert.match(report,/became a General/)
    }
  }
  row.owner=d.owner
  if(d.sim){
    row.care=d.sim.care?.history
    row.end=show(d)
    row.priority=d.sim.care?.priority
  }
  row.parent=show(m)
  row.log=w.log.filter(e=>e.time>=start&&e.id===d.id).map(e=>e.text)
  snapshot(w,plan+'-end',out)
  console.log(JSON.stringify(row))
  return row
}
const wet=read('desert-wet-keep')
const [now,general,kept,returned,waited,helper]=['now','general','kept','return','wait','helper'].map(plan=>play(wet,plan))
const matched=play(read('desert-dry-return'),'matched')
assert.ok(now.delivery<now.sister&&general.delivery<general.sister)
assert.equal(kept.general,undefined)
assert.equal(kept.critical.delivered,0)
assert.ok(now.critical.sugar>kept.critical.sugar)
assert.equal(matched.start.harvest,1)
assert.ok(matched.delivery<matched.sister)
assert.equal(returned.left,waited.left)
assert.equal(returned.sent.number,waited.sent.number)
assert.ok(returned.log.some(line=>line.includes('returned to Willow Creek')))
assert.equal(returned.critical.harvest,0)
assert.equal(waited.critical.harvest,1)
assert.ok(waited.crop<waited.sister)
assert.ok(waited.source.harvest<returned.source.harvest)
assert.equal(helper.critical.harvest,0)
assert.ok(helper.delivery<helper.sister)
