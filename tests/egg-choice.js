// node tests/egg-choice.js [pairs] — full campaign, no edits to supplies, clocks or workers
import {start,play,act} from './border-run.js'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {eggWindow} from '../src/brood.js'

function trial(w,scout){
  const s=site(w).sim
  const count=()=>s.ants.filter(a=>!a.rival).length
  const result={seed:s.seed,first:scout?'scout':'dig'}
  const role=role=>command(s,{type:'role',id:s.player,role})
  if(scout)role('scout')
  else command(s,{type:'dig'})
  for(let t=90;t<1000&&!s.over;t++){
    if(!scout&&t===125)command(s,{type:'auto'})
    if(t===180)result.foundAtThree=s.foods.filter(f=>f.seen).length
    if(t===250){
      result.queen=eggWindow(s).tip
      if(scout){
        role('general')
        command(s,{type:'dig'})
      }
    }
    if(t===310||t===415)command(s,{type:'auto'})
    if(t===340)command(s,{type:'dig'})
    if(t===540){
      result.atNine=count()
      result.foundAtNine=s.foods.filter(f=>f.seen).length
    }
    play(w,1)
    if(s.rooms)result.firstChamber??=t+1
    if(count()>=5)result.fifth??=t+1
    if(count()>=8){
      result.eighth=t+1
      break
    }
  }
  return result
}

for(let i=0;i<Number(process.argv[2]||8);i++){
  const w=start((42+7919*i)%100000)
  for(let t=0;t<90;t++){
    if(t===75)command(site(w).sim,{type:'feed'})
    else act(w,t)
    play(w,1)
  }
  for(const scout of [false,true])console.log(JSON.stringify(trial(structuredClone(w),scout)))
}
