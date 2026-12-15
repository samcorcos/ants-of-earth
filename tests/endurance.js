// node tests/campaign-run.js trail --save /tmp/night.json
// node tests/endurance.js /tmp/night.json [--hours 10] [--resume]
// node tests/endurance.js /tmp/night.json --report [--hours 2]
// Each .endurance.json checkpoint atomically replaces the previous one. It
// contains the complete realm and every 5 minute sample, so no earlier samples
// disappear after SIGINT. The original player save is never overwritten.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {advance,site} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const {positionals,values}=parseArgs({allowPositionals:true,options:{
  hours:{type:'string',default:'10'},resume:{type:'boolean'},report:{type:'boolean'}
}})
const input=positionals[0]??'/tmp/night.json'
const file=input+'.endurance.json'
const target=Math.round(Number(values.hours)*3600)
assert.ok(Number.isSafeInteger(target)&&target>0,'Use a positive number of hours')
const source=readFileSync(input)
const hash=createHash('sha256').update(source).digest('hex')
function begin(){
  assert.ok(!existsSync(file),'Already sampled this save. Use --resume or --report.')
  const {s,realm:w}=JSON.parse(source)
  site(w).sim=s
  assert.ok(w.won&&w.nodes.length===7&&w.nodes.every(n=>n.owner==='us'&&!n.sim.over),'Start with all seven sites alive after victory')
  return {hash,w,start:w.tick,initial:w.nodes.map(stock),samples:[],wall:0}
}
const state=values.resume||values.report?JSON.parse(readFileSync(file)):begin()
assert.equal(state.hash,hash,'Save changed since the last checkpoint')
const {w,start,initial,samples}=state
const elapsed=()=>Math.round((w.tick-start)/30)
const alive=n=>['us','kin'].includes(n.owner)&&!n.sim.over

function stock(n){
  const s=n.sim
  return {
    id:n.id,owner:n.owner,sugar:s.sugar,protein:s.protein,
    workers:s.ants.filter(a=>!a.rival).length,capacity:s.capacity,brood:s.brood.length,
    rivals:s.ants.filter(a=>a.rival&&!a.visiting).length,rivalSugar:s.rival.sugar,
    trips:s.stats.delivered,loss:s.stats.lost,fed:s.stats.fed,redTrips:s.rival.stats.delivered,
    age:s.ageLosses||0,redAge:s.rival.ageLosses||0,
    webs:s.spider?.built||0,snags:s.spider?.lost||0,habitatLoss:s.ecology?.loss||0
  }
}
function observe(n,r){
  if(!alive(n))return
  const s=n.sim
  r.seconds++
  r.low=Math.min(r.low,s.sugar)
  r.high=Math.max(r.high,s.sugar)
  r.zero+=Number(!s.sugar)
  r.thin+=Number(s.sugar<7)
  r.hungry+=Number(!s.protein&&s.larvae>0)
  r.minCrew=Math.min(r.minCrew,s.ants.filter(a=>!a.rival).length)
  r.webSeconds+=Number(!!s.web)
  r.raidSeconds+=Number(!!s.incursion)
  r.queueSeconds+=Number(!!s.queue?.active)
  r.foodSeconds+=Number(s.foods.some(f=>f.amount&&f.kind==='sugar'))
  for(const a of s.ants){
    if(a.rival)continue
    r.workerSeconds++
    r.idle+=Number(a.task==='idle')
    r.scout+=Number(a.task==='scout')
    r.loaded+=Number(!!a.load)
    r.flee+=Number(a.task==='flee')
  }
}

function sample(seconds){
  const clock=performance.now()
  const rows=w.nodes.map(n=>({seconds:0,low:n.sim.sugar,high:n.sim.sugar,zero:0,thin:0,
    hungry:0,minCrew:n.sim.ants.filter(a=>!a.rival).length,
    workerSeconds:0,idle:0,scout:0,loaded:0,flee:0,webSeconds:0,raidSeconds:0,queueSeconds:0,foodSeconds:0}))
  const events=[]
  let last=w.log.at(-1)
  const from=elapsed()
  for(let t=0;t<seconds&&w.nodes.some(alive);t++){
    for(let i=0;i<30;i++){
      const s=site(w).sim
      step(s,1/30)
      recordHistory(s)
      advance(w,1/30)
    }
    if(w.log.at(-1)!==last){
      events.push(...w.log.slice(w.log.indexOf(last)+1))
      last=w.log.at(-1)
    }
    w.nodes.forEach((n,i)=>observe(n,rows[i]))
  }
  const sites=w.nodes.map((n,i)=>({...stock(n),...rows[i]}))
  samples.push({from,to:elapsed(),sites,events})
  state.wall+=(performance.now()-clock)/1000
  writeFileSync(file+'.tmp',JSON.stringify(state))
  renameSync(file+'.tmp',file)
  const sugar=sites.map(n=>n.owner==='us'?n.sugar:n.owner).join(' ')
  console.log(elapsed()+'s', 'sugar',sugar,'events',events.length,'wall',Math.round(state.wall)+'s')
}

function report(to){
  const chosen=samples.filter(row=>row.to<=to)
  if(!chosen.length)return
  const last=chosen.at(-1),events=chosen.flatMap(c=>c.events)
  console.log('seed',w.seed,w.species,'campaign',w.finale?.title,'elapsed',last.to+'s','seconds per sample ≤ 300')
  console.table(initial.map((first,i)=>{
    const windows=chosen.map(c=>c.sites[i])
    const end=windows.at(-1)
    const sum=key=>windows.reduce((a,b)=>a+(b[key]??0),0)
    const pct=key=>Math.round(sum(key)*1000/Math.max(1,sum('workerSeconds')))/10
    const logs=events.filter(e=>e.id===first.id)
    return {site:first.id,owner:end.owner,crew:first.workers+'→'+end.workers,
      lost:end.loss-first.loss,fed:end.fed-first.fed,'idle%':pct('idle'),'scout%':pct('scout'),'load%':pct('loaded'),
      trips:end.trips-first.trips,'min/end':Math.min(...windows.map(n=>n.low))+'/'+end.sugar,
      'empty s':sum('zero'),'low s':sum('thin'),protein:end.protein,
      raids:logs.filter(e=>e.text.startsWith('Red at ')).length,
      stolen:logs.reduce((v,e)=>v+Number(e.text.match(/^Red took (\d+)/)?.[1]||0),0),
      webs:end.webs-first.webs,snags:end.snags-first.snags,red:first.rivals+'→'+end.rivals,
      redTrips:end.redTrips-first.redTrips,
      ...(end.age===undefined?{}:{age:end.age-(first.age||0),redAge:end.redAge-(first.redAge||0),
        'larva wait s':sum('hungry'),minCrew:Math.min(...windows.map(n=>n.minCrew??n.workers))})}
  }))
  console.log('Idle, scouting and laden percentages use worker-seconds sampled at 1 Hz. Low means under seven sugar.')
  console.log('Ownership events',events.filter(e=>/fell|settled|took in|rejoined/.test(e.text)))
}
if(!values.report){
  console.log('checkpoint',file,'seed',w.seed,'initial sugar',initial.map(n=>n.sugar).join(' '))
  while(elapsed()<target&&w.nodes.some(alive)){
    sample(Math.min(300,target-elapsed()))
    if(elapsed()%7200===0&&elapsed()<target)report(elapsed())
  }
}
report(target)
