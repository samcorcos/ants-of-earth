// node tests/rose-spillover.js --save /tmp/crossing.json
// node tests/relay-silk.js /tmp/crossing.json
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {site} from '../src/campaign.js'
import {load} from '../src/save.js'
import {command,canBend} from '../src/sim.js'
import {satelliteOrder} from '../src/satellite.js'
import {webRisk,visibleWeb,radius} from '../src/webs.js'
import silk,{webHint,webHTML} from '../src/mechanics/webs.view.js'
import {dist} from '../src/terrain.js'
import {run,snapshot} from './scout-agreement.js'

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  save:{type:'string'},'clear-at':{type:'string',default:'0'},only:{type:'string'},duration:{type:'string',default:'85'}
}})
const raw=readFileSync(positionals[0])
const marker={x:1240,y:1020}
const duration=Number(values.duration),clearAt=Number(values['clear-at'])
assert.ok(Number.isFinite(clearAt)&&clearAt>=0)
assert.ok(Number.isFinite(duration)&&duration>=0)

function experiment(choice){
  const {s,realm:w}=load(raw),n=site(w)
  assert.equal(n.id,'garden')
  n.sim=s
  const start=w.tick,web=visibleWeb(s),f=s.foods[17]
  assert.equal(web?.source,17)
  assert.ok(f.seen&&f.taught&&f.amount)
  const time=()=>+((w.tick-start)/30).toFixed(2)
  const mark=()=>{
    command(s,{type:'trail',id:f.id,points:[marker]})
    assert.ok(!webRisk(s,f.planned.path))
  }
  // Measure the initial warning before any order can redirect a worker.
  const ready=+(web.ready-s.time).toFixed(2)
  const hire=()=>{
    satelliteOrder(s,f.id+(choice==='turn'?'-at-1':''))
    assert.equal(s.satellite?.source,f.id)
  }
  if(choice==='before'||choice==='bend'||choice==='turn')mark()
  hire()
  if(choice==='after'||choice==='restart'||choice==='stop'||choice==='clear'){
    mark()
    if(choice==='restart'){
      satelliteOrder(s,'stop')
      assert.ok(!s.satellite)
      hire()
    }
  }
  const r=s.satellite,crew=s.ants.filter(b=>b.id===r.inner||b.id===r.outer)
  const picker=crew.find(b=>b.id===r.outer),porter=crew.find(b=>b.id===r.inner)
  const actors=[picker.number,porter.number]
  const orders=webHTML(s)
  const row={choice,actors,ready,tick:w.tick,cache:r.cache,offset:+dist(r.cache,web).toFixed(2),
    risk:{cache:dist(r.cache,web)<=radius,picker:webRisk(s,r.outerPath),porter:webRisk(s,r.innerPath)},
    hint:webHint(s)?.[1],stop:orders.includes('satellite:stop'),markPlum:orders.includes('plan:17"'),
    snags:[],passed:[],paid:[],contacts:[],marked:[]}
  assert.equal(row.stop,row.risk.cache||row.risk.picker||row.risk.porter)
  const before=s.stats.delivered,lost=s.spider.lost,bonus=s.lineage.economy.bonus
  const a=s.ants.find(b=>b.id===s.player)
  function clearSilk(){
    if(choice!=='clear'||row.ordered!=null||w.tick-start<clearAt*30)return
    // A loaded worker must deliver first. The player also needs a current
    // witness and an open strand, or a click would inspect another ant.
    if(a.inside||a.load||visibleWeb(s)!==web)return
    const strand=[-32,32].map(dx=>({x:web.x+dx,y:web.y+4})).find(p=>
      s.ants.every(b=>b.inside||b.rival&&!b.visible||dist(b,p)>22))
    if(!strand)return
    const move=silk.hit(s,strand)
    assert.equal(a.number,1)
    assert.equal(move.type,'move')
    row.ordered=time()
    row.orderTick=w.tick-start
    command(s,{type:'switch',id:a.id})
    command(s,move)
    assert.ok(!a.auto)
  }
  if(choice==='after'&&values.save)writeFileSync(values.save,snapshot(w))
  let held=0,fromCache=false,byPorter=0
  const record=new Set()
  for(let i=1;i<=duration*30;i++){
    clearSilk()
    const crewBefore=s.ants.filter(b=>!b.rival&&!b.visiting).map(b=>[b,b.load,b.source,b.career.delivered,b.career.relayed])
    const transfer=r.passed
    run(w,1/30)
    if(row.ordered!=null&&row.released==null&&!a.inside&&dist(a,web)<radius)row.arrived??=time()
    if(row.ordered!=null&&row.released==null&&s.events.some(e=>e.time>s.time-1&&e.text.startsWith('Workers broke the sticky strands'))){
      row.released=time()
      command(s,{type:'auto'})
      assert.ok(s.satellite===r&&s.ants.find(b=>b.id===s.player).auto)
    }
    if(transfer<r.passed){
      row.passed.push(time())
      if(porter.tripRecord?.marked)row.marked.push(time())
      fromCache=true
    }
    for(const [b,load,source,delivered,relayed] of crewBefore){
      // Crossing into the radius and being caught are different events.
      // A loaded ant can enter before the spider is ready to strike.
      if(b===picker&&load&&!b.inside&&s.web===web&&dist(b,web)<=radius)
        row.entered??=time()
      if(!load&&!(b===porter&&transfer<r.passed)||b.load)continue
      const payload=[time(),b.number,(load?source:r.source)+1]
      if(b.career.delivered>delivered){
        row.paid.push(payload)
        if(b===porter&&fromCache)byPorter++
      }else if(b.reason?.includes('Escaped the web'))row.snags.push(payload)
      else if(b.career.relayed>=(relayed||0)+1)row.firstCache??=time()
      if(b===porter)fromCache=false
    }
    held=Math.max(held,r.loads.length)
    if(s.satellite===r&&visibleWeb(s))for(const b of [picker,porter]){
      if(!b.load||b.inside||!webRisk(s,[b,...b.path])||record.has(b.id))continue
      row.contacts.push({time:time(),worker:b.number,bend:canBend(s,b),cache:r.loads.length,hint:webHint(s)?.[1],status:webHint(s)?.[0]})
      record.add(b.id)
      if(choice==='bend'&&b===porter){
        assert.match(webHint(s)[1],/A bend ends the relay/)
        command(s,{type:'follow',id:b.id})
        command(s,{type:'bend',x:1050,y:1000})
        assert.ok(!b.auto&&b.load)
        row.bent=time()
      }
      if(choice==='stop'&&b===picker){
        const path=b.path
        assert.match(webHint(s)[1],/Stopping the relay leaves her on this trip/)
        satelliteOrder(s,'stop')
        assert.ok(!s.satellite&&b.load)
        assert.equal(b.path,path)
        row.stopped=time()
      }
    }
  }
  Object.assign(row,{loads:s.stats.delivered-before,relay:r.passed,stolen:r.stolen,cached:r.loads.length,
    held,byPorter,bonus:s.lineage.economy.bonus-bonus,
    sugar:s.sugar,protein:s.protein,plum:f.amount,red:s.rival.stats.delivered,spider:s.spider.lost-lost})
  if(choice==='clear'){
    if(duration>=35&&clearAt<=14)assert.ok(row.ordered!=null&&row.arrived!=null&&row.released!=null)
    assert.deepEqual(row.marked,[])
  }
  if(row.bent!=null)row.interruption=s.lastRelay
  assert.equal(row.paid.length,row.loads)
  assert.equal(row.snags.length,row.spider)
  console.log(JSON.stringify(row))
  return row
}
const cases=['after','before','restart','straight','turn']
if(values.only){
  assert.ok(cases.includes(values.only)||values.only==='stop'||values.only==='clear'||values.only==='bend')
  experiment(values.only)
}else{
  const [after,before,restart,straight,turn]=cases.map(experiment)
  assert.deepEqual(turn.cache,marker)
  assert.deepEqual(turn.actors,straight.actors)
  assert.ok(!turn.risk.cache&&!turn.risk.picker&&!turn.risk.porter)
  if(duration===85){
    const pickup=after.contacts.find(c=>c.worker===after.actors[0])
    const loss=after.snags.find(([,worker])=>worker===after.actors[0])
    assert.ok(pickup.time<after.entered&&loss[0]>=Math.max(after.ready,after.entered))
    assert.ok(!turn.snags.length&&turn.byPorter>straight.byPorter)
  }
  assert.deepEqual(before.actors,after.actors)
  assert.deepEqual(before.cache,restart.cache)
  assert.deepEqual(before.marked,before.passed)
  assert.deepEqual(after.cache,straight.cache)
  assert.deepEqual({...restart,choice:'before'},before)
  assert.ok(after.risk.cache&&after.risk.picker&&after.risk.porter)
  assert.ok(!before.risk.cache&&!before.risk.picker&&!before.risk.porter)
}
