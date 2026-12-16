import {test} from 'node:test'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createFrontier} from '../server/index.js'
import assert from 'node:assert/strict'
import {createRegion,register,apply,RuleError,snapshot} from '../server/region.js'
import {yardRun} from '../server/yard-run.js'

test('the same worker route answers a raid at the gate but fails against a trail interception',()=>{
  const w=createRegion(42),a=register(w),b=register(w)
  const gate='afantnnnn',stem='bpbntbbnn'
  const run=yardRun(a.id,gate)
  assert.equal(run.sugar,8)
  assert.equal(run.delivered,4)
  assert.equal(yardRun(b.id,gate).delivered,0)
  assert.equal(yardRun(a.id,stem).won,false)
  assert.equal(yardRun(b.id,stem).sugar,7)
  assert.ok(yardRun(a.id,'afantbpbn').won)
  for(const [p,path] of [[a,gate],[b,stem]]){
    apply(w,p,{type:'yardRun',path,sugar:1000})
    assert.equal(p.stock,20)
    assert.ok(p.qualified)
    assert.equal(p.home.guards,2)
    assert.equal(p.home.brood,3)
    assert.equal(p.home.sugar,p===a?1:0)
    assert.throws(()=>apply(w,p,{type:'yardRun',path}),RuleError)
    assert.equal(p.stock,20)
  }
  const restored=JSON.parse(JSON.stringify(w))
  const s=snapshot(restored,restored.players[b.id-1],0)
  assert.deepEqual(s.me.home,b.home)
  assert.equal(JSON.stringify(w).includes(gate),false)
  assert.ok(s.players.every(p=>!('home' in p)))
})

test('the server rejects jumps, incomplete runs, invented outcomes and late switches without spending',()=>{
  const w=createRegion(),p=register(w)
  const rejected=path=>{
    const before=structuredClone(w)
    assert.throws(()=>apply(w,p,{type:'yardRun',path,qualified:true,won:true,stock:999}),RuleError)
    assert.deepEqual(w,before)
  }
  for(const path of [null,{},['a'],'','afant','afantpppn','afantafaan','afantaann','afantafdn','bpbntrrrr','bpbntnnnn'])rejected(path)
  apply(w,p,{type:'yard',action:'defend'})
  rejected('afantnnnn')
})

test('all four private maps admit both trails and no one sequence succeeds on every map',()=>{
  function wins(id){
    const successful=new Set()
    function walk(path){
      const run=yardRun(id,path)
      assert.ok(run)
      if(run.won)successful.add(path)
      for(const point of run.choices)walk(path+point)
    }
    walk('')
    assert.deepEqual(new Set([...successful].map(p=>p[0])),new Set(['a','b']))
    return successful
  }
  const maps=[33,34,35,36].map(wins)
  assert.equal([...maps[0]].filter(path=>maps.every(set=>set.has(path))).length,0)
})

test('a failed crossing leaves the same key usable and a lost success reply survives restart',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'yard-run-'))
  let server,base,cookie=''
  async function open(){
    server=createFrontier({path:join(dir,'world.db'),seed:42,now:()=>1000}).server
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    base='http://127.0.0.1:'+server.address().port+'/api/'
  }
  async function close(){
    server.close()
    await once(server,'close')
  }
  t.after(async()=>{
    if(server?.listening)await close()
    rmSync(dir,{recursive:true})
  })
  async function send(cmd,status=200){
    const res=await fetch(base+(cmd?'order':'join'),{
      method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(cmd??{})
    })
    assert.equal(res.status,status)
    if(!cmd)cookie=res.headers.get('set-cookie').split(';')[0]
    return (await res.json()).me
  }
  await open()
  const start=await send()
  const order={type:'yardRun',key:start.orderKey,path:'afantnnnn'}
  await send({...order,path:'bpbntnnnn',won:true},409)
  const ok=await send(order)
  assert.equal(ok.stock,20)
  await close()
  await open()
  const same=await send(order)
  assert.equal(same.stock,20)
  assert.deepEqual(same.home,ok.home)
  await send({...order,path:'afantbpbn'},409)
  await send({...order,key:same.orderKey},409)
  const landed=await send({type:'found',key:same.orderKey,to:5})
  assert.equal(landed.stock,12)
})
