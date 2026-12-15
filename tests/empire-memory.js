// node tests/empire-memory.js results/*.endurance.json
// node tests/empire-memory.js --watch results > /tmp/empire-sizes.jsonl
// node tests/empire-memory.js --summarize /tmp/empire-sizes.jsonl
// Measure only ordinary save fields. Long test telemetry is stored separately.
import {readdirSync,readFileSync,watch} from 'node:fs'
import {basename,join} from 'node:path'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'

const {values,positionals}=parseArgs({allowPositionals:true,options:{watch:{type:'string'},summarize:{type:'string'}}})
const size=v=>v==null?0:Buffer.byteLength(JSON.stringify(v))
const checkpoint='.json.endurance.json'
function measure(path){
  const {samples,w}=JSON.parse(readFileSync(path))
  const last=samples.at(-1)
  assert.ok(last?.bytes,'Run with current tests/endurance.js to measure client saves')
  const parts={ants:0,history:0,events:0,ecology:0,traces:0,terrain:0,pheromones:0,lines:0,red:0}
  const stale={inbound:0,runs:0,recruitment:0,staff:0,party:0,leader:0,escort:0,pair:0}
  let active=0,held=0
  for(const n of w.nodes){
    const s=n.sim
    parts.ants+=size(s.ants)
    parts.history+=size(s.history)
    parts.events+=size(s.events)
    parts.ecology+=size(s.ecology)
    parts.traces+=size(s.traceRuns)+size(n.memories)
    parts.terrain+=size(s.foods)+size(s.obstacles)
    parts.pheromones+=size(s.trails)+size(s.recruit)
    parts.lines+=size(s.lineage)
    parts.red+=size(n.redNest)+size(s.rival)
    if(!['kin','us'].includes(n.owner)||s.over)continue
    held++
    active+=s.ants.length
    const ids=new Set(s.ants.map(a=>a.id))
    const missing=id=>id!=null&&!ids.has(Number(id))
    const orphans=map=>Object.keys(map||{}).filter(missing).length
    stale.inbound+=orphans(s.ecology?.inbound)
    stale.runs+=orphans(s.traceRuns)
    stale.recruitment+=orphans(s.recruit?.memory)
    stale.staff+=Number(missing(s.ecology?.staff))
    stale.party+=s.group?.members.filter(m=>missing(m.id)).length||0
    stale.leader+=Number(missing(s.player))
    stale.escort+=s.ants.filter(a=>a.task==='escort'&&missing(a.escortId)).length
    stale.pair+=s.ants.filter(a=>a.task==='forage'&&missing(a.raidMate)).length
  }
  const rest=last.bytes-Object.values(parts).reduce((a,b)=>a+b,0)
  return {label:basename(path,checkpoint),hours:last.to/3600,held,active,bytes:last.bytes,...parts,rest,...stale}
}
function summarize(path){
  // A resumed watcher records the last checkpoint a second time.
  const profiles=new Map()
  for(const line of readFileSync(path,'utf8').split('\n').filter(Boolean)){
    const point=JSON.parse(line)
    if(!profiles.has(point.label))profiles.set(point.label,new Map())
    profiles.get(point.label).set(point.hours,point)
  }
  const kib=value=>Math.round(value/1024)
  console.table([...profiles].sort(([a],[b])=>a.localeCompare(b)).map(([label,points])=>{
    const rows=[...points.values()].sort((a,b)=>a.hours-b.hours)
    const first=rows[0],last=rows.at(-1)
    const series=field=>rows.map(r=>r[field])
    const range=field=>kib(Math.min(...series(field)))+'–'+kib(Math.max(...series(field)))
    const orphaned=['runs','recruitment','staff','party','leader','escort','pair']
      .filter(k=>rows.some(r=>r[k])).map(k=>k+' '+Math.max(...series(k))).join(', ')
    return {label,from:first.hours,to:last.hours,n:rows.length,saveKiB:range('bytes'),
      antsKiB:range('ants'),historyKiB:range('history'),pheromonesKiB:range('pheromones'),
      ecologyBytes:first.ecology+' → '+last.ecology,inbound:first.inbound+' → '+last.inbound,
      otherStaleMax:orphaned||'none'}
  }))
}
if(values.summarize){
  summarize(values.summarize)
}else if(values.watch){
  const inspect=name=>{
    if(name?.endsWith(checkpoint))console.log(JSON.stringify(measure(join(values.watch,name))))
  }
  watch(values.watch,(event,name)=>{if(event==='rename')inspect(name)})
  for(const name of readdirSync(values.watch))inspect(name)
}else{
  assert.ok(positionals.length,'Pass checkpoint paths or --watch directory')
  console.table(positionals.map(measure))
}
