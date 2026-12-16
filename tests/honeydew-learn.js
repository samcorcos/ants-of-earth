// An earned Garden comparison. The flight, chambers, shipments and role
// changes all use the regular campaign. See research/honeydew-news.md.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {load} from '../src/save.js'
import {site,visit,order} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command} from '../src/sim.js'
import {recruitOrder,carriedReport} from '../src/recruit.js'
import {point,dist} from '../src/terrain.js'
import {flight} from './rose-trace.js'
import {run,snapshot} from './scout-agreement.js'

const {values}=parseArgs({options:{from:{type:'string'},save:{type:'string'},only:{type:'string'}}})
function unpack(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
const start=values.from?readFileSync(values.from):snapshot(flight())
const worker=(s,id)=>s.ants.find(b=>!b.rival&&b.number===id)
const tick=w=>run(w,1/30)
const seconds=s=>+s.time.toFixed(2)

function supply(w){
  assert.ok(visit(w,'home'))
  const note=order(w,'supply','garden')
  assert.match(note,/Six sugar traveling/)
  assert.ok(visit(w,'garden'))
}

function news(){
  const w=unpack(start),s=site(w).sim
  const a=worker(s,1),helper=worker(s,3)
  recruitOrder(s,'gate')
  ecologyOrder(s,'thin')
  supply(w)
  command(s,{type:'food',id:3})
  for(let i=0;i<45*30;i++){
    const stored=a.career.delivered
    tick(w)
    if(!a.auto&&a.career.delivered>stored)command(s,{type:'auto'})
    if(!a.career.delivered||!a.load)continue
    run(w,1)
    const note=s.recruit.reports[3]
    const evidence={time:seconds(s),pantry:s.sugar,report:note,worker:a.number,
      here:s.recruit.memory[a.id][3],message:carriedReport(s,a),distance:Math.round(dist(a,s.home))}
    if(values.save)writeFileSync(values.save+'-news.json',snapshot(w))
    assert.ok(a.load&&evidence.here.amount===3&&note.amount===3&&note.worker===a.number)
    assert.match(evidence.message,/gate still expects plenty/)
    command(s,{type:'role',id:helper.id,role:'carrier'})
    tick(w)
    console.log('New carrier',JSON.stringify({...evidence,choice:helper.outbound?.job,source:helper.source}))
    assert.equal(helper.outbound?.job,'forage')
    assert.equal(helper.source,3)
    return
  }
  assert.fail('Worker 01 did not make a second trip')
}

function alarms(supplied,late){
  const w=unpack(start),s=site(w).sim
  if(!late)recruitOrder(s,'gate')
  run(w,1)
  command(s,{type:'move',...point(s.home)})
  const dates=supplied?[109,136]:[]
  let warning
  for(let i=0;i<115*30;i++){
    tick(w)
    const {age,rose:r}=s.ecology
    if(late&&age>=110&&!s.recruit)recruitOrder(s,'gate')
    if(age>=dates[0]){
      dates.shift()
      supply(w)
      command(s,{type:'cancel'})
    }
    const young=worker(s,5)
    if(young?.role==='general')command(s,{type:'role',id:young.id,role:'scout'})
    if(!warning&&r.sticky>=24)warning=snapshot(w)
    if(r.beetle&&!r.beetle.retreat){
      console.log('Alarm',JSON.stringify({supplied,late,time:seconds(s),pantry:s.sugar,home:site(w,'home').sim.sugar,
        aphids:r.aphids,guard:r.guards,pair:r.beetle.pair,report:s.recruit.reports[3]}))
      assert.ok(r.beetle.pair&&warning)
      assert.equal(s.ecology.staff,worker(s,2).id)
      assert.equal(worker(s,1).auto,false)
      const alarm=snapshot(w)
      if(values.save&&supplied&&!late)writeFileSync(values.save+'-pair.json',alarm)
      return {alarm,warning}
    }
  }
  assert.fail('No paired hunters')
}

function branch(start,mode){
  const w=unpack(mode==='early'?start.warning:start.alarm),s=site(w).sim
  const stem=s.foods[3],r=s.ecology.rose
  const a=worker(s,mode.startsWith('carrier')?3:1)
  if(mode.endsWith('thin'))ecologyOrder(s,'thin')
  if(mode.startsWith('carrier'))command(s,{type:'role',id:a.id,role:'carrier'})
  if(mode.startsWith('auto'))command(s,{type:'auto'})
  if(mode==='early'||mode==='pick')command(s,{type:'food',id:3})
  if(mode==='stand')command(s,{type:'move',...point(stem)})
  const row={mode,worker:a.number},initial=a.career.delivered
  while(s.time<233&&!s.over){
    tick(w)
    row.choice??=a.outbound?.job||a.task
    if(!a.inside&&dist(a,stem)<90)row.approach??=seconds(s)
    if(a.load)row.pickup??=seconds(s)
    if(a.career.delivered>initial)row.deposit??=seconds(s)
    if(!row.retreat&&r.beetle?.retreat&&r.repelled>1){
      row.retreat=seconds(s)
      if(mode==='stand')command(s,{type:'food',id:3})
    }
  }
  Object.assign(row,{sugar:s.sugar,protein:s.protein,stored:s.stats.delivered,drops:stem.amount,aphids:r.aphids,
    eaten:r.lost,repelled:r.repelled})
  console.log('Result',JSON.stringify(row))
  return row
}

const show=id=>!values.only||values.only===id
if(show('news'))news()
if(show('stand')){
  const start=alarms(false,false)
  const [idle,pick,stand,auto,thin,early]=['idle','pick','stand','auto','auto-thin','early'].map(mode=>branch(start,mode))
  assert.ok(idle.eaten===3&&!idle.stored)
  assert.ok(pick.eaten===3&&pick.pickup<stand.retreat&&pick.deposit<stand.deposit)
  assert.ok(stand.eaten===0&&stand.retreat<stand.pickup&&stand.stored===1)
  assert.ok(auto.stored>thin.stored&&auto.eaten>thin.eaten&&thin.eaten===0)
  assert.ok(early.eaten===0&&early.stored>stand.stored&&early.deposit<184)
}
if(show('supplied')){
  const start=alarms(true,false)
  const normal=branch(start,'carrier'),thin=branch(start,'carrier-thin')
  assert.equal(normal.choice,'scout')
  assert.equal(thin.choice,'forage')
  assert.ok(normal.eaten===2&&thin.eaten===0&&thin.deposit>thin.pickup)
  assert.ok(thin.sugar>normal.sugar&&thin.stored>normal.stored)
}
if(show('late')){
  const missed=branch(alarms(true,true),'carrier-thin')
  assert.ok(missed.choice==='scout'&&missed.eaten===2&&!missed.stored)
}
assert.ok(['news','stand','supplied','late'].some(show),'Unknown comparison')
