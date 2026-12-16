// Recreate the backgrounds used by away-loss.py without injecting incidents.
import {createGame,step,worker,command} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {campaign,site,advance,visit} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {dump} from '../src/save.js'
import {planRoute} from '../src/trail.js'
import {webRisk} from '../src/webs.js'

function garden(seed){
  const s=createGame(seed),w=campaign(createGame(42))
  campaign(s)
  prepareHabitat(s,'garden')
  Object.assign(site(w,'garden'),{owner:'us',sim:s})
  Object.assign(w,{active:'garden',unlocked:true,showEverything:true})
  return w
}

export function run(w,until,stop){
  while(w.tick<until*30&&!site(w).sim.over){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(stop?.())break
  }
}

export function chase(wait=true){
  // Use the seven-worker pressure garden from red-silk. Watch a different
  // sister once the scout has loaded, then go back to Oak Hollow.
  const w=garden(64),s=site(w).sim
  for(let i=2;i<7;i++)worker(s,true)
  s.climate={level:1}
  Object.assign(s.rival,{sugar:8,protein:6})
  const b=worker(s)
  b.auto=false
  const f=s.foods[6]
  command(s,{type:'move',x:f.x-120,y:f.y+70})
  run(w,34)
  if(wait)run(w,105,()=>s.web?.losses)
  command(s,{type:'food',id:6})
  run(w,104,()=>s.ants[0].load)
  command(s,{type:'switch',id:b.id})
  visit(w,'home')
  return w
}

export function silk(bend=false){
  const w=garden(42),s=site(w).sim
  s.foods[0].seen=true
  Object.assign(s,{sugar:5,protein:1,rooms:2,capacity:10,reserve:32})
  worker(s)
  command(s,{type:'assign',id:0})
  command(s,{type:'auto'})
  run(w,90,()=>s.web)
  if(bend)command(s,{type:'trail',id:0,points:[{x:1380,y:960}]})
  visit(w,'home')
  return w
}

export function save(w){
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  return dump({s,realm,muted:true,scents:true})
}

// Compare responses from the same recorded setback, through the next
// bloom. Today's detour can itself become a busy crossing next season.
function compare(){
  const checkpoint=silk(),rows=[]
  run(checkpoint,58)
  for(const [choice,y] of [['direct',0],['north',960],['south',1310],['guard',0]]){
    const w=structuredClone(checkpoint)
    visit(w,'garden')
    const s=site(w).sim,points=y?[{x:1380,y}]:[]
    if(y)command(s,{type:'trail',id:0,points})
    if(choice==='guard')command(s,{type:'role',role:'guard',id:0})
    const planned=planRoute(s,s.foods[0],points)
    const crosses=webRisk(s,planned.path)
    visit(w,'home')
    for(const t of [104,220,254]){
      run(w,t)
      rows.push({choice,seconds:planned.seconds,crosses,t,
        sugar:s.sugar,protein:s.protein,stored:s.stats.delivered,
        webs:s.spider.built,lost:s.spider.lost,cleared:s.spider.cleared})
    }
  }
  console.table(rows)
}

if(import.meta.main&&process.argv.includes('--season'))compare()
else if(import.meta.main){
  const web=silk(),clash=chase()
  run(web,58)
  run(clash,80)
  console.log(JSON.stringify({web:save(web),clash:save(clash)}))
}
