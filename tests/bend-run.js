// An ordinary Crossing opening followed by a personal trip to the east plum.
import {earned,run} from './contact.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export function crossing(at=253){
  const w=earned('crossing',69,110),s=site(w).sim
  run(w,at-110)
  const f=s.foods[17],a=s.ants.find(a=>!a.rival&&!a.load&&a.task!=='flee'&&!a.visiting)
  command(s,{type:'switch',id:a.id})
  if(!f.seen){
    command(s,{type:'move',x:f.x,y:f.y})
    for(let i=0;i<120&&!f.seen;i++)run(w,.2)
  }
  assert.ok(f.seen)
  command(s,{type:'food',id:f.id})
  for(let i=0;i<120&&!a.load;i++)run(w,.2)
  run(w,.5)
  assert.equal(a.load,'sugar')
  assert.ok(s.ants.some(b=>b.rival&&b.visible&&!b.inside))
  return w
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=crossing(),home=site(w)
  const nodes=w.nodes.map(n=>n===home?{...n,sim:undefined}:n)
  process.stdout.write(JSON.stringify({s:home.sim,realm:{...w,nodes},muted:true,scents:true}))
}
