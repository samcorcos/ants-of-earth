// Replay the opening with the same 30 Hz controls as a click on a scent.
// Compare the two sources under matched orders. No fixture changes to stocks,
// Red strategy, weather, availability or the time of the second worker.
import {pathToFileURL} from 'node:url'
import {createGame,step,command} from '../src/sim.js'
import {campaign,advance,site,workers,order,blocked,launch} from '../src/campaign.js'
import {trailPermit} from '../src/border.js'
import {recordHistory} from '../src/history.js'

export function opening(seed,far,strategy='flight',end=1800){
  const s=createGame(seed),w=campaign(s),n=site(w,'house')
  const result={seed,far,strategy}
  const nurse=strategy.startsWith('nurse')
  const reserve=strategy.endsWith('reserve')
  let pending,empty=0
  function collect(id){
    const {x,y,seen}=s.foods[id]
    if(seen)return command(s,{type:'food',id})
    pending=id
    command(s,{type:'move',x,y})
  }
  const check=()=>({workers:workers(s),sugar:s.sugar,protein:s.protein,fed:s.stats.fed,rooms:s.rooms})
  for(let t=0;t<end&&!s.over;t++){
    if(t===2)collect(far?s.border.food:0)
    if(s.stats.delivered)result.first??=t
    if(s.stats.fed)result.fed??=t
    if(t===180)result.hatch=check()
    if(t===300)result.heat=check()
    if(t===402)result.early=check()
    if(t===540)result.nine=check()
    if(nurse){
      if(result.first===t)collect(1)
      if(s.protein&&!result.protein){
        result.protein=t
        command(s,{type:'feed'})
      }
      if(result.fed===t)command(s,{type:'dig'})
      if(s.rooms&&!result.auto){
        command(s,{type:'auto'})
        result.auto=t
        if(reserve)order(w,'reserve','home')
      }
      if(s.rooms===1&&!s.buildTo&&t>=220)order(w,'plan','home')
    }else{
      if(t===37)collect(1)
      if(t===75||t===300)command(s,{type:'dig'})
      if(t===125||t===360)command(s,{type:'auto'})
      if(t===180&&reserve)order(w,'reserve','home')
      if(strategy==='escort'&&(t===185||t===420)){
        const a=s.ants.find(b=>b.number===2&&!b.rival)
        if(a)command(s,{type:'role',id:a.id,role:t===185?'guard':'general'})
      }
    }
    if(s.ants.some(a=>!a.rival&&a.career.escapes))result.retreat??=t
    if(s.border.ours?.strength===3)result.marks??=t
    if(trailPermit(w))result.shortcut??=t
    if(!blocked(w,n))result.ready??=t
    if(!nurse&&!result.departed&&(result.shortcut||result.ready)){
      const status=launch(w,n.id,2,!!result.shortcut)
      if(!status.includes('flight'))throw Error(status)
      result.departed=t
      result.left=s.sugar
    }
    if(!s.sugar)empty++
    for(let i=0;i<30;i++){
      if(pending!=null&&s.foods[pending].seen){
        command(s,{type:'food',id:pending})
        pending=null
      }
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  Object.assign(result,{empty,lost:s.stats.lost,sugar:s.sugar,owner:n.owner,won:s.history.won})
  return {s,result}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const seeds=process.argv.slice(2).map(Number)
  for(const seed of seeds.length?seeds:[42,15]){
    for(const strategy of ['nurse','nurse-reserve','flight','escort','flight-reserve']){
      for(const far of [false,true])console.log(JSON.stringify(opening(seed,far,strategy).result))
    }
  }
}
