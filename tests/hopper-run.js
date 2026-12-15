// node tests/campaign-run.js guard --seed 42 --legacy-start --at 1800 --save /tmp/coast.json
// node tests/hopper-run.js /tmp/coast.json /tmp/wrack.json
import {readFileSync,writeFileSync} from 'node:fs'
import {command,step} from '../src/sim.js'
import {site,advance,visit} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {ecologyOrder} from '../src/ecology.js'
import assert from 'node:assert/strict'

const [,,input,output]=process.argv
const snap=readFileSync(input)
function play(mode,t){
  const d=JSON.parse(snap),w=d.realm
  site(w).sim=d.s
  assert.ok(visit(w,'coast'))
  const s=site(w).sim,e=s.ecology,a=s.ants[0]
  assert.ok(s.tick<35*30)
  let ordered=false,released=false
  while(s.tick<116*30){
    if(mode!=='Auto'){
      if(!ordered&&a.inside&&!a.load&&a.task==='idle')command(s,{type:'exit'})
      if(!a.inside&&!a.load&&!ordered&&a.task!=='flee'){
        const fromSea=mode==='Inland'
        command(s,{type:'move',x:fromSea?1380:1150,y:fromSea?1530:1200})
        ordered=true
      }
      if(t*30===s.tick){
        if(output&&mode==='Beach'&&t===35){
          const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
          writeFileSync(output,JSON.stringify({...d,s,realm:{...w,nodes}}))
        }
        if(mode==='Wall')ecologyOrder(s,'wall')
        command(s,{type:'flush'})
      }
      const h=e.hopper
      if(h?.flight>=1.3&&!h.chase&&!h.gone&&mode!=='Watch')command(s,{type:'flush'})
      if(h?.caught&&!released){
        command(s,{type:'auto'})
        released=true
      }
    }
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
  return {mode,t,harvest:e.harvest,passed:e.success,sugar:s.sugar,protein:s.protein,
    deliveries:s.stats.delivered,outcome:e.hopper?.gone||(e.hopper?.caught?'caught':'untouched')}
}
const rows=[play('Auto',0),play('Watch',35)]
for(const mode of ['Beach','Inland','Wall'])for(const t of [35,70])rows.push(play(mode,t))
console.table(rows)
