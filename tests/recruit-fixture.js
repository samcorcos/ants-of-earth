// A seed-42 checkpoint one second before the first new worker emerges.
// Discover the plum, bring a peach home and let the next sister choose.
// In the depleted case a supply shock removes the peach after we leave.
import {createGame,step,command} from '../src/sim.js'
import {recruitOrder} from '../src/recruit.js'
import {pathToFileURL} from 'node:url'

export function run(s,seconds){
  for(let i=0;i<seconds*30;i++)step(s)
}
export function checkpoint(dry=false){
  const s=createGame()
  command(s,{type:'move',x:315,y:1173})
  run(s,10)
  command(s,{type:'home'})
  run(s,150)
  recruitOrder(s,'old')
  command(s,{type:'move',x:1460,y:1060})
  run(s,7)
  command(s,{type:'food',id:0})
  run(s,12)
  if(dry)s.foods[0].amount=0
  return s
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify({s:checkpoint(process.argv.includes('--dry')),muted:true,scents:true}))
}
