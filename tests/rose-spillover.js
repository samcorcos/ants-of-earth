// node tests/rose-spillover.js [--rain | --ordinary | --late] [--save /tmp/silk.json]
// Run the campaign at 30 Hz. Only the first marker differs between branches.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {order,site} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command} from '../src/sim.js'
import {point,dist} from '../src/terrain.js'
import {visibleWeb} from '../src/webs.js'
import {relayOffer} from '../src/satellite.js'
import {flight} from './rose-trace.js'
import {run,snapshot} from './scout-agreement.js'

const {values:{rain,ordinary,save,late}}=parseArgs({options:{
  rain:{type:'boolean'},ordinary:{type:'boolean'},late:{type:'boolean'},save:{type:'string'}
}})
assert.ok(!save||(!ordinary&&!rain&&!late),'The saved web belongs to the reserve-32 ladybird run')
const team=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const first=s=>team(s).find(a=>a.number===1)
const id=f=>f.id+1

function choice(){
  const w=flight(),s=site(w).sim,e=s.ecology
  assert.ok(s.foods[3].seen&&first(s).id===s.player)
  if(e.policy)ecologyOrder(s,'policy')
  for(const a of team(s))if(a.role!=='general')command(s,{type:'role',id:a.id,role:'general'})
  if(!ordinary)order(w,'reserve','garden')
  command(s,{type:'move',...point(s.home)})
  for(let i=0;i<300*30&&!s.over;i++){
    run(w,1/30)
    if(rain?e.phase!=='Rain':!e.rose.beetle||e.rose.beetle.retreat)continue
    if(first(s).task!=='idle'||dist(first(s),s.home)>=20)continue
    if(late)run(w,29/30)
    console.log('Choice',JSON.stringify({seed:s.seed,tick:w.tick,age:e.age,phase:e.phase,
      reserve:s.reserve,workers:team(s).length,seen:s.foods.filter(f=>f.seen).map(id)}))
    return w
  }
  assert.fail('No observed intervention window')
}

function branch(start,marker){
  const w=structuredClone(start),s=site(w).sim,a=first(s),e=s.ecology,r=e.rose
  const result={distance:0,guarded:0,loads:{},red:{},webs:[],snags:[]}
  const rows=[],tick=w.tick,base=s.stats.delivered,redBase=s.rival.stats.delivered
  const time=()=>Math.round((w.tick-tick)/3)/10
  const fifth=team(s).find(b=>b.number===5)
  const previous=new Map()
  command(s,{type:'move',...marker})
  for(let i=0;i<344*30;i++){
    if(i===20*30)command(s,{type:'move',...point(s.home)})
    if(i===44*30){
      assert.ok(a.id===s.player&&!a.auto&&!a.inside&&!a.load&&a.health===1)
      assert.ok(a.task==='idle'&&dist(a,s.home)<1&&!s.over)
      command(s,{type:'auto'})
      assert.ok(a.auto)
    }
    const old=point(a),web=s.web
    run(w,1/30)
    if(i<44*30){
      result.distance+=dist(old,a)
      if(a.task==='idle'&&dist(a,marker)<1)result.arrival??=time()
      if(i>=20*30&&a.task==='idle'&&dist(a,s.home)<1)result.return??=time()
    }
    if(web!==s.web&&s.web)result.webs.push([time(),s.web.source+1,s.web.visits])
    for(const b of s.ants){
      const last=previous.get(b),deliveries=b.career?.delivered||0
      if(last?.load&&!b.load){
        if(deliveries>last.deliveries){
          if(i>=44*30){
            const count=b.rival?result.red:result.loads
            count[last.source]=(count[last.source]||0)+1
          }
        }else if(b.reason?.includes('Escaped the web')){
          result.snags.push([time(),b.number,last.source,s.web.source+1])
        }
      }
      if(!b.rival&&b.number===4&&!last?.load&&b.load&&i>=44*30)
        result.pickup??=[time(),b.source+1,!!b.roseDrop]
      previous.set(b,{load:b.load,source:b.source+1,deliveries})
    }
    if(i>=44*30&&fifth?.source===5){
      if(fifth.task==='waiting')result.waited??=time()
      if(fifth.load)result.lifted??=time()
    }
    if((i+1)%30)continue
    const t=(i+1)/30
    if(t<=44&&e.guarded)result.guarded++
    // The fifth sister now needs a partner for the beetle. That changes
    // later fruit traffic. Wait for a real warning and a crew, using
    // the current route. The v10 crossing at +133 is now too early.
    if(marker.y===1354&&t>44&&!result.crossing){
      const web=visibleWeb(s),f=s.foods[17]
      if(web?.source===f.id&&web.ready>s.time&&s.foods[0].seen){
        const offer=relayOffer(s,f)
        if(offer?.sites[0].warning==='Web at cache'){
          result.crossing={t,lead:+(web.ready-s.time).toFixed(2),crew:[offer.picker.number,offer.porter.number]}
          if(save)writeFileSync(save,snapshot(w))
        }
      }
    }
    rows.push({aphids:r.aphids,dew:s.foods[3].amount,repelled:r.repelled,
      crops:s.foods.map(f=>f.amount),sugar:s.sugar,protein:s.protein,workers:team(s).length,
      loads:s.stats.delivered-base,red:s.rival.stats.delivered-redBase,losses:s.spider.lost,
      survey:t<=44?{...s.surveyed}:undefined,
      others:t<=44?s.ants.filter(b=>b!==a).map(b=>[b.id,b.task,b.source,b.load,b.health,b.x,b.y]):undefined})
  }
  result.distance=+result.distance.toFixed(2)
  console.log('Walk',marker,JSON.stringify(result))
  return {result,rows}
}

