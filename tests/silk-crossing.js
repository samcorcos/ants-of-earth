// node tests/silk-crossing.js /tmp/silk.json leave pull plum peach both early once teach
// node tests/silk-crossing.js /tmp/silk.json --seconds 300 guard shift distant
// node tests/silk-crossing.js /tmp/silk.json gate guard-gate old discovery
// Restore the same visible web before each choice. No actor or map edits.
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {load} from '../src/save.js'
import {command} from '../src/sim.js'
import {recruitOrder} from '../src/recruit.js'
import {dist,point} from '../src/terrain.js'
import {planRoute} from '../src/trail.js'
import {rememberBend,taughtReturn} from '../src/old-trail.js'
import {webRisk,visibleWeb} from '../src/webs.js'
import silk,{webHTML,webHint} from '../src/mechanics/webs.view.js'
import {run,snapshot} from './scout-agreement.js'

const {values:{capture,approach,seconds},positionals:[file,...choices]}=parseArgs({
  allowPositionals:true,options:{capture:{type:'string'},approach:{type:'string'},seconds:{type:'string',default:'211'}}})
const duration=Number(seconds)
assert.ok(Number.isSafeInteger(duration)&&duration>0)
const raw=readFileSync(file,'utf8')
const marker={x:1240,y:1020}
const team=s=>s.ants.filter(a=>!a.rival&&!a.visiting)

