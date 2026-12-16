import {createGame,step,command} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {campaign,advance} from '../src/campaign.js'
for (const seed of [42,77,110]) for(const early of [false,true])for(const after of [false,true]){
 const s=createGame(seed)
 initHistory(s)
 const w=campaign(s,'trail')
 const f=s.foods[1],a=s.ants.find(o=>o.id===s.player)
 let entered=false,got=false,idle=0
 function feed(){let before=!!a.haul; command(s,{type:'feed',queue:true,...(a.haul&&a.load==='protein'?{resume:true}:{})}); return [s.time.toFixed(1),s.message,before,!!a.haul]}
 command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
 const obs={seed,early,after}
 while(s.tick<3600){
 if(!entered&&f.seen&&!a.load){entered=true;if(early)obs.atSight=feed()}
 if(!got&&a.load==='protein'){got=true;if(after)obs.atPickup=feed()}
 if(a.task==='idle'&&!a.auto)idle++
 step(s);recordHistory(s);advance(w,1/30)
 if([900,1800,3600].includes(s.tick))obs[s.tick/30]=[s.stats.delivered,s.stats.fed,s.sugar,s.protein,f.amount,a.task,Math.round(idle/30)]
 }
 console.log(JSON.stringify(obs))
}