const start=choice()
const inside=branch(start,{x:435,y:1349}),outside=branch(start,{x:436,y:1354})
const a=inside.result,b=outside.result
assert.ok(a.arrival&&a.return&&Math.abs(a.distance-b.distance)<.2)
assert.equal(a.arrival,b.arrival)
assert.equal(a.return,b.return)
const x=inside.rows,y=outside.rows
const split=get=>x.findIndex((row,i)=>JSON.stringify(get(row))!==JSON.stringify(get(y[i])))+1||null
const firstSplit=Object.fromEntries(Object.keys(x[0]).map(key=>[key,split(row=>row[key])]))
const byPatch=Object.fromEntries(x[0].crops.map((_,i)=>[i+1,split(row=>row.crops[i])]).filter(([,t])=>t))
console.log('First split in seconds',firstSplit,'by patch',byPatch)
for(const t of [44,194,344])for(const [key,rows] of [['inside',x],['outside',y]]){
  const {others,survey,crops,...result}=rows[t-1]
  console.log(key,t,JSON.stringify(result),'Honeydew, beetle, plum, peach',[3,5,17,0].map(i=>crops[i]))
}
if(rain){
  assert.deepEqual(x,y)
}else if(!ordinary&&!late){
  assert.ok(firstSplit.repelled&&firstSplit.repelled<firstSplit.dew&&firstSplit.dew<firstSplit.others)
  assert.ok(firstSplit.others&&firstSplit.others<firstSplit.survey&&firstSplit.others<byPatch[6])
  assert.ok(a.guarded>b.guarded)
  assert.deepEqual([x[43].aphids,y[43].aphids],[6,1])
  assert.equal(x[43].loads,y[43].loads)
  assert.deepEqual(a.pickup.slice(1),[4,true])
  assert.deepEqual(b.pickup.slice(1),[6,false])
  assert.deepEqual(a.snags.map(v=>v[2]),[18,18,18,18])
  assert.ok(b.waited&&b.waited<b.lifted)
  assert.deepEqual(b.crossing,{t:150,lead:15.8,crew:[2,6]})
  assert.deepEqual(b.snags.map(v=>v[2]),[18,1])
  assert.ok([...a.snags,...b.snags].every(v=>v[3]===18))
  assert.equal(x[343].aphids,y[343].aphids)
  assert.equal(byPatch[6],58)
  assert.equal(byPatch[18],84)
  assert.deepEqual([x[343].crops[17],y[343].crops[17]],[0,1])
  // Equal numbers home for Red can come from different patches.
  assert.equal(x[343].red,y[343].red)
  assert.deepEqual(a.red,{5:1,7:5,15:1,18:1})
  assert.deepEqual(b.red,{7:5,14:1,15:1,18:1})
}
