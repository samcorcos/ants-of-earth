// Report on ordinary tests/endurance.js checkpoints. Campaign logs associate
// severe weather with its exposed basin. A Red return elsewhere is unrelated.
// node tests/red-reserve-report.js [--hours 10] [--events] /tmp/.../*.endurance.json
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {readFileSync} from 'node:fs'
import {basename,dirname} from 'node:path'

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  hours:{type:'string'},events:{type:'boolean'}
}})
const until=values.hours===undefined?Infinity:3600*Number(values.hours)
assert.ok(positionals.length&&until>0,'Pass one or more checkpoint paths and an optional positive duration')
const total=(list,measure)=>list.reduce((value,item)=>value+measure(item),0)

function analyze(path){
  const {samples,initial,start}=JSON.parse(readFileSync(path))
  const rows=samples.filter(r=>r.to<=until)
  const end=rows.at(-1)
  assert.ok(end,'No samples before requested time')
  const to=start/30+end.to
  const logs=rows.flatMap(r=>r.events)
  const rises=logs.filter(e=>e.text.startsWith('Regional ')&&e.time+1080<=to+.01)
  const falls=logs.filter(e=>e.text.startsWith('Red trails faded'))
  const returns=logs.filter(e=>e.text.startsWith('Red settled the old entrance'))
  const joined=[]
  for(const storm of rises){
    const i=initial.findIndex(n=>n.id===storm.id)
    assert.ok(i>=0)
    const peak=storm.time+360
    const previous=rows.findLast(row=>row.to+start/30<=peak)
    const red=(previous?.sites||initial)[i]
    const fall=falls.find(e=>e.id===storm.id&&e.time>=storm.time&&e.time<storm.time+1080)
    const back=fall&&returns.find(e=>e.id===storm.id&&e.time>fall.time)
    const lostPlayer=logs.some(e=>e.id===storm.id&&e.text.endsWith(' fell')&&e.time<=storm.time+1080)
    if(lostPlayer)continue
    joined.push({site:storm.id,at:Math.round(storm.time-start/30),residents:red.rivals,stock:red.rivalSugar,
      lostAt:fall?Math.round(fall.time-storm.time):null,returnIn:back?Math.round(back.time-fall.time):null})
  }
  const label=basename(dirname(path))+'/'+basename(path,'.json.endurance.json')
  const sum=k=>total(end.sites,(s)=>s[k])-total(initial,s=>s[k])
  const summary={label,hours:end.to/3600,
    sites:end.sites.filter(s=>s.owner==='us').length,workers:total(end.sites,s=>s.workers),
    empty:total(rows,r=>total(r.sites,s=>s.zero)),
    hunger:total(rows,r=>total(r.sites,s=>s.causes['sugar exhausted']||0)),
    storms:joined.length,localLoss:joined.filter(j=>j.lostAt!=null).length,
    returned:joined.filter(j=>j.returnIn!=null).length,
    loads:sum('trips'),redLoads:sum('redTrips')}
  return {summary,joined}
}

const reports=positionals.map(analyze)
console.table(reports.map(r=>r.summary))
if(values.events)for(const {summary,joined} of reports){
  console.log(summary.label,'Stock and resident counts are the last sample before peak.')
  console.table(joined)
}
