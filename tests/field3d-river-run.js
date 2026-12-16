// Continue three ordinary trips from the same earned campaign. Preserve
// actual mid-stride saves so a renderer comparison never steers the worker.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {load,dump} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {deck,ledge} from '../src/sunrise.js'
import {play} from './shoreline-run.js'

const dir=process.argv[2]
for(const [name,age,delay] of [['low',2,0],['rise',2,25],['flood',68,0],['cut',68,0]]){
  const {s,realm:w}=load(readFileSync(join(dir,'pick-'+age+'.json'),'utf8'))
  const n=site(w),a=s.ants.find(a=>a.id===s.player)
  n.sim=s
  function keep(key){
    const realm={...w,nodes:w.nodes.map(q=>q===n?{...n,sim:undefined}:q)}
    writeFileSync(join(dir,'lens-'+key+'.json'),dump({s,realm,muted:true}))
    console.log(key,s.ecology.phase,s.time.toFixed(2),a.x.toFixed(1),a.y.toFixed(1))
  }
  if(delay){
    command(s,{type:'cancel'})
    play(w,delay)
  }
  command(s,{type:'trail',id:12,points:name==='cut'?[]:deck})
  command(s,{type:'food',id:12})
  assert.ok(play(w,60,()=>!!a.load))
  if(name==='cut'){
    assert.ok(play(w,10,()=>a.x<=2170))
    keep('cut')
  }else{
    assert.ok(play(w,10,()=>ledge(a)))
    if(name==='flood')keep('ramp')
    assert.ok(play(w,10,()=>a.y<=1115))
    assert.equal(s.ecology.phase,{low:'Low water',rise:'Water rising',flood:'Flood'}[name])
    keep(name)
  }
  assert.ok(play(w,60,()=>n.memories?.length))
  assert.equal(n.memories[0].fate,name==='cut'?'Sunrise flood · load lost':'Delivered')
}

// Compare the two points from the north-locked view with the unmodified
// path. The browser script reaches these points with physical mouse clicks.
for(const key of ['low','rise','flood'])for(const choice of ['keep','near','far']){
  const {s,realm:w}=load(readFileSync(join(dir,'lens-'+key+'.json'),'utf8'))
  const n=site(w),a=s.ants.find(a=>a.id===s.player)
  n.sim=s
  const start=w.time,plan=JSON.stringify(s.foods[12].planned)
  if(choice!=='keep'){
    const q=choice==='near'?{x:2323,y:1095}:{x:2339,y:953}
    assert.ok(ledge(q))
    command(s,{type:'bend',...q})
    assert.equal(JSON.stringify(s.foods[12].planned),plan)
  }
  assert.ok(play(w,45,()=>n.memories?.length))
  const r=n.memories[0],loss=key==='flood'&&choice==='near'
  const expected=choice==='keep'?31.8:choice==='far'?30.4:loss?1.1:27.1
  assert.equal(r.fate,loss?'Sunrise flood · load lost':'Delivered')
  console.log(key,choice,r.fate,(r.end-start).toFixed(1))
  assert.ok(Math.abs(r.end-start-expected)<.2)
}
