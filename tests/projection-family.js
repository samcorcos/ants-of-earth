// Run on the full-room Pantry Lane checkpoint in research/evolution-review.md.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,site,order} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {climateLoad,cost,lineageOrder} from '../src/lineage.js'
import {recordHistory} from '../src/history.js'
const {realm:w,s}=JSON.parse(readFileSync(process.argv[2]))
site(w).sim=s
const resident=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
assert.equal(s.habitat,'house')
assert.equal(resident(s).length,s.capacity)
for(const plan of [false,true]){
  let run=structuredClone(w)
  const start=site(run).sim
  const previous=climateLoad(start,resident(start).length)
  for(const cmd of ['close','dune','era'])lineageOrder(start,cmd)
  const initial=climateLoad(start,resident(start).length)
  console.log({plan,previous,initial,newWorker:cost(start.lineage.genes.climate,start.habitat)})
  if(plan)order(run,'plan',run.active)
  for(let tick=0;tick<480*30;tick++){
    if(tick===900)run=JSON.parse(JSON.stringify(run))
    const here=site(run).sim
    step(here)
    recordHistory(here)
    advance(run,1/30)
    if(here.lineage.cohort)break
  }
  const end=site(run).sim
  console.log({seconds:Math.round(run.time-w.time),residents:resident(end).length,cohort:end.lineage.cohort,load:climateLoad(end,resident(end).length)})
  assert.equal(initial,previous)
  assert.equal(!!end.lineage.cohort,plan)
}
