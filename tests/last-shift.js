// Use the -before save from tests/brood-clock.js on the 75,900 second
// checkpoint of the Rose Garden shortage in research/empire.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {advance,order,site,visit,workers} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {lastShift} from '../src/last-shift.js'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
const path='src/turns/rose.json.gz'
if(process.argv[2]){
  const data=JSON.parse(readFileSync(process.argv[2])),w=data.realm
  site(w).sim=data.s
  assert.ok(visit(w,'garden'))
  data.s=site(w).sim
  delete site(w).sim
  writeFileSync(path,gzipSync(JSON.stringify(data),{level:9}))
}
for(const mode of ['rescue','migration','protein','wait']){
  const {realm:w,s}=JSON.parse(gunzipSync(readFileSync(path)))
  site(w).sim=s
  const n=site(w)
  assert.equal(n.id,'garden')
  if(mode==='protein'||mode==='rescue')console.log(order(w,'feedBrood','garden','home'))
  const dig=mode==='migration'||mode==='rescue'
  assert.match(lastShift(w,n,true).actions,/digRoom/)
  if(dig)command(s,{type:'dig'})
  let sent=false,t=0
  for(;t<360&&n.owner==='us';t++){
    if(!sent&&dig){
      const choice=lastShift(w,n,true)?.actions.match(/lastShift:garden:(\w+):(\d+)/)
      if(choice){
        const [,from,id]=choice
        console.log(t,order(w,'lastShift','garden',{from,id:Number(id)}))
        assert.ok(s.incoming)
        sent=true
      }
    }
    for(let j=0;j<30;j++){
      const h=site(w).sim
      step(h);recordHistory(h);advance(w,1/30)
    }
  }
  console.log(mode,t,n.owner,workers(s),s.sugar,s.protein,s.larvae,s.pupae)
}
