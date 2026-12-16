// A repeated harvest empties the rose before a hunter arrives. Revisit for
// its next fresh drop. Only the treatment of the crossing differs.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {load} from '../src/save.js'
import {site,order} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command} from '../src/sim.js'
import {visibleWeb,webRisk} from '../src/webs.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'
import {point,dist} from '../src/terrain.js'
import {flight} from './rose-trace.js'
import {run,snapshot} from './scout-agreement.js'

const {values}=parseArgs({options:{
  from:{type:'string'},save:{type:'string'},only:{type:'string'},alarm:{type:'string'},carrier:{type:'string'}
}})
const worker=s=>s.ants.find(a=>a.id===s.player)
const clock=s=>+s.time.toFixed(2)
const bend={x:920,y:1410}
function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}

// Repeat the reserve-32 branch of rose-spillover.js up to the alarm.
function alarm(){
  const w=values.from?restore(readFileSync(values.from)):flight()
  const s=site(w).sim,a=worker(s),f=s.foods[3],e=s.ecology
  assert.ok(f.seen&&a.number===1)
  if(e.policy)ecologyOrder(s,'policy')
  for(const ant of s.ants)if(!ant.rival&&!ant.visiting&&ant.role!=='general')
    command(s,{type:'role',id:ant.id,role:'general'})
  order(w,'reserve','garden')
  command(s,{type:'move',...point(s.home)})
  for(let i=0;i<120*30&&!s.over;i++){
    run(w,1/30)
    if(!e.rose.beetle||e.rose.beetle.retreat||a.task!=='idle'||dist(a,s.home)>=20)continue
    console.log('Alarm',JSON.stringify({age:clock(s),tick:w.tick,drops:f.amount,web:s.web}))
    assert.ok(!f.amount&&!e.rose.beetle.pair)
    const raw=snapshot(w)
    if(values.save)writeFileSync(values.save,raw)
    return raw
  }
  assert.fail('No ladybird alarm')
}

