// Reproduce the second-precision flight from the hands-on seed 12 session.
// No incidents, stock changes or sightings are inserted in the saved game.
import {pathToFileURL} from 'node:url'
import {start,act,play} from './border-run.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'

export function flight(){
  const w=start(12),s=site(w).sim
  for(let t=0;t<500;t++){act(w,t);play(w,1)}
  play(w,55/30)
  command(s,{type:'assign',id:17})
  play(w,(105*30-55)/30)
  return w
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=flight(),s=site(w).sim
  const nodes=w.nodes.map(n=>n.id==='home'?{...n,sim:undefined}:n)
  process.stdout.write(JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
}
