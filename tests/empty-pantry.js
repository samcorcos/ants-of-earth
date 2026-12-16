// Compare ordinary worker orders from a fresh Oak. Times in game seconds.
// node tests/empty-pantry.js [seeds] [species], each comma separated.
import {writeFileSync} from 'node:fs'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {chooseTrip} from '../src/first-trip.js'
import {tick,pack,restore} from './relay-yard.js'
import {dist} from '../src/terrain.js'

const plans=['dig','dig-twice','teach','save-lesson','just-late','sugar']
export function play(seed,species,plan,through=480){
  let s=createGame(seed),w=campaign(s,species)
  const lesson=!plan.startsWith('dig')&&plan!=='sugar'
  let next,first,lead,blocked,lossAt,took,emerged,sugarAt
  for(let i=0;i<30*through&&!s.over;i++){
    const t=i/30
    if(plan.startsWith('dig')){
      if(t===2||plan==='dig-twice'&&t===35)command(s,{type:'dig',queue:true})
    }else if(lesson){
      if(t===2){
        const f=s.foods[1]
        if(dist(s.ants[0],f)>=530)return {result:{seed,species,plan,skip:'scent out of reach'}}
        command(s,{type:'move',x:f.x,y:f.y,scentId:1})
      }
      if(t===31)chooseTrip(s,1,true)
      if(t===35)command(s,{type:'feed',queue:true})
      if(t===55||t===95)command(s,{type:'dig',queue:true})
      if(t===(plan==='save-lesson'?157:plan==='just-late'?160:-1))command(s,{type:'exit'})
      if(t===(plan==='save-lesson'?165:plan==='just-late'?168:-1)){
        const f=s.foods[0]
        if(!s.ants[0].inside&&dist(s.ants[0],f)<530)command(s,{type:'move',x:f.x,y:f.y,scentId:0})
      }
    }else if(t===2){
      const f=s.foods[0]
      command(s,{type:'move',x:f.x,y:f.y,scentId:0,repeat:true})
    }
    if(t===175){w=restore(pack(w));s=site(w).sim}
    tick(w)
    const a=s.ants.find(b=>!b.rival&&b.number===2)
    if(a&&!emerged){emerged=+(s.time.toFixed(2));sugarAt=s.sugar;blocked=s.firstTrip?.blocked}
    if(a&&!lead&&a.reason.startsWith('Empty pantry'))lead=+s.time.toFixed(2)
    if(a?.career?.firstTrip&&!first){
      first=a.career.firstTrip.patch
      took=+s.time.toFixed(2)
    }
    if(!lossAt&&s.stats.lost)lossAt=+s.time.toFixed(2)
    if(!next&&s.issued>=3)next=+s.time.toFixed(2)
  }
  return {w,result:{seed,species,plan,emerged,sugarAt,blocked,lead,first,took,next,lossAt,rooms:s.rooms,sugar:s.sugar,protein:s.protein,
    workers:s.ants.filter(b=>!b.rival).length,delivered:s.stats.delivered,meals:s.stats.fed,lost:s.stats.lost,over:!!s.over}}
}
if(import.meta.main){
  if(process.argv[2]==='--save')
    writeFileSync(process.argv[3],pack(play(42,'trail','teach',145).w))
  else for(const seed of (process.argv[2]??'42').split(',').map(Number))
    for(const species of (process.argv[3]??'trail').split(','))
      for(const plan of plans)console.log(JSON.stringify(play(seed,species,plan).result))
}
