// First run gzip -dc tests/fixtures/saves/rose-traffic-v10.json.gz > /tmp/crossing.json
// Then      node tests/silk-repeat.js /tmp/crossing.json [--save /tmp/stopped.json]
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {load} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'
import {webRisk,radius,visibleWeb} from '../src/webs.js'
import {dist} from '../src/terrain.js'
import {run,snapshot} from './scout-agreement.js'

const {values,positionals}=parseArgs({allowPositionals:true,options:{save:{type:'string'},only:{type:'string'}}})
const raw=readFileSync(positionals[0])
const marker={x:1240,y:1020}
function resume(save){
  const {s,realm:w}=load(save)
  site(w).sim=s
  return {s,w,a:s.ants.find(a=>a.id===s.player)}
}

function compare(mode){
  let {s,w,a}=resume(raw)
  assert.equal(a.number,1)
  assert.equal(s.web?.source,17)
  const start=s.time,before=s.stats.delivered,lost=s.spider.lost
  const clock=()=>+(s.time-start).toFixed(2)
  const orders=[],drops=[],paid=[],out=[]
  const row={mode,drops,paid,out,orders,openings:[],webs:[]}
  const crossed=new Map()
  const repeat=()=>{
    command(s,{type:'repeat',id:17})
    assert.equal(a.haul?.source,17)
    orders.push(clock())
  }
  const mark=()=>command(s,{type:'trail',id:17,points:[marker]})
  if(mode!=='ordinary')repeat()
  if(mode==='mark'||mode==='marked-focus')mark()
  if(mode==='focus'||mode==='marked-focus')command(s,{type:'assign',id:17})
  let stop
  for(let i=0;i<120*30;i++){
    const load=a.load,source=a.source,deliveries=a.career.delivered,task=a.task
    const assigned=!!a.haul
    run(w,1/30)
    if(task!=='forage'&&a.task==='forage')out.push([clock(),a.source+1])
    const silk=visibleWeb(s)
    if(silk){
      const born=+(silk.born-start).toFixed(2)
      if(row.webs.at(-1)?.born!==born)row.webs.push({born,seen:clock(),source:s.foods[silk.source].seen?silk.source+1:null,
        visits:silk.visits,x:Math.round(silk.x),y:Math.round(silk.y)})
    }
    // Record only loads carried through the active spider's capture
    // radius during a reset, then actually delivered by that same sister.
    for(const b of s.ants){
      if(b.rival||b.visiting||b===a)continue
      const pass=crossed.get(b.id)
      if(pass&&!b.load){
        if(b.career.delivered>pass.before)row.openings.push([pass.at,b.number,pass.patch,clock()])
        crossed.delete(b.id)
      }
      if(!pass&&b.load&&!b.inside&&s.tick%6===0&&s.web?.strike&&s.time<s.web.ready&&
         !s.web.clearing&&dist(s.web,b)<=radius){
        crossed.set(b.id,{at:clock(),patch:b.source+1,before:b.career.delivered})
      }
    }
    if(a.load&&a.task==='home'&&webRisk(s,[a,...a.path])&&!row.tip){
      const hint=webHint(s)[1]
      if(hint.includes('Worker 01 is returning with plum')){
        assert.match(webHTML(s),/Follow Worker 01/)
        row.tip=clock()
        if(mode==='bend')command(s,{type:'bend',...marker})
      }
    }
    if(load&&!a.load){
      if(a.career.delivered>deliveries)paid.push([clock(),source+1])
      else if(a.reason?.includes('Escaped the web'))drops.push([clock(),source+1])
    }
    if(assigned&&!a.haul&&s.lastHaul?.reason?.includes('Silk')){
      row.firstStop??=clock()
      stop=true
      if(mode==='repair'&&drops.length===1){mark();repeat()}
      if(mode==='resume'&&drops.length===1){
        const save=snapshot(w)
        if(values.save)writeFileSync(values.save,save)
        ;({s,w,a}=resume(save))
      }
    }
    // Deliberately override the warning on her next free frame.
    if(mode==='insist'&&stop&&!a.haul&&a.task==='idle'&&!a.load&&s.foods[17].amount){
      repeat()
      stop=false
    }
    if(i+1===80*30)row.at80={workerLosses:drops.length,workerLoads:paid.length,
      siteLosses:s.spider.lost-lost,loads:s.stats.delivered-before,sugar:s.sugar,plum:s.foods[17].amount}
  }
  Object.assign(row,{siteLosses:s.spider.lost-lost,loads:s.stats.delivered-before,sugar:s.sugar,
    protein:s.protein,plum:s.foods[17].amount,peach:s.foods[0].amount})
  console.log(JSON.stringify(row))
  return row
}

const choices=['ordinary','repeat','resume','insist','focus','bend','mark','repair','marked-focus']
if(values.only){
  assert.ok(choices.includes(values.only))
  compare(values.only)
}else{
  const [ordinary,repeat,saved,insist,focus,bend,mark,repair,marked]=choices.map(compare)
  assert.deepEqual({...saved,mode:'repeat'},repeat)
  assert.ok(repeat.tip<repeat.firstStop&&repeat.firstStop===repeat.drops[0][0])
  assert.ok(repeat.out.some(([,id])=>id!==18))
  assert.ok(insist.orders.length>1&&insist.at80.workerLosses>repeat.at80.workerLosses)
  assert.ok(ordinary.siteLosses&&focus.siteLosses)
  assert.ok(bend.paid[0]?.[1]===18)
  assert.ok(!mark.drops.length&&mark.paid[0]?.[1]===18)
  assert.ok(marked.at80.sugar>focus.at80.sugar&&marked.webs.length>1&&marked.at80.plum===0)
  assert.ok(repair.orders.length===2&&repair.paid.some(([,id])=>id===18))
}
