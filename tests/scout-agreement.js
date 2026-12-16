// node tests/scout-agreement.js [--fixture | --both | --survey]
// Lean 77, the orders from tests/recruit.js, with both colony clocks running.
// Show everything in the menu to choose Scout reports before the first trip.
import {pathToFileURL} from 'node:url'
import {campaign,advance,order,site} from '../src/campaign.js'
import {createGame,step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {recruitOrder} from '../src/recruit.js'
import {dump} from '../src/save.js'

export function run(w,seconds){
  const s=site(w).sim
  for(let i=0;i<seconds*30;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

export function returning(seed=77,yard='lean'){
  const s=createGame(seed,yard),w=campaign(s)
  recruitOrder(s,'gate')
  const [peach,moth]=s.foods
  const actions=[
    [0,{type:'move',x:peach.x,y:peach.y}],[8,{type:'food',id:0}],
    [30,{type:'move',x:moth.x,y:moth.y}],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],[300,{type:'dig'}],[360,{type:'auto'}]
  ]
  for(const [t,action] of actions){
    run(w,t-w.tick/30)
    command(s,action)
  }
  run(w,430-w.tick/30)
  return w
}

export function snapshot(w){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  return dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
}

const worker=(s,n)=>s.ants.find(a=>!a.rival&&a.number===n)

// Worker 02 scouts for a backup from 9:00. Stop with Worker 03
// still inbound and holding news about Red in the Lean 77 yard.
export function scoutShift(w,duration=34){
  const s=site(w).sim
  run(w,540-w.tick/30)
  command(s,{type:'role',role:'scout',id:worker(s,2).id})
  run(w,duration)
}

export function pauseCarrier(s){
  command(s,{type:'switch',id:worker(s,3).id})
  command(s,{type:'cancel'})
}

// Keep the same chamber, reserve and Scout orders on both revisions.
// Sample the first witnessed response, not the number of worker-seconds
// spent displaying a reason. No automatic orders depend on these samples.
function survey(){
  for(const seed of [77,42,73])for(const yard of ['lean','oak','crossing']){
    const w=returning(seed,yard),s=site(w).sim
    let scout,agreement,warning,empty=0
    for(let t=430;t<1800&&!s.over;t++){
      if(t===540){
        scout=s.ants.find(a=>!a.rival&&a.id!==s.player)
        if(scout)command(s,{type:'role',role:'scout',id:scout.id})
      }
      if(t===840){
        if(scout)command(s,{type:'role',role:'general',id:scout.id})
        order(w,'reserve','home')
      }
      run(w,1)
      if(!s.sugar)empty++
      for(const a of s.ants)if(!a.rival){
        const reason=a.outbound?.reason||a.reason
        if(reason.includes(' agree · '))agreement??={t:t+1,worker:a.number,reason}
        if(reason.startsWith('Changing trails after'))warning??={t:t+1,worker:a.number,reason}
      }
    }
    console.log(JSON.stringify({seed,yard,agreement,warning,loads:s.stats.delivered,sugar:s.sugar,
      empty,lost:s.stats.lost,heat:s.history.won,survived:!s.over}))
  }
}

function play(){
  if(process.argv.includes('--survey'))return survey()
  const start=returning()
  if(process.argv.includes('--fixture')||process.argv.includes('--both')){
    run(start,2)
    const first=snapshot(start)
    if(process.argv.includes('--both')){
      scoutShift(start)
      run(start,6)
      process.stdout.write(JSON.stringify([first,snapshot(start)]))
    }else process.stdout.write(first)
    return
  }
  const samples=[]
  for(const hold of [false,true]){
    const w=structuredClone(start),s=site(w).sim
    if(hold)command(s,{type:'cancel'})
    for(let t=430;t<=600;t++){
      if(hold&&t===440)command(s,{type:'auto'})
      if([432,438,480,510,600].includes(t)){
        const a=worker(s,3)
        samples.push({hold,t,sugar:s.sugar,protein:s.protein,delivered:s.stats.delivered,
          third:a?.outbound?.reason||a?.reason})
      }
      if(t<600)run(w,1)
    }
  }
  console.table(samples)
  scoutShift(start)
  const alerts=[]
  for(const hold of [false,true]){
    const w=structuredClone(start),s=site(w).sim
    if(hold)pauseCarrier(s)
    for(let t=574;t<=680;t++){
      if(hold&&t===586)command(s,{type:'auto'})
      if([580,588,600,620,640,680].includes(t)){
        const a=worker(s,1)
        alerts.push({hold,t,sugar:s.sugar,delivered:s.stats.delivered,
          warned:s.recruit.reports[17]?.redAt!=null,site:a?.source>=0?a.source+1:'–',
          first:a?.outbound?.reason||a?.reason})
      }
      if(t<680)run(w,1)
    }
  }
  console.table(alerts)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)play()
