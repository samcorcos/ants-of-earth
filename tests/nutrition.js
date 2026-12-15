// node tests/nutrition.js [--save file.json]
import {writeFileSync} from 'node:fs'
import {step,command,createGame} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {frameCost} from '../src/descent.js'
import assert from 'node:assert/strict'
const start=seed=>{
 const s=createGame(seed,'oak')
 const w=campaign(s,'fungus')
 const send=(type,opt={})=>command(s,{type,...opt})
 function tick(){
   step(s);recordHistory(s);advance(w,1/30)
 }
 const until=(fn,limit=80)=>{
   let i=0
   while(!fn()&&i++<limit*30)tick()
   assert.ok(fn(),String(fn)+' at '+s.time)
 }
 const fetch=(id)=>{
   const f=s.foods[id],loads=s.stats.delivered
   if(!f.seen){
     send('move',{x:f.x,y:f.y})
     until(()=>f.seen)
   }
   send('food',{id})
   until(()=>s.stats.delivered>loads)
 }
 fetch(0);fetch(1);fetch(1)
 send('dig');until(()=>s.rooms===1)
 until(()=>s.larvae>1)
 return w
}

if(process.argv[2]==='--save'){
  const w=start(42)
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  writeFileSync(process.argv[3],JSON.stringify({s:w.nodes[0].sim,realm:{...w,nodes},muted:true,scents:true}))
  process.exit(0)
}

// Compare the same opening. At 458 seconds, ask the first hand-fed sister
// for a beetle as soon as she has empty mandibles. Call help only in ‘pair’.
function compare(base,plan){
  const w=structuredClone(base),s=w.nodes[0].sim
  const send=(type,opt={})=>command(s,{type,...opt})
  const team=()=>s.ants.filter(a=>!a.rival)
  const third=()=>team().find(a=>a.number===3)
  if(plan==='large')send('nutrition',{plan})
  send('feed')
  let fedAgain=false,scout=false,sent=false,called=false,waiting=false,returned=0
  const result={}
  for(let i=0;i<30*365;i++){
    if(!fedAgain&&s.protein===1&&s.ants[0].task==='idle'&&s.larvae){
      send('feed')
      fedAgain=true
    }
    if(team().length===2&&!scout){
      send('role',{id:team()[1].id,role:'scout'})
      send('assign',{id:0})
      send('auto')
      scout=true
    }
    if(i%30===0&&scout&&s.focus<0&&!sent){
      const f=s.foods.filter(f=>f.amount&&f.seen&&f.kind==='sugar').sort((a,b)=>b.amount-a.amount)[0]
      if(f)send('assign',{id:f.id})
    }
    if(i===30*295){
      result.workers450=team().length
      result.loads450=s.stats.delivered
      assert.equal(s.stats.fed,plan==='large'?1:2)
    }
    const a=third()
    if(i>=30*303&&a&&!a.load&&!sent&&s.foods[2].seen){
      sent=true
      result.order=Math.round(s.time)
      result.upkeep=team().length+frameCost(team())
      send('switch',{id:a.id})
      send('food',{id:2})
    }
    if(a?.task==='waiting'){
      waiting=true
      if(plan==='pair'&&!called){
        called=true
        send('help')
      }
    }
    const depositing=team().filter(a=>a.task==='deposit'&&a.source===2)
    step(s);recordHistory(s);advance(w,1/30)
    for(const carrier of depositing)if(!carrier.load){
      returned++
      if(carrier===a)result.worker3Delivered=Math.round(s.time)
    }
  }
  assert.ok(sent&&fedAgain)
  assert.equal(waiting,plan!=='large')
  assert.equal(returned,plan==='pair'?2:plan==='large'?1:0)
  return {...result,returned,born:Math.round(third().career.born)}
}
for(const seed of [42,73,17]){
  const base=start(seed)
  assert.equal(base.nodes[0].sim.protein,2)
  const solo=compare(base,'solo'),pair=compare(base,'pair'),large=compare(base,'large')
  assert.equal(pair.workers450-large.workers450,2)
  assert.equal(pair.upkeep,4)
  assert.equal(large.upkeep,3.22)
  assert.ok(pair.loads450>=large.loads450)
  assert.ok(large.worker3Delivered<pair.worker3Delivered)
  console.log('Seed',seed,'· two protein at',base.tick/30,'seconds · beetle deliveries through 520s')
  console.table({solo,pair,large})
}
