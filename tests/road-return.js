// From repository root: node tests/trail-mastery.js mesh --snapshot /tmp/mesh.json
// node tests/road-return.js /tmp/mesh.json /tmp/road-return
// No edits to the loaded world. All changes are commands or normal simulation ticks.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {advance,site,visit} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {endingOrder} from '../src/endings.js'
import {roadStatus} from '../src/living-road.js'
import {dump,load} from '../src/save.js'
const [, , source,output]=process.argv
mkdirSync(output,{recursive:true})
const fixture=readFileSync(source)
const emit=(name,bytes)=>writeFileSync(resolve(output,name),bytes)
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const snap=w=>{
  const s=site(w).sim
  const bytes=dump({s,realm:{...w,nodes:w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)},muted:true,scents:true})
  load(bytes)
  return bytes
}
const rnd=n=>Math.round(n*100)/100
const point=p=>[rnd(p.x),rnd(p.y)]
const worker=(s,number)=>s.ants.find(a=>!a.rival&&a.number===number)
function run(name,kind,skip=[],stagger=56){
  const w=JSON.parse(fixture)
  assert.ok(w.achieved.practice&&w.adaptationRecord&&w.qualified&&!w.won)
  const s=site(w,'garden').sim
  const bend=kind==='late'?{x:2480,y:1200}:{x:550,y:1490}
  const log=[]
  const now=()=>rnd((w.tick-w.finale.start)/30)
  const note=(type,data)=>log.push({t:now(),type,...data})
  function issue(type,data={}){
    note('order',{site:w.active,order:{type,...data}})
    command(site(w).sim,{type,...data})
  }
  function change(id){assert.ok(visit(w,id));note('visit',{id})}
  function mark(id,points=[]){issue('trail',{id,points})}
  function choose(number,type='switch'){issue(type,{id:worker(site(w).sim,number).id})}
  function repeat(number,id){
    choose(number)
    issue('repeat',{id})
    assert.equal(worker(site(w).sim,number).haul?.source,id)
  }
  endingOrder(w,'roads')
  assert.ok(w.finale.road)
  note('ending',{id:'roads',start:w.finale.start,path:w.path})
  if(kind!=='none'){
    change('house')
    mark(4)
    repeat(6,4)
    mark(3)
    repeat(5,3)
    repeat(8,4)
    change('garden')
    mark(12)
    repeat(3,12)
    if(kind==='late'){
      choose(4)
      issue('move',{x:110,y:155})
    }else{
      mark(8,[bend])
      repeat(2,8)
    }
  }
  const trips=[2,4].map(number=>({number,deliveredAtStart:worker(s,number).career.delivered,nearest:Infinity}))
  const totals=()=>({workers:s.ants.filter(a=>!a.rival).length,deliveries:s.stats.delivered,
    lost:s.stats.lost,markedRuns:s.lineage.economy.runs,bonus:s.lineage.economy.bonus,sugar:s.sugar,protein:s.protein})
  const start=totals()
  let shared,prior
  const pickupSaves={}
  for(let i=0;i<3600;i++){
    if(kind==='west'&&i===stagger*30)repeat(4,8)
    if(kind==='late'){
      if(i===300)repeat(2,8)
      if(i===600){repeat(4,8);mark(8,[bend]);choose(2,'follow')}
    }
    if(kind!=='none')for(const tr of trips){
      if(tr.paid!=null)continue
      const a=worker(s,tr.number)
      assert.ok(a)
      tr.nearest=Math.min(tr.nearest,Math.hypot(a.x-bend.x,a.y-bend.y))
      if(a.load&&a.source===8&&tr.picked==null){
        tr.picked=now()
        tr.planned=a.path.map(point)
        tr.nearestOnReturn=Infinity
        note('pickup',{number:tr.number,path:tr.planned,proof:{...a.tripRecord}})
        if(s.player===a.id){
          const bytes=snap(w)
          pickupSaves[tr.number]=digest(bytes)
          emit(name+'-pickup-'+tr.number+'.json',bytes)
        }
        if(skip.includes(tr.number)){
          assert.equal(a.id,s.player)
          issue('home')
          tr.actual=a.path.map(point)
          note('changed',{number:tr.number,path:tr.actual,reason:a.reason,after:{...a.tripRecord}})
        }
        if(kind==='late'&&tr.number===2)choose(4,'follow')
      }
      if(tr.picked!=null){
        tr.nearestOnReturn=Math.min(tr.nearestOnReturn,Math.hypot(a.x-bend.x,a.y-bend.y))
        if(a.career.delivered>tr.deliveredAtStart){
          tr.paid=now()
          tr.nearest=rnd(tr.nearest)
          tr.nearestOnReturn=rnd(tr.nearestOnReturn)
          note('receipt',{number:tr.number,nearestOnReturn:tr.nearestOnReturn,totals:totals(),proof:s.road.shared})
        }
      }
    }
    if(s.road.shared&&!shared)shared={at:now(),text:s.road.shared}
    if(i===1800&&name==='early')emit(name+'-60.json',snap(w))
    if(i===3599){
      prior={...totals(),score:roadStatus(w).label}
      emit(name+'-119.json',snap(w))
    }
    step(site(w).sim)
    recordHistory(site(w).sim)
    advance(w,1/30)
  }
  for(const tr of trips)for(const key of ['nearest','nearestOnReturn'])tr[key]=rnd(tr[key])
  const result={name,kind,skip,bend,source:digest(fixture),start,prior,pickupSaves,trips,shared,won:w.won,
    outcome:w.finale.record||w.finale.reason,rewardProtein:w.nodes.map(n=>[n.id,n.sim?.protein]),events:w.finale.events}
  note('final',result)
  emit(name+'-trace.json',JSON.stringify(log,null,2))
  emit(name+'-120.json',snap(w))
  console.log(name,JSON.stringify(result))
  return result
}
const summary=[]
for(const args of [
 ['follow','west'],['home','west',[4]],['early','west',[],50],
 ['long','late'],['leader','late',[2]],['both','late',[2,4]],['default','none']
]){
  if(process.argv.length>4&&!process.argv.slice(4).includes(args[0]))continue
  summary.push(run(...args))
}
emit('results.json',JSON.stringify(summary,null,2))
for(const [a,b,number] of [['follow','home',4],['long','leader',2],['leader','both',4]]){
  const x=summary.find(r=>r.name===a),y=summary.find(r=>r.name===b)
  if(x&&y)assert.equal(x.pickupSaves[number],y.pickupSaves[number],'matching exact inputs '+a+' vs '+b)
}

for(const r of summary){
  assert.equal(r.won,r.name==='early',r.name)
  for(const n of r.skip){
    const t=r.trips.find(t=>t.number===n)
    assert.ok(t.paid>t.picked&&t.nearestOnReturn>150,'missing physical delivery or detour')
  }
}
