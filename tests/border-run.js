import {createGame,command,step} from '../src/sim.js'
import {pathToFileURL} from 'node:url'
import {trailPermit} from '../src/border.js'
import {muster} from '../src/foray.js'
import {blocked,launch,order,campaign,site,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
export function start(seed=42){
 const s=createGame(seed)
 return campaign(s)
}
export function act(w,t){
 const s=site(w).sim
 const map={
   0:{type:'move',x:1460,y:1060},8:{type:'food',id:0},
   30:{type:'move',x:740,y:920},45:{type:'food',id:1},
   75:{type:'dig'},125:{type:'auto'},300:{type:'dig'},360:{type:'auto'}
 }
 if(t in map)command(s,map[t])
 if(t===540)command(s,{type:'role',id:s.ants.find(a=>!a.rival&&a.id!==s.player).id,role:'scout'})
 if(t===940)command(s,{type:'role',id:s.ants.find(a=>!a.rival&&a.id!==s.player).id,role:'general'})
}
export function play(w,seconds){
 const s=site(w).sim
 for(let i=0;i<seconds*30;i++){
  step(s);recordHistory(s);advance(w,1/30)
 }
}

function fixture(){
 const w=start(12),s=site(w).sim
 for(let t=0;t<500;t++){act(w,t);play(w,1)}
 const nodes=w.nodes.map(n=>n.id==='home'?{...n,sim:undefined}:n)
 process.stdout.write(JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
}

function compare(seed){
 const c=start(seed),s0=site(c).sim
 let seen=0
 while(!s0.foods[17].seen&&seen<1079){act(c,seen);play(c,1);seen++}
 for(const response of ['hold','regular','focus']){
  const w=structuredClone(c),s=site(w).sim,b=s.border,n=site(w,'house')
  let launchAt=0,empty=0,left=null
  for(let t=seen;t<1800&&!s.over;t++){
   act(w,t)
   if(response==='focus'&&t===seen)command(s,{type:'assign',id:b.food})
   if(!launchAt&&(response==='regular'&&!blocked(w,n)||response==='focus'&&trailPermit(w))){
    const reason=launch(w,'house',2,response==='focus')
    if(!reason.includes('flight'))throw Error(reason)
    launchAt=t
    left=s.sugar
   }
   play(w,1)
   if(!s.sugar)empty++
  }
  console.log({seed,seen,response,redShortcut:Math.round(b.redLaunch||0),launchAt,left,empty,owner:n.owner,forecast:s.history?.won})
 }
}

function reclaim(seed){
 const w=start(seed),s=site(w).sim,h=site(w,'house')
 let first=false,flight=false
 for(let t=0;t<1200&&h.owner!=='us';t++){
  act(w,t)
  if(!first&&h.owner==='red'){
   first=true
   const {power}=muster(site(w))
   console.log({seed,t,sugar:s.sugar,power,defense:h.defense,result:order(w,'raid','house')})
  }else if(first&&!flight&&h.owner==='wild'&&!blocked(w,h)){
   flight=true
   console.log({seed,t,result:launch(w,'house',2)})
  }
  play(w,1)
 }
 console.log({seed,owner:h.owner})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.includes('--fixture'))fixture()
 else if(process.argv.includes('--reclaim'))for(const seed of [12,42,15,293])reclaim(seed)
 else for(const seed of [42,73,1234,12,15,293,124])compare(seed)
}
