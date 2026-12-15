// node tests/rival-runs.js [first seed] [count] [seconds]
// Run this same file against a comparison revision for a paired tournament.
// All actions after createGame use public ant orders.
import {createGame,command,step} from '../src/sim.js'
const start=Number(process.argv[2]||42)
const count=Number(process.argv[3]||4)
const seconds=Number(process.argv[4]||1800)
console.log('seed,mode,strategy,alive,workers,deliveries,sugar,lost,contact,visible,redWorkers,redDeliveries,redLost,pairs,pairsSeen')
for(let seed=start;seed<start+count;seed++)for(const mode of ['oak','lean','crossing'])for(const strategy of ['steady','late','scout']){
  const s=createGame(seed,mode)
  const move=i=>({type:'move',x:s.foods[i].x,y:s.foods[i].y})
  const orders=new Map(strategy==='late'?[[220,{type:'auto'}]]:[
    [0,move(0)],[12,{type:'food',id:0}],[35,move(1)],[48,{type:'food',id:1}],
    [77,{type:'dig'}],[130,{type:'auto'}],[300,{type:'dig'}],[360,{type:'auto'}]
  ])
  let visible=0
  for(let t=0;t<seconds&&!s.over;t++){
    if(orders.has(t))command(s,orders.get(t))
    if(strategy==='scout'&&t===200){
      const sister=s.ants.find(a=>!a.rival&&a.id!==s.player)
      if(sister)command(s,{type:'role',id:sister.id,role:'scout'})
    }
    for(let i=0;i<30;i++)step(s)
    if(s.ants.some(a=>a.rival&&a.visible))visible++
  }
  console.log([seed,mode,strategy,+!s.over,s.ants.filter(a=>!a.rival).length,s.stats.delivered,
    s.sugar,s.stats.lost,Math.round(s.sighting?.time??-1),visible,s.ants.filter(a=>a.rival).length,
    s.rival.stats.delivered,s.rival.stats.lost,s.rival.intel?.pairs??0,+!!s.sawRedPair].join(','))
}
