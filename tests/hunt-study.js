// node tests/hunt-study.js earned-save.json home circuit 10
// Compare site economies without raids, migrant workers or cargo from other
// colonies. Local Red workers, weather, aging, habitat and competition run.
// The same file runs on a pre-hunting build for a historical control.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {step} from '../src/sim.js'
import {tickHabitat} from '../src/ecology.js'
import {traits} from '../src/lineage.js'
import {seasonStep} from '../src/seasons-long.js'

const [file,id,choice,limit='10']=process.argv.slice(2)
const seconds=Math.round(Number(limit)*3600)
assert.ok(file&&id&&['circuit','harvest','baseline'].includes(choice)&&Number.isSafeInteger(seconds)&&seconds>0,
  'Pass an earned campaign save, site ID, circuit|harvest|baseline and optional positive hour count')
const {realm:w,s:active}=JSON.parse(readFileSync(file))
const n=w.nodes.find(n=>n.id===id)
assert.ok(n?.owner==='us','Choose one of your living sites')
const s=n.sim??active
assert.ok(s&&!s.over)
n.sim=s
w.nodes=[n]
delete s.pledge
delete s.queue

const beginFed=s.stats.fed,beginLost=s.stats.lost,beginRed=s.rival.stats.fed
const cohorts=new Map()
let total=0,idle=0,scout=0,protein=0,waiting=0,dry=0,min=Infinity,checks=0,grown=0,failed=0

for(let t=1;t<=seconds&&!s.over;t++){
  if(s.hunt){
    assert.notEqual(choice,'baseline','Run baseline only on the older source tree')
    s.hunt.strategy=choice
  }
  for(let i=0;i<30;i++){
    step(s)
    traits(s,1/30)
    if(id!=='home')tickHabitat(s,1/30)
  }
  // Count observed increases in an existing clutch and record failures.
  for(const f of s.foods){
    if(f.clutch)cohorts.set(f.id,f.amount)
    else if(cohorts.has(f.id)){
      if(f.amount>cohorts.get(f.id))grown++
      else failed++
      cohorts.delete(f.id)
    }
  }
  w.time++
  seasonStep(w,()=>{})
  const ours=s.ants.filter(a=>!a.rival)
  min=Math.min(min,ours.length)
  total+=ours.length
  for(const a of ours){
    idle+=a.task==='idle'
    scout+=a.task==='scout'
    checks+=a.reason?.startsWith('Checking ')&&a.reason.includes('brought prey')?1:0
    protein+=a.load==='protein'||a.task==='feed'||a.task==='forage'&&s.foods[a.source]?.kind==='protein'
  }
  waiting+=s.protein===0&&s.larvae>0
  dry+=s.sugar===0
  if(t%1800===0||t===seconds||s.over){
    const pct=k=>Math.round(k/Math.max(1,total)*1000)/10
    console.log(JSON.stringify({species:w.species,seed:w.seed,id,choice,hours:t/3600,alive:ours.length,
      red:s.ants.length-ours.length,min,stock:s.protein,fed:s.stats.fed-beginFed,lost:s.stats.lost-beginLost,
      redFed:s.rival.stats.fed-beginRed,waiting,dry,idle:pct(idle),scout:pct(scout),protein:pct(protein),
      checkPct:pct(checks),checks:s.hunt?.visits||0,grown,failed}))
  }
}
