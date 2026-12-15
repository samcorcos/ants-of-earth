// node tests/empire-report.js [--hours 50] [--sites|--json] results/*.endurance.json
// Read checkpoints while the long simulation continues. Never open .tmp files.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {readFileSync,statSync} from 'node:fs'
import {basename} from 'node:path'
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  hours:{type:'string'},sites:{type:'boolean'},json:{type:'boolean'}
}})
const target=values.hours===undefined?Infinity:Number(values.hours)*3600
assert.ok(target>0&&positionals.length,'Provide at least one .endurance.json checkpoint')
const count=(list,field)=>list.reduce((n,r)=>n+(r[field]||0),0)
const kib=n=>Math.round(n/1024)

function analyze(path){
  const {initial,samples,w,wall}=JSON.parse(readFileSync(path,'utf8'))
  const rows=samples.filter(r=>r.to<=target)
  const last=rows.at(-1)
  assert.ok(last,'No checkpoint early enough in '+path)
  const events=rows.flatMap(r=>r.events)
  const changes=events.filter(e=>/ fell$|Red settled the old entrance|Red trails faded|Red founding party scattered|^Red lost the last worker/.test(e.text))
  const detail=initial.map((first,i)=>{
    const arr=rows.map(r=>r.sites[i]),end=arr.at(-1)
    const delta=k=>(end[k]||0)-(first[k]||0)
    const causes={}
    for(const p of arr)for(const [cause,n] of Object.entries(p.causes||{}))causes[cause]=(causes[cause]||0)+n
    const fallen=events.find(e=>e.id===first.id&&e.text.endsWith(' fell'))
    const changesAtSite=changes.filter(e=>e.id===first.id)
    const fall=fallen?Math.round(fallen.time-(w.tick/30-samples.at(-1).to)):null
    return {
      id:first.id,owner:end.owner,workers:end.workers,min:Math.min(...arr.map(r=>r.minCrew)),brood:end.brood,
      delivered:delta('trips'),fed:delta('fed'),issued:delta('issued'),loss:delta('loss'),aged:delta('age'),
      hunger:causes['sugar exhausted']||0,other:delta('loss')-delta('age')-(causes['sugar exhausted']||0),
      empty:count(arr,'zero'),thin:count(arr,'thin'),hungry:count(arr,'hungry'),crisis:count(arr,'crisis'),
      aid:events.filter(e=>e.id===first.id&&e.text.endsWith(' received six sugar')).length,
      red:changesAtSite.filter(e=>e.text.startsWith('Red settled the old')).length,
      redLost:changesAtSite.filter(e=>e.text.startsWith('Red trails faded')).length,
      generations:delta('generation'),eras:delta('eras'),geneticChange:JSON.stringify(first.genes)!==JSON.stringify(end.genes),
      frames:first.frames+' → '+end.frames,fall,cause:end.cause,protein:end.protein
    }
  })
  const bytes=rows.map(r=>r.bytes).filter(Number.isFinite)
  const label=basename(path).replace('.json.endurance.json','')
  const total=key=>count(detail,key)
  const summary={
    label,hours:last.to/3600,held:detail.filter(d=>d.owner==='us').length,
    workers:total('workers'),issued:total('issued'),fed:total('fed'),lost:total('loss'),
    age:total('aged'),hunger:total('hunger'),other:total('other'),
    thin:total('thin'),empty:total('empty'),aid:total('aid'),red:total('red'),
    generations:total('generations'),genes:detail.filter(d=>d.geneticChange).length,
    startKiB:kib(statSync(path.replace(/\.endurance\.json$/,'')).size),
    peakKiB:kib(Math.max(...bytes)),endKiB:kib(last.bytes)
  }
  return {summary,detail,wallThroughLastSample:wall,changes}
}

const results=positionals.map(analyze)
if(values.json)console.log(JSON.stringify(results,null,2))
else{
  console.table(results.map(x=>x.summary))
  for(const {summary,detail} of results){
    for(const s of detail.filter(d=>d.cause))console.log(summary.label,s.id,s.fall+'s',s.cause)
    if(values.sites){console.log(summary.label);console.table(detail)}
  }
  console.log('Thin and empty are total nest-seconds below seven and at zero sugar. Aid counts six-sugar deliveries. Red counts local returns. Save sizes exclude diagnostics.')
}
