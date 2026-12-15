// node tests/tournament-report.js /tmp/oak.ndjson [/tmp/oak-rest.ndjson]
// Put only matched batches from one scenario, one ruleset and one build together.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const worlds=new Map(),batches=[]
for(const file of process.argv.slice(2)){
  const lines=readFileSync(file,'utf8').split('\n')
  let last
  for(const line of lines){
    if(!line)continue
    const run=JSON.parse(line)
    last=run
    if(!worlds.has(run.seed))worlds.set(run.seed,{...run,results:{}})
    const saved=worlds.get(run.seed)
    assert.equal(saved.opening,run.opening,'Mismatched opening at seed '+run.seed)
    assert.ok(Boolean(run.plan)===Boolean(saved.plan)&&Boolean(run.reserve)===Boolean(saved.reserve),
      'Do not combine different standing orders under a single policy')
    for(const r of run.results){
      assert.ok(!saved.results[r.policy],'Duplicate trial '+run.seed+' '+r.policy)
      saved.results[r.policy]=r
    }
  }
  if(last)batches.push({file,cpuSeconds:last.cpu/1000,elapsedSeconds:last.wall/1000})
}
const rows=[...worlds.values()]
assert.ok(rows.length,'Supply at least one completed trial')
assert.equal(new Set(rows.map(r=>r.mode)).size,1)
const runs=rows.flatMap(r=>Object.values(r.results))
const sum=(a,k)=>a.reduce((n,r)=>n+Number(r[k]),0)
const mean=(a,k)=>+(sum(a,k)/a.length).toFixed(2)
const range=(a,k)=>{
  const x=a.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
  return x.length?[x[0],x[Math.floor(x.length/2)],x.at(-1)]:null
}
const count=(a,p)=>a.filter(p).length
const rates=a=>({n:a.length,wins:sum(a,'won'),lost:sum(a,'lost'),emptyAtEnd:count(a,r=>!r.sugar)})
const summary={mode:rows[0].mode,worlds:rows.length,runs:runs.length,distinctLayouts:new Set(rows.map(r=>r.layout)).size,
  opening:{stock:range(rows,'stock'),earlyDeliveries:count(rows,r=>r.store!=null&&r.store<=120),
    workers:range(rows,'workers'),sugar:range(rows,'sugar'),sawRed:count(rows,r=>r.contact!=null),
    redLoads:range(rows,'red'),twoRooms:count(rows,r=>r.rooms===2)},
  policies:{},matched:{},batches}
for(const policy of new Set(runs.map(r=>r.policy))){
  const a=runs.filter(r=>r.policy===policy)
  summary.policies[policy]={n:a.length,assigned:count(a,r=>r.assigned!=null),wins:sum(a,'won'),extinctions:sum(a,'over'),
    dry:count(a,r=>r.empty>0),meanEmpty:mean(a,'empty'),meanLost:mean(a,'lost'),
    emptyAtEnd:count(a,r=>!r.sugar),wonEmpty:count(a,r=>r.won&&!r.sugar),deliveries:range(a,'delivered'),
    contacts:count(a,r=>r.contact!=null),contact:range(a,'contact'),redLoads:range(a,'red'),
    redLost:sum(a,'redLost'),sugar:range(a,'sugar'),workers:range(a,'workers')}
  if(policy==='adapt')continue
  const paired=rows.filter(r=>r.results[policy]?.assigned!=null&&r.results.adapt?.assigned!=null)
  if(!paired.length)continue
  const wins=paired.filter(({results:r})=>r.adapt.won&&!r[policy].won)
  const defeats=paired.filter(({results:r})=>!r.adapt.won&&r[policy].won)
  const swing=({results:r})=>Math.abs(r.adapt.empty-r[policy].empty)
  const examples=a=>a.sort((x,y)=>swing(y)-swing(x)).slice(0,3).map(r=>r.seed)
  summary.matched[policy]={n:paired.length,adaptOnly:wins.length,fixedOnly:defeats.length,
    both:count(paired,({results:r})=>r.adapt.won&&r[policy].won),neither:count(paired,({results:r})=>!r.adapt.won&&!r[policy].won),
    winnerHadLessSugar:count(wins,({results:r})=>r.adapt.sugar<r[policy].sugar)+count(defeats,({results:r})=>r.adapt.sugar>r[policy].sugar),
    winnerHadFewerDeliveries:count(wins,({results:r})=>r.adapt.delivered<r[policy].delivered)+count(defeats,({results:r})=>r.adapt.delivered>r[policy].delivered),
    adaptExamples:examples(wins),fixedExamples:examples(defeats)}
}
// Compare only pre-decision strata. These descriptive associations reflect
// starting conditions as well as policy, and should not be read causally.
summary.atNineMinutes={}
for(const [id,match] of Object.entries({sawRed:r=>r.contact!=null,noRed:r=>r.contact==null,
  oneRoom:r=>r.rooms===1,twoRooms:r=>r.rooms===2})){
  const bucket=rows.filter(match)
  summary.atNineMinutes[id]=rates(bucket.flatMap(r=>Object.values(r.results)))
}
console.log(JSON.stringify(summary,null,2))
