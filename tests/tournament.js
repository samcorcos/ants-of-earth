// nice -n 8 taskset -c 2 node tests/tournament.js --count 1024 > /tmp/oak.ndjson
// Replay one published case with --seed 42 --mode oak --save /tmp/run
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createGame,step,command} from '../src/sim.js'
import {advance,campaign,site,workers,order} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'

const {values:v}=parseArgs({options:{
  mode:{type:'string',default:'oak'},from:{type:'string',default:'0'},
  count:{type:'string',default:'1'},seed:{type:'string'},save:{type:'string'},
  matrix:{type:'string',default:'all'},plan:{type:'boolean'},reserve:{type:'boolean'}
}})
const start=Number(v.from),count=Number(v.count)
assert.ok(Number.isInteger(start)&&start>=0&&Number.isInteger(count)&&count>0)
assert.ok(['oak','lean','crossing'].includes(v.mode))
assert.ok(['all','pair','rest','opening'].includes(v.matrix))
if(v.seed!=null)assert.ok(count===1&&(Number(v.seed)>>>0)===Number(v.seed))
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,16)
// A stride coprime to 100,000 samples the whole Restart seed range without
// reusing the same layout. The first case matches the default start.
const seedAt=i=>(42+7919*i)%100000
const sec=t=>t==null?null:Math.round(t)
const clock=x=>x?sec(x.time):null
function second(w,s,watch){
  for(let i=0;i<30&&!s.over;i++){
    step(s,1/30)
    recordHistory(s)
    if(watch){
      if(!s.sugar)watch.empty++
      if(s.history.wasHot&&s.time>=1200){
        watch.minSugar=Math.min(watch.minSugar,s.sugar)
        if(s.sugar<3)watch.broke??=Math.round(s.time)
      }
    }
    advance(w,1/30)
  }
}
function dump(w,name){
  if(!v.save)return
  const s=site(w).sim
  const realm={...w,nodes:w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)}
  writeFileSync(v.save+'-'+v.mode+'-'+w.seed+'-'+name+'.json',JSON.stringify({s,realm,muted:true,scents:true,pendingFood:null}))
}
function opening(seed){
  const s=createGame(seed,v.mode),w=campaign(s)
  const coords=s.foods.map(f=>[f.x,f.y])
  const stock=s.foods.filter(f=>f.kind==='sugar').reduce((n,f)=>n+f.amount,0)
  const walk=id=>({type:'move',x:coords[id][0],y:coords[id][1]})
  const orders=new Map([[0,walk(0)],[8,{type:'food',id:0}],[30,walk(1)],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],[300,{type:'dig'}],[360,{type:'auto'}]])
  let digAttempt
  for(let t=0;t<540&&!s.over;t++){
    if(t===300){
      dump(w,'5m')
      const a=s.ants.find(a=>a.id===s.player)
      digAttempt={task:a.task,inside:a.inside,load:a.load,sugar:s.sugar}
    }
    if(orders.has(t))command(s,orders.get(t))
    if(t===300){
      const a=s.ants.find(a=>a.id===s.player)
      digAttempt.after=a.afterDrop?.type||(['tunnel','home'].includes(a.task)?a.job:a.task)
    }
    second(w,s)
  }
  const firsts=s.history.firsts
  const info={seed,mode:v.mode,layout:hash(coords),stock,store:clock(firsts.store),dig:clock(firsts.dig),
    opening:hash(w),digAttempt,workers:workers(s),rooms:s.rooms,sugar:s.sugar,food:s.foods.filter(f=>f.seen).length,
    red:s.rival.stats.delivered,contact:clock(firsts.neighbor),lost:s.stats.lost}
  dump(w,'opening')
  return {info,w}
}
function compete(state,policy){
  const w=structuredClone(state),s=site(w).sim
  if(v.plan&&s.rooms<2)order(w,'plan',w.active)
  if(v.reserve)order(w,'reserve',w.active)
  let scout,assigned
  const watch={minSugar:Infinity,empty:0}
  for(let t=540;t<1800&&!s.over;t++){
    // Respect the Orders visibility threshold and preserve existing loads.
    if(!assigned&&workers(s)>=4){
      searchOrder(s,policy)
      assigned=t
      if(t<940){
        scout=s.ants.find(a=>!a.rival&&a.id!==s.player).id
        command(s,{type:'role',role:'scout',id:scout})
      }
    }
    if(t===940&&scout!=null)command(s,{type:'role',role:'general',id:scout})
    if(t===960)dump(w,policy+'-16m')
    if(t===1200)dump(w,policy+'-20m')
    second(w,s,watch)
  }
  const {minSugar,empty,broke}=watch
  const h=s.history,m=h.firsts
  dump(w,policy+'-end')
  return {policy,assigned,won:h.won,over:s.over,workers:workers(s),sugar:s.sugar,
    minSugar:Number.isFinite(minSugar)?minSugar:null,broke,empty:Math.round(empty/30),...s.stats,eight:clock(m.eight),loss:clock(m.loss),
    contact:clock(m.neighbor),red:s.rival.stats.delivered,redLost:s.rival.stats.lost,redWorkers:s.ants.filter(a=>a.rival).length,
    food:s.foods.filter(f=>f.seen).length,rivals:s.ants.reduce((n,a)=>n+(!a.rival?a.career?.escapes||0:0),0)}
}

const before=process.cpuUsage(),time=performance.now()
for(let i=start;i<start+count;i++){
  const seed=v.seed==null?seedAt(i):Number(v.seed)
  const {info,w}=opening(seed)
  const modes=['classic','fan','return']
  const fixed=modes[i%3]
  const policies=v.matrix==='opening'?[]:v.matrix==='all'?[...modes,'adapt']:v.matrix==='pair'?[fixed,'adapt']:modes.filter(m=>m!==fixed)
  const results=policies.map(policy=>compete(w,policy))
  const {user,system}=process.cpuUsage(before)
  console.log(JSON.stringify({i,...info,plan:v.plan,reserve:v.reserve,results,cpu:Math.round((user+system)/1000),wall:Math.round(performance.now()-time)}))
}
