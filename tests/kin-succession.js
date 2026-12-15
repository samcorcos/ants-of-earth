// node tests/kin-succession.js /tmp/kin-growth18-7200.json 3 /tmp/pantry
// Compare the same daughter on two flights. Do not change worker orders.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {site,advance} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {successors,queenOrder} from '../src/queens.js'
import {invitations,pedigree} from '../src/kin-males.js'

const [path,hours='3',prefix]=process.argv.slice(2)
const raw=readFileSync(path)
for(const choice of ['neighbor','valley']){
  const {realm:w,s}=JSON.parse(raw)
  const n=site(w)
  n.sim=s
  const valley=successors(s)[2]
  const offer=invitations(w,n,valley)[0]
  assert.ok(offer,'No neighboring male available')
  const option=choice==='neighbor'?offer:valley
  const before={...s.stats}
  const donor=offer.donor.sim
  const initial=new Set(s.ants.map(a=>a.number))
  const births=[]
  const seen=new Set()
  const old=s.brood.length
  const start=w.tick
  const result=queenOrder(w,String(option.i))
  assert.equal(s.replacedAt,s.stats.fed)
  console.log(choice,result,pedigree(s.lineage.family),old,'prior brood')
  const family=s.lineage.family
  assert.deepEqual(family.queen,valley.candidate.family.queen)
  let small=0,large=0,known=0,older=0
  const until=start+Number(hours)*3600*30
  while(w.tick<until&&!s.over){
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
    if(w.tick%30)continue
    for(const a of s.ants){
      if(a.rival||a.visiting||initial.has(a.number)||seen.has(a.number))continue
      seen.add(a.number)
      if(a.career.inherited){older++;continue}
      const {genes,size}=a.career.frame
      assert.equal(genes[1],family.sires[0])
      if(size===1)large++
      if(size===-1)small++
      known++
      if(births.length<6)births.push([a.number,Math.floor((w.tick-start)/30),genes,size])
    }
    if((w.tick-start)%108000===0)console.log(JSON.stringify({choice,hour:(w.tick-start)/108000,
      older,small,large,known,sugar:s.sugar,protein:s.protein,alive:s.ants.filter(a=>!a.rival).length,
      deliveries:s.stats.delivered-before.delivered,losses:s.stats.lost-before.lost,
      meals:s.stats.fed-before.fed,donorFed:donor.stats.fed,donorLost:donor.over,births}))
  }
  if(prefix){
    delete n.sim
    writeFileSync(prefix+'-'+choice+'.json',JSON.stringify({realm:w,s,muted:true,scents:true}))
  }
}
