// node tests/protein-cover.js /tmp/pledge.json 18500 26000 /tmp/offer.json
// Run from an earned campaign or endurance checkpoint, with ordinary 30Hz
// updates. Seek the first repeat offer after the chosen campaign second.
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site,order,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {broodAlert} from '../src/brood-relief.js'
import {step} from '../src/sim.js'

const [file,at='18500',until='26000',out]=process.argv.slice(2)
const data=JSON.parse(readFileSync(file))
const initial=data.realm??data.w
if(data.s)site(initial).sim=data.s
function second(w){
  for(let i=0;i<30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const clock=w=>Math.round(w.time)
let source
const original=site(initial,'desert')
while(clock(initial)<Number(until)&&original.owner==='us'&&!original.sim.over){
  if(clock(initial)>=Number(at)){
    const report=broodAlert(initial,original,true)
    source=report?.actions.match(/backNursery:desert:(\w+)/)?.[1]
    if(source)break
  }
  second(initial)
}
if(!source)throw Error('No repeat offer before the end of the observation')
if(out){
  const realm=structuredClone(initial),here=site(realm),s=here.sim
  delete here.sim
  writeFileSync(out,JSON.stringify({realm,s,muted:true,scents:true}),{flag:'wx'})
}
console.log('Offer',clock(initial),source,'to desert')
for(const action of ['wait','feedBrood','backNursery']){
  const w=structuredClone(initial),n=site(w,'desert'),s=n.sim,donor=site(w,source)
  const before=s.stats.fed,issued=s.issued,dispatches=[]
  let left=workers(s),low=donor.sim.protein,previous=w.log.at(-1)
  if(action!=='wait')order(w,action,n.id,source)
  while(clock(w)<Number(until)&&n.owner==='us'&&!s.over){
    second(w)
    for(const line of w.log.slice(w.log.lastIndexOf(previous)+1)){
      if(line.id===n.id&&line.text.includes('sent protein to'))dispatches.push(Math.round(line.time))
    }
    previous=w.log.at(-1)
    left=Math.min(left,workers(s))
    low=Math.min(low,donor.sim.protein)
  }
  console.log({action,at:clock(w),held:n.owner==='us'&&!s.over,workers:workers(s),lowWorkers:left,
    meals:s.stats.fed-before,born:s.issued-issued,donorLow:low,dispatchTimes:dispatches})
}
