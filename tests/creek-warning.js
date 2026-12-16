// From the repository root, after a build:
// node tests/campaign-run.js trail --seed 42 --legacy-start --at 1632 --save /tmp/creek.json
// node tests/creek-warning.js /tmp/creek.json
// python3 tests/red-region-alert.py --save /tmp/creek.json
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {visit,site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {sightingGoal} from '../src/red-watch.js'
import {pack,restore,tick} from './relay-yard.js'

const snapshot=readFileSync(process.argv[2],'utf8')
const start=restore(snapshot)
assert.equal(Math.round(start.time),3270)
assert.ok(visit(start,'creek'))
const yard=site(start).sim
assert.match(sightingGoal(yard)[1],/Worker 05 is heading there/)
assert.equal(yard.redWatch.patch,'Plum #9')
const worker=yard.ants.find(a=>!a.rival&&a.number===5).id

function play(plan,reload){
  let w=restore(pack(start))
  const s=site(w).sim
  if(plan==='repeat'){
    command(s,{type:'switch',id:worker})
    const {x,y}=s.foods[10]
    command(s,{type:'move',x,y,scentId:10,repeat:true})
  }else if(plan!=='balance')command(s,{type:'assign',id:plan-1})
  let sight,raid,crew=[]
  for(let frame=1;frame<=95*30;frame++){
    tick(w)
    // Reload before the first follow-up and again during the first raid.
    if(reload&&(frame===60||frame===960))w=restore(pack(w))
    if(frame%6)continue
    if(!sight&&site(w).sim.redWatch?.repeat)sight=Math.round(frame/30)
    const t=w.trips.find(t=>t.kind==='theft'&&t.local&&t.to==='creek')
    if(t&&!raid){
      raid=Math.round(frame/30)
      crew=t.redTeam.map(a=>a.number)
    }
  }
  const end=site(w).sim
  return [sight,raid,crew,end.stats.delivered,end.sugar,end.stats.lost]
}

for(const [plan,expected] of [
  ['balance',[4,26,[1,4,6],71,29,0]],
  ['repeat',[20,38,[2,3,4],71,29,0]],
  [11,[undefined,undefined,[],78,43,0]],
  [13,[65,74,[2,3,6],74,35,0]]
]){
  const result=play(plan,false)
  console.log(plan,...result)
  assert.deepEqual(result,expected)
  assert.deepEqual(play(plan,true),result)
}
