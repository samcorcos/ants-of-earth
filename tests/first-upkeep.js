// node tests/first-upkeep.js DIR after release-opportunity.js.
// Compare the first actual upkeep charge after a locally selected birth.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site} from '../src/campaign.js'
import {residentClimate} from '../src/adaptation.js'
import {cost} from '../src/lineage.js'
import {biasOf} from '../src/worker-traits.js'
import {frameLoad} from '../src/descent.js'
import {workerSeconds} from '../src/economy.js'
import {inspectorHTML} from '../src/roles.js'
import {restore,run} from './cultivar-run.js'

function firstBill(side){
  const w=restore(readFileSync(join(process.argv[2],'first-'+side+'-worker.json')))
  const n=site(w),s=n.sim,first=residentClimate(s).family
  const a=s.ants.find(b=>b.number===first.number&&!b.rival)
  const climate=cost(biasOf(s,a),n.id),away=cost(biasOf(s,a),'desert')
  const frame=a.career.frame,total=climate+Math.round(100*frameLoad(frame.size))
  const label=(total>0?'+':'')+total+'%'
  assert.ok(inspectorHTML(s,a,()=>'',()=>'').includes('sugar use with body size '+label))
  const start={tick:w.tick,first,frame,sugar:s.sugar,protein:s.protein,brood:s.brood.length,stats:{...s.stats}}
  const samples=[]
  for(let t=1;t<=30*35;t++){
    const owed=s.energy
    run(w,1/30)
    samples.push({sugar:s.sugar,loads:s.stats.delivered})
    if(owed-s.energy>workerSeconds/2){
      console.log(side,JSON.stringify({first,frame,climate,away,total,paid:t}))
      return {start,climate,away,paid:t,samples}
    }
  }
  assert.fail('No upkeep charge')
}

const wet=firstBill('canopy'),dry=firstBill('dune')
assert.deepEqual(wet.start,dry.start)
assert.ok(wet.climate<dry.climate&&wet.away>dry.away)
assert.ok(wet.paid>dry.paid)
assert.deepEqual(wet.samples.slice(0,dry.paid-1),dry.samples.slice(0,-1))
const a=wet.samples[dry.paid-1],b=dry.samples.at(-1)
assert.equal(a.loads,b.loads)
assert.equal(a.sugar,b.sugar+1)
console.log('At tick',dry.paid,a,b,'delay',wet.paid-dry.paid,'ticks')
