// Usage and earned input in research/kin-trade.md
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,order,site,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
const {s,realm:w}=JSON.parse(readFileSync(process.argv[2]))
site(w).sim=s
const run=(b,t)=>{
  for(let i=0;i<t*30;i++){
    const s=site(b).sim
    step(s)
    recordHistory(s)
    advance(b,1/30)
  }
}
visit(w,'house')
order(w,'split','garden')
for(let t=0;t<120&&!site(w,'garden').intent;t++)run(w,1)
assert.equal(site(w,'garden').intent.to,'creek')
for(const delay of [19,20,21]){
  let b=structuredClone(w)
  run(b,delay)
  console.log('delay',delay,order(b,'reunite','garden'))
  run(b,5)
  b=JSON.parse(JSON.stringify(b))
  run(b,95-delay)
  const rose=site(b,'garden'),creek=site(b,'creek')
  console.log({time:Math.round(b.time),rose:rose.owner,queen:rose.sim.queensSent||0,creek:creek.owner,parent:creek.parent,stores:[site(b).sim.sugar,rose.sim.sugar]})
  assert.equal(rose.owner,'us')
  assert.equal(creek.owner,delay<=20?'wild':'kin')
}
