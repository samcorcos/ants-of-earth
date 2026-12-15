// node tests/campaign-run.js fungus --at 430 --save /tmp/earned.json
// node tests/fungus-earned.js /tmp/earned.json
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {advance,visit,site} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {recordHistory} from '../src/history.js'

const checkpoint=readFileSync(process.argv[2],'utf8')
function play(choice){
  const {s:start,realm:w}=JSON.parse(checkpoint)
  site(w).sim=start
  assert.ok(visit(w,'home'))
  const s=site(w).sim,e=s.lineage.economy,before=e.harvest
  assert.ok(e.garden>=3)
  assert.equal(s.lineage.species,'fungus')
  lineageOrder(s,'energy')
  const startBed=()=>assert.match(lineageOrder(s,'bed-start'),/planted/)
  if(choice!=='ordinary'&&choice!=='wait')startBed()
  const dates=[]
  for(let i=1;i<=100*30;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(e.harvest>before+dates.length){
      dates.push(i/30)
      if(choice==='wait'&&dates.length===1)startBed()
    }
    if(i===25*30&&choice==='rescue'){
      const a=s.ants.find(a=>!a.rival&&a.role==='general'&&a.id!==s.player&&!a.load)
      assert.ok(a)
      command(s,{type:'role',id:a.id,role:'nurse'})
    }
    if(i===25*30&&choice==='trim')lineageOrder(s,'bed-trim')
  }
  const result={choice,harvests:dates.map(Math.ceil),leaves:e.garden,sugar:s.sugar,result:e.lastBed}
  console.log(JSON.stringify(result))
  return result
}
const normal=play('ordinary'),deep=play('deep'),wait=play('wait')
const trim=play('trim'),rescue=play('rescue')
assert.ok(normal.harvests[0]<deep.harvests[0])
assert.ok(wait.harvests[2]<deep.harvests[2])
assert.equal(deep.result,'2 crops · 1 leaf lost')
assert.equal(trim.result,'2 crops · 1 leaf lost')
assert.ok(rescue.harvests.length>normal.harvests.length)
assert.equal(rescue.result,'3 crops · 0 leaves lost')
