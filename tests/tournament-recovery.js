// node tests/tournament-recovery.js /tmp/trial-oak-7961-fan-20m.json
// Replay a playable save as restored by the client. One visible Atlas
// action is the only difference between continuations.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {advance,site,order,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {step} from '../src/sim.js'

for(const file of process.argv.slice(2)){
  const input=readFileSync(file)
  for(const action of ['none','reserve','plan']){
    const {realm:w,s}=JSON.parse(input)
    assert.ok(w.active==='home'&&!s.over&&w.tick<1800*30)
    site(w).sim=s
    if(action==='plan'&&s.rooms>=2)continue
    if(action!=='none')order(w,action,'home')
    let minimum=Infinity,empty=0
    while(!s.over&&w.tick<1800*30){
      step(s)
      recordHistory(s)
      if(s.history.wasHot&&s.time>=1200)minimum=Math.min(minimum,s.sugar)
      if(!s.sugar)empty++
      advance(w,1/30)
    }
    console.log(JSON.stringify({file,action,won:s.history.won,minimum,empty:Math.round(empty/30),
      setback:s.history.firsts.setback?.text,rooms:s.rooms,workers:workers(s),sugar:s.sugar,
      ...s.stats,red:s.rival.stats.delivered}))
  }
}
