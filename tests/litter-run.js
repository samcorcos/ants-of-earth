// node tests/campaign-run.js guard --seed 42 --legacy-start --at 1662 --save /tmp/arrival.json
// node tests/litter-run.js /tmp/arrival.json /tmp/bloom.json
import {readFileSync,writeFileSync} from 'node:fs'
import {site,visit,advance,workers} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import assert from 'node:assert/strict'

const [, ,input,output]=process.argv
const d=JSON.parse(readFileSync(input))
const rows=[]
for(const mode of ['Auto','Pull','Teach','Late']){
  const w=structuredClone(d.realm)
  site(w).sim=structuredClone(d.s)
  assert.ok(visit(w,'forest'))
  const s=site(w).sim,e=s.ecology
  assert.ok(s.tick<55*30)
  while(s.tick<=306*30){
    const t=s.tick/30
    if(t===55&&mode==='Auto'&&output){
      const nodes=w.nodes.map(n=>n.id==='forest'?{...n,sim:undefined}:n)
      writeFileSync(output,JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
    }
    if(t===55&&['Pull','Teach'].includes(mode)||t===74&&mode==='Teach'||t===90&&mode==='Late')
      command(s,{type:'litter'})
    if(t===74&&mode==='Pull')command(s,{type:'auto'})
    if([106,210,306].includes(t))rows.push({mode,t,sugar:s.sugar,protein:s.protein,fed:s.stats.fed,
      workers:workers(s),work:Math.round((e.vented||0)*10)/10,cleared:e.success,taught:!!e.practice})
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
console.table(rows)
