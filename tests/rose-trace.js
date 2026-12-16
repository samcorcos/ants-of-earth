// node tests/rose-trace.js [--fixture]
// Play the same flight, spare workers and single pickup five ways.
// Both colony clocks keep running. The fixture stops during the alarm.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {load} from '../src/save.js'
import {launch,order,site,visit} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command} from '../src/sim.js'
import {run,snapshot} from './scout-agreement.js'

const ours=s=>s.ants.filter(a=>!a.rival)

export function flight(){
  const {s:home,realm:w}=load(readFileSync(new URL('fixtures/saves/established.json',import.meta.url),'utf8'))
  site(w).sim=home
  launch(w,'garden',0)
  run(w,36)
  assert.ok(visit(w,'garden'))
  const s=site(w).sim,f=s.foods[3]
  command(s,{type:'dig'})
  run(w,42)
  assert.ok(visit(w,'home'))
  order(w,'move3','garden')
  order(w,'supply','garden')
  assert.ok(visit(w,'garden'))
  command(s,{type:'move',x:f.x,y:f.y})
  run(w,43)
  assert.equal(ours(s).length,4)
  ecologyOrder(s,'policy')
  for(const a of ours(s).slice(2))command(s,{type:'role',id:a.id,role:'nurse'})
  run(w,11)
  return w
}

export function bringHome(w,x=1940){
  const s=site(w).sim,a=ours(s)[0]
  command(s,{type:'food',id:3}) // E at the rose for one trip
  run(w,1/30)
  assert.equal(a.load,'sugar')
  if(x)command(s,{type:'bend',x,y:1080}) // Right-click the return marker.
  run(w,29-1/30)
  return w
}

export function backup(w){
  const s=site(w).sim,f=s.foods[3],a=ours(s)[2]
  command(s,{type:'switch',id:a.id})
  command(s,{type:'move',x:f.x-65,y:f.y+12})
}

function survey(){
  const start=flight()
  for(const [route,x] of [['direct',0],['short',1840],['east',1940],['backup',1940],['escort',1940]]){
    const w=structuredClone(start),s=site(w).sim
    if(route==='escort')command(s,{type:'role',id:ours(s)[2].id,role:'guard'})
    bringHome(w,x)
    if(route==='backup')backup(w)
    run(w,19)
    const during=s.ecology.rose.guards
    run(w,80)
    console.log(JSON.stringify({route,guards:during,sugar:s.sugar,loads:s.stats.delivered,
      stem:s.rival.intel.board[3],events:s.events.filter(e=>/tracing|scattered|Red at the rose/.test(e.text))}))
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--fixture'))process.stdout.write(snapshot(bringHome(flight())))
  else survey()
}
