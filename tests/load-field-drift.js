// node tests/load-field-drift.js /path/to/earlier/server 42 93 507
// Offline reference policies run in disposable copies of the same rules.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'

const [old,...seeds]=process.argv.slice(2)
assert.ok(old&&seeds.length>0)
const here=new URL('../server/',import.meta.url)
const root=mkdtempSync(join(tmpdir(),'aoe-field-'))
const digest=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
function reference(name,condition){
  const path=join(root,name)
  mkdirSync(path)
  for(const f of readdirSync(here))if(f.endsWith('.js'))copyFileSync(new URL(f,here),join(path,f))
  writeFileSync(join(path,'package.json'),'{"type":"module"}')
  const file=join(path,'field.js')
  const text=readFileSync(file,'utf8')
  const rule='return sites.some(resident)||n.links.some(resident)'
  assert.equal(text.split(rule).length,2)
  // These historical controls only decide at harvest. In particular the
  // shared-only control never launched a worker at a mid-cycle landing.
  const begin='export function contest(w,landing){'
  assert.equal(text.split(begin).length,2)
  writeFileSync(file,text.replace(rule,'return '+condition).replace(begin,begin+'\n  if(landing)return'))
  return import(pathToFileURL(join(path,'region.js')))
}
const distance=(a,b,key)=>a.reduce((sum,x,i)=>sum+Math.abs((x[key]??0)-(b[i][key]??0)),0)
function measure(w,ref){
  const patches=[w.field,w.shore,...Object.values(w.grounds??{})].filter(Boolean)
  return {
    away:patches.reduce((total,f)=>total+f.workers.filter(a=>a?.away).length,0),
    ownership:w.nodes.filter((n,i)=>n.owner!==ref.nodes[i].owner).length,
    guards:distance(w.nodes,ref.nodes,'guard'),stock:distance(w.players,ref.players,'stock'),
    sites:w.nodes.filter(n=>n.owner).length,bytes:Buffer.byteLength(JSON.stringify(w))
  }
}
function founder(api,w,to){
  const p=api.register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])api.apply(w,p,{type:'yard',action})
  api.apply(w,p,{type:'found',to})
  return p.id
}
function arrival(api,seed,t){
  let w=api.createRegion(seed)
  const until=at=>api.advance(w,at-w.tick)
  until(t)
  const id=founder(api,w,9)
  const field=()=>api.snapshot(w,w.players[id-1],'home').grounds.find(f=>f.sites.includes(9))
  const steer=q=>api.apply(w,w.players[id-1],{type:'forage',to:9,ground:field().id,action:'move',x:q.x,y:q.y})
  until(17)
  const f=field(),i=f.sites.indexOf(9)
  if(f.steps[i]){
    steer(f.steps[i])
    until(field().workers[i].leg.end)
  }
  steer(f.crops[0])
  const cold=api.migrate(JSON.parse(JSON.stringify(w)))
  api.advance(cold,42-w.tick)
  until(42)
  assert.equal(digest(cold),digest(w))
  const worker=field().workers[i]
  return [Number(!!f.workers[0]?.away),worker?.earned??0,field().crops[0].ready]
}
function raid(api,t){
  const w=api.createRegion(42),id=founder(api,w,5),p=w.players[id-1]
  const order=c=>api.apply(w,p,c)
  order({type:'policy',policy:'harvest'})
  order({type:'carrier',action:'leave',to:5,road:'root'})
  order({type:'carrier',action:'return',to:5,road:'root'})
  order({type:'forage',action:'move',to:5,x:140,y:85})
  if(t){
    api.advance(w,t)
    founder(api,w,9)
  }
  api.advance(w,17-w.tick)
  const gate=()=>api.snapshot(w,p,'home').nodes.find(n=>n.id===1)
  const exposed=gate().guard
  order({type:'raid',from:5,to:1})
  api.advance(w,4)
  order({type:'claim',from:5,to:1})
  api.advance(w,12)
  return [exposed,gate().owner,gate().guard]
}
function replay(api,seed){
  const w=api.createRegion(seed)
  const samples=[],t0=performance.now(),usage=process.cpuUsage()
  for(const t of [15,60,180,600,1800]){
    api.advance(w,t-w.tick)
    samples.push(JSON.parse(JSON.stringify(w)))
  }
  const cpu=process.cpuUsage(usage),wall=Math.round(performance.now()-t0)
  const stamp=digest(w)
  const one=api.createRegion(seed)
  api.advance(one,w.tick)
  assert.equal(digest(one),stamp)
  const resumed=api.migrate(structuredClone(samples[0]))
  api.advance(resumed,w.tick-resumed.tick)
  assert.equal(digest(resumed),stamp)
  return {samples,wall,cpu:Math.round((cpu.user+cpu.system)/1000),hash:stamp.slice(0,16),
    early:arrival(api,seed,13),late:arrival(api,seed,16)}
}
try{
  const models={
    full:await reference('full','true'),
    rivals:await reference('rivals','n.links.some(resident)||sites.some(id=>w.nodes[id-1].owner&&w.nodes[id-1].owner!==n.owner)'),
    previous:await import(pathToFileURL(resolve(old,'region.js'))),
    current:await import(new URL('region.js',here))
  }
  // A crop-only activation would allow the second founder's timing to
  // determine which colony takes the first founder's adjacent gate.
  const sharedOnly=await reference('sharedOnly','sites.some(resident)')
  for(const [name,api] of Object.entries({...models,sharedOnly})){
    const result=[null,13,16].map(t=>raid(api,t))
    console.log(JSON.stringify({name,raid:result}))
    const win=[6,33,1],lose=[7,1,0]
    assert.deepEqual(result,name==='previous'?[lose,lose,lose]:name==='sharedOnly'?[lose,win,lose]:[win,win,win])
  }
  for(const value of seeds){
    const seed=Number(value)
    assert.ok(Number.isInteger(seed))
    let ref,baseline
    for(const [name,api] of Object.entries(models)){
      const {samples,...other}=replay(api,seed)
      ref??=samples
      if(name==='previous')baseline=samples
      if(name==='current')assert.deepEqual(samples,baseline)
      const rows=samples.map((w,i)=>({t:w.tick,...measure(w,ref[i])}))
      console.log(JSON.stringify({name,seed,...other,rows}))
    }
  }
}finally{
  rmSync(root,{recursive:true})
}
