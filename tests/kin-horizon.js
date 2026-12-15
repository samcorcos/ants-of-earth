// node tests/kin-horizon.js /tmp/fork.json /tmp/kin-growth 50
// Use the three-nest opening documented in research/branch-race.md.
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {advance,order,site,workers,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import assert from 'node:assert/strict'

const [file,prefix,hours='50',mode='release']=process.argv.slice(2)
const {realm:w,s}=JSON.parse(readFileSync(file))
site(w).sim=s
assert.ok(visit(w,'house'))
if(mode==='release')order(w,'split','garden')
else if(mode==='care')order(w,'delegate','garden')
else assert.equal(mode,'stay')
const start=w.tick
const now=()=>Math.floor((w.tick-start)/30)
const held=new Map()
const data=n=>({owner:n.owner,parent:n.parent,seed:n.sim?.seed})
const alive=n=>n.sim&&!n.sim.over&&['kin','us'].includes(n.owner)
const startWall=performance.now()
function report(why){
  const nests=w.nodes.map(n=>alive(n)?[n.id,n.owner,n.parent,n.sim.lineage.generation,
    workers(n.sim),n.sim.sugar,n.sim.protein,n.sim.stats.delivered,n.sim.stats.fed,n.sim.stats.lost]:[n.id,n.owner])
  console.log(JSON.stringify({elapsed:now(),reason:why,nests,ledger:w.ledger.length,
    active:w.active,wall:Math.round((performance.now()-startWall)/1000)}))
}
function save(name){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  const raw=JSON.stringify({realm:{...w,nodes},s:site(w).sim,scents:true,muted:true})
  const output=prefix+'-'+name+'.json'
  writeFileSync(output+'.pending',raw)
  renameSync(output+'.pending',output)
}
for(const n of w.nodes)held.set(n.id,data(n))
report('start')
while(now()<Number(hours)*3600&&!site(w).sim.over){
  const s=site(w).sim
  step(s,1/30);recordHistory(s);advance(w,1/30)
  if((w.tick-start)%30)continue
  const changes=[]
  for(const n of w.nodes){
    const before=held.get(n.id)
    if(before.owner!==n.owner||before.seed!==n.sim?.seed){
      changes.push(n.id+' '+before.owner+' to '+n.owner)
      held.set(n.id,data(n))
    }
  }
  if(changes.length){
    report(changes.join(', '))
    save('changed')
  }
  if(now()%900===0)report('sample')
  if(now()%3600===0)save('latest')
  if([3600,7200,36000,180000,720000].includes(now()))save(now())
}
report('end')
save('end')