const start=values.alarm?readFileSync(values.alarm):alarm()
function compare(action){
  const w=restore(start),s=site(w).sim
  const a=worker(s),f=s.foods[3],r=s.ecology.rose
  const info={action,initial:s.sugar,sugarTrips:[]}
  const team=s.ants.filter(b=>!b.rival&&!b.visiting)
  const prior=new Map()
  const delivered=a.career.delivered,lost=s.spider.lost
  let clearing=action==='clear',got=false
  if(!clearing)command(s,{type:'move',...point(f)})
  while(!s.over&&s.time<236){
    if(!info.web&&visibleWeb(s)){
      info.web={born:+s.web.born.toFixed(2),visits:s.web.visits,source:s.web.source+1,drops:f.amount}
      if(clearing)command(s,{type:'move',...point(s.web)})
    }
    const from=!!a.load
    for(const ant of team)if(ant.load==='sugar'&&!prior.has(ant.id))
      prior.set(ant.id,{worker:ant.number,source:ant.source+1,count:ant.career.delivered})
    run(w,1/30)
    if(s.foods[0].seen)info.peachSeen??=clock(s)
    for(const ant of team)if(!ant.load&&prior.has(ant.id)){
      const {worker,source,count}=prior.get(ant.id)
      if(ant.career.delivered>count)info.sugarTrips.push([clock(s),worker,source])
      prior.delete(ant.id)
    }
    if(clearing&&info.web&&!s.web){
      info.cleared=clock(s)
      clearing=false
      command(s,{type:'move',...point(f)})
    }
    if(!a.inside&&dist(a,f)<90)info.first??=clock(s)
    if(r.repelled>=2)info.defense??=clock(s)
    if(!got&&!clearing&&a.task==='idle'&&!a.inside&&info.defense&&r.fresh>0&&dist(a,f)<30){
      if(action==='wait'&&s.time<208)continue
      if(action==='trail')command(s,{type:'trail',id:3,points:[bend]})
      command(s,{type:action==='repeat'?'repeat':'food',id:3})
      if(action==='repeat')assert.equal(a.haul?.source,3)
      got=true
    }
    if(!from&&a.load&&!info.picked){
      info.picked=clock(s)
      info.fresh=!!a.roseDrop
    }
    if(from&&!a.load&&!info.unloaded){
      info.unloaded=clock(s)
      info.healthThen=+a.health.toFixed(2)
    }
    if(!info.observed&&a.load&&visibleWeb(s)){
      info.observed=clock(s)
      info.hint=webHint(s)[1]
      info.route=webRisk(s,[a,...a.path])
      if(action==='direct'&&values.carrier)writeFileSync(values.carrier,snapshot(w))
      if(action==='focus'||action==='repeat'){
        command(s,{type:'assign',id:5})
        info.focus=s.focus
        assert.match(webHint(s)[1],/Worker 01 is returning with honeydew/)
      }
      if(action==='repeat'){
        command(s,{type:'follow',id:s.ants.find(b=>!b.rival&&b.number===2).id})
        info.away=webHint(s)[1]
        command(s,{type:'follow',id:a.id})
        for(let i=0;i<16;i++)command(s,{type:'bend',...bend})
        info.bent=clock(s)
        info.routeThen=webRisk(s,[a,...a.path])
      }
      if(['bend','unsafe','focus'].includes(action)&&info.hint.includes('right-click')){
        assert.match(webHTML(s),/Follow Worker 01/)
        command(s,{type:'bend',...(action==='unsafe'?{x:920,y:1260}:bend)})
        info.bent=clock(s)
        info.routeThen=webRisk(s,[a,...a.path])
      }
    }
  }
  if(action==='repeat')Object.assign(info,{reason:s.lastHaul?.reason,trips:s.lastHaul?.loads})
  if(info.focus!=null)assert.equal(info.focus,s.focus)
  Object.assign(info,{snags:s.spider.lost-lost,paid:a.career.delivered-delivered,
    sugar:s.sugar,eaten:r.lost,health:a.health})
  console.log('Return',JSON.stringify(info))
  return info
}
const cases=['direct','bend','clear','trail','wait','unsafe','repeat','focus']
if(values.only){
  assert.ok(cases.includes(values.only),'Unknown comparison')
  compare(values.only)
}else{
  const [direct,bent,clear,trail,wait,unsafe,repeat,focused]=cases.map(compare)
  for(const row of [direct,bent,clear,trail,wait,unsafe,repeat,focused]){
    assert.ok(row.web.drops===0&&row.web.source===4&&row.web.visits>=4)
    assert.ok(row.fresh&&!row.eaten)
  }
  assert.equal(direct.snags,1)
  assert.equal(direct.paid,0)
  assert.equal(direct.healthThen,.85)
  assert.ok(direct.observed<direct.unloaded&&direct.route)
  assert.match(direct.hint,/Worker 01 is returning with honeydew/)
  for(const row of [bent,clear,trail]){
    assert.ok(row.snags===0&&row.paid===1&&row.sugar>direct.sugar)
  }
  assert.ok(wait.picked>bent.picked&&wait.paid===1&&!wait.snags)
  assert.ok(unsafe.bent&&unsafe.routeThen&&unsafe.snags===1&&!unsafe.paid)
  assert.match(repeat.away,/Worker 01 is returning with honeydew/)
  assert.ok(repeat.focus===5&&!repeat.routeThen&&repeat.paid===1&&repeat.trips===1&&!repeat.snags)
  assert.equal(focused.unloaded,bent.unloaded)
  assert.ok(focused.peachSeen>focused.observed&&focused.focus===5)
  assert.equal(focused.sugar,bent.sugar+2)
  assert.deepEqual(focused.sugarTrips.filter(row=>row[0]>focused.observed).map(row=>row.slice(1)),[[1,4],[4,1]])
  assert.deepEqual(repeat.sugarTrips,focused.sugarTrips)
  assert.equal(bent.picked,direct.picked)
  assert.ok(bent.bent<direct.unloaded&&!bent.routeThen)
  assert.ok(clear.cleared<clear.first&&clear.defense>bent.defense)
}