function branch(choice){
  const {s,realm:w}=load(raw)
  const n=site(w)
  n.sim=s
  const web=visibleWeb(s),tick=w.tick
  assert.equal(n.id,'garden')
  assert.equal(web?.source,17)
  const elapsed=()=>Math.round((w.tick-tick)/3)/10
  const initial={...s.stats},red=s.rival.stats.delivered
  const row={choice,snags:[],held:0,loads:{},late:{}}
  const options=webHTML(s)
  assert.match(options,/Reroute Peach #1/)
  assert.match(options,/Reroute Plum #18/)
  function mark(id,points){
    const f=s.foods[id],before=planRoute(s,f),after=planRoute(s,f,points)
    if(visibleWeb(s)===web)assert.ok(webRisk(s,before.path))
    assert.ok(after.path.length&&!webRisk(s,after.path))
    command(s,{type:'trail',id,points})
    assert.deepEqual(f.planned.path,after.path)
    row[f.name]=[elapsed(),before.seconds,after.seconds]
  }
  let worker,guard,first,previousWork
  if(['guard','shift','distant','guard-gate'].includes(choice)){
    const candidates=team(s).filter(a=>a.auto&&!a.load&&!a.inside&&a.role==='general'&&!a.haul&&!a.errand&&a.task!=='flee')
    guard=choice==='distant'?candidates.find(a=>a.number===4):candidates.sort((a,b)=>dist(a,web)-dist(b,web))[0]
    assert.ok(guard)
    first=guard.career.delivered
    row.post={worker:guard.number,away:Math.round(dist(guard,web)*10)/10,starts:[],cleared:[]}
    command(s,{type:'role',role:'guard',id:guard.id})
  }
  const policy=choice==='guard-gate'?'gate':choice
  if(['old','gate','discovery'].includes(policy)){
    recruitOrder(s,policy)
    assert.equal(s.recruit?.mode,policy)
  }
  if(choice==='pull'){
    worker=team(s).filter(a=>!a.load&&!a.inside&&a.task!=='flee')
      .sort((a,b)=>dist(a,web)-dist(b,web))[0]
    assert.ok(worker)
    // The selected worker is almost over the spider. A click on her
    // would inspect her. Use the exposed strands to the west instead.
    const strand={x:web.x-32,y:web.y+4}
    assert.ok(s.ants.every(a=>a.inside||a.rival&&!a.visible||dist(a,strand)>22))
    const move=silk.hit(s,strand)
    assert.deepEqual(move,{type:'move',...point(web)})
    command(s,{type:'switch',id:worker.id})
    command(s,move)
    row.worker=worker.number
  }
  if(choice==='plum'||choice==='both')mark(17,[marker])
  if(choice==='peach'||choice==='both')mark(0,[marker])
  const byHand=choice==='once'||choice==='teach'
  const previous=new Map()
  for(let i=0;i<duration*30&&!s.over;i++){
    if(worker&&!worker.auto)row.held++
    const previousEvent=s.events.at(-1)
    run(w,1/30)
    const watch=visibleWeb(s)
    if(s.sawRedPair&&row.pair==null)row.pair=elapsed()
    if(guard){
      if(watch&&guard.reason==='Clearing silk'&&guard.reason!==previousWork)row.post.starts.push(elapsed())
      previousWork=guard.reason
      // Release only after the field reports that the silk has broken.
      if(s.events.at(-1)!==previousEvent&&s.events.slice(s.events.lastIndexOf(previousEvent)+1)
         .some(e=>e.text.startsWith('Workers broke the sticky strands'))){
        row.post.cleared.push(elapsed())
        if(choice==='shift'&&guard.role==='guard'){
          command(s,{type:'role',role:'general',id:guard.id})
          row.released=elapsed()
        }
      }
      if(i===211*30-1)row.post.at211=[s.stats.delivered-initial.delivered,s.spider.lost,s.sugar]
    }
    if(watch===web&&(byHand||choice==='early'&&!row.approach)&&!worker&&web.losses&&web.ready<=s.time){
      const text=webHint(s)[1]
      if(!row.approach&&/is heading for peach/.test(text)){
        row.approach=elapsed()
        if(approach)writeFileSync(approach,snapshot(w))
        if(choice==='early'){
          mark(0,[marker])
          assert.doesNotMatch(webHint(s)[1],/is heading for peach/)
          assert.doesNotMatch(webHTML(s),/Reroute Peach #1/)
        }
      }
      const id=byHand&&text.match(/^Worker (\d+) is returning with peach/)
      if(id){
        if(capture)writeFileSync(capture,snapshot(w))
        worker=team(s).find(a=>a.number===Number(id[1]))
        assert.ok(worker?.load&&worker.source===0)
        assert.equal(webHint(s)[2],'orders')
        assert.ok(webHTML(s).includes('data-act="watch:'+worker.id+'"'))
        row.worker=worker.number
        row.bent=elapsed()
        command(s,{type:'follow',id:worker.id})
        command(s,{type:'bend',...marker})
        rememberBend(s,worker)
        assert.ok(!worker.auto&&!webRisk(s,[worker,...worker.path]))
      }
    }
    if(worker&&!worker.auto){
      if(byHand){
        const draft=taughtReturn(n,true)
        if(draft){
          assert.equal(draft.id,0)
          row.offered=draft.title
          if(choice==='teach')mark(draft.id,draft.points)
          command(s,{type:'auto'})
          row.released=elapsed()
        }
      }else if(s.web!==web){
        command(s,{type:'auto'})
        row.released=elapsed()
      }
    }
    for(const a of team(s)){
      const old=previous.get(a),delivered=a.career?.delivered||0
      if(old?.load&&!a.load){
        if(delivered>old.delivered){
          row.loads[old.source]=(row.loads[old.source]||0)+1
          if(i>=78*30)row.late[old.source]=(row.late[old.source]||0)+1
        }else if(a.reason?.includes('Escaped the web'))row.snags.push([elapsed(),a.number,old.source])
      }
      previous.set(a,{load:a.load,source:a.source+1,delivered})
    }
    if(i===78*30-1)row.early=[s.sugar,s.stats.delivered-initial.delivered,s.spider.lost]
  }
  if(guard)row.post.personalLoads=guard.career.delivered-first
  Object.assign(row,{held:Math.round(row.held/3)/10,sugar:s.sugar,protein:s.protein,
    fed:s.stats.fed-initial.fed,lost:s.stats.lost-initial.lost,workers:team(s).length,
    delivered:s.stats.delivered-initial.delivered,red:s.rival.stats.delivered-red,
    peach:s.foods[0].amount,plum:s.foods[17].amount})
  console.log(JSON.stringify(row))
  if(choice==='pull'||byHand)assert.ok(row.released)
  if(choice==='early'||byHand)assert.ok(row.approach)
  if(byHand)assert.ok(row.bent-row.approach>5)
  return row
}
if(!choices.length)choices.push('leave','pull','plum','peach','both','early','once','teach')
for(const choice of choices){
  assert.ok(['leave','pull','plum','peach','both','early','once','teach','guard','shift','distant','gate','guard-gate','old','discovery'].includes(choice))
  branch(choice)
}
