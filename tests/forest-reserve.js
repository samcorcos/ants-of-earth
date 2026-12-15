// Run on the same saved campaign before and after a change.
// node tests/forest-reserve.js /tmp/kin-growth-3600.json 10
import {readFileSync} from 'node:fs'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {advance,site,workers} from '../src/campaign.js'

const [path,hours='10']=process.argv.slice(2)
const {s,realm:w}=JSON.parse(readFileSync(path))
site(w).sim=s
const initial=site(w,'forest').sim
if(!initial||initial.over)throw Error('Need a live Sierra Grove')
const start=w.tick
let hungry=0,max=initial.protein,min=initial.protein
function sample(){
  const n=site(w,'forest'),g=n.sim
  console.log(JSON.stringify({hours:(w.tick-start)/108000,owner:n.owner,workers:g&&workers(g),protein:g?.protein,min,max,
    fed:g?.stats.fed,lost:g?.stats.lost,loss:g?.ecology.loss,hungry,leaves:g?.lineage.economy.garden}))
}
sample()
while(w.tick-start<Number(hours)*108000&&!site(w).sim.over&&site(w,'forest').sim===initial&&!initial.over){
  const active=site(w).sim
  step(active)
  recordHistory(active)
  advance(w,1/30)
  if((w.tick-start)%30)continue
  max=Math.max(max,initial.protein)
  min=Math.min(min,initial.protein)
  if(!initial.protein&&initial.larvae)hungry++
  if((w.tick-start)%108000===0)sample()
}
if((w.tick-start)%108000)sample()
