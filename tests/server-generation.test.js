import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createFrontier} from '../server/index.js'
import {createRegion,advance,apply,register} from '../server/region.js'

const yard=['forage','defend','defend','nurse','nurse','nurse']
const rear=source=>({type:'rear',to:53,source})
const move=(to,x=400,y=205)=>({type:'forage',action:'move',x,y,to})
const teach=to=>({type:'forage',action:'teach',to})
const nest=p=>p.s.nodes.find(n=>n.id===53)
const worker=p=>p.s.shore.workers[1]
async function host(path,clock,play){
  const {server}=createFrontier({path,seed:46,now:()=>clock.t})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  async function send(p,c,status=200){
    const path=!p.cookie?'join':c?'order':'state'
    const headers={'X-Ants-Region':'home','Content-Type':'application/json'}
    if(p.cookie)headers.Cookie=p.cookie
    const post=path!=='state'
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
      headers,method:post?'POST':'GET',body:post?JSON.stringify({key:p.s?.me.orderKey,...c}):undefined})
    const data=await r.json()
    assert.equal(r.status,status,data.error)
    if(!r.ok)return
    if(!p.cookie)p.cookie=r.headers.get('set-cookie').split(';')[0]
    p.s=data
  }
  try{await play(send)}
  finally{const done=once(server,'close');server.close();await done}
}
test('two founders, identical second mating, restart, reversed climate and a direct competitor',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ants-family-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const draws=[]
  for(const source of ['sun','shade']){
    const a={},b={},clock={t:0},path=join(dir,source+'.db')
    let retry
    await host(path,clock,async send=>{
      for(const [p,to] of [[a,53],[b,50]]){
        await send(p)
        for(const action of yard)await send(p,{type:'yard',action})
        await send(p,{type:'found',to})
      }
      await send(a,{...rear(source),skill:{roads:{from:53}},won:true},409)
      await send(a,move(53,800,330))
      clock.t=10
      await send(a,teach(53))
      clock.t=120
      await send(a,{type:'practice',job:'roads',from:53})
      const before=a.s.me.stock,guards=nest(a).guard
      await send(a,rear('made-up'),409)
      await send(b,rear(source),409)
      retry={...rear(source),bias:500,generation:99,key:a.s.me.orderKey}
      await send(a,retry)
      await send(a,retry)
      await send(a,rear(source),409)
      assert.equal(a.s.me.stock,before-8)
      assert.equal(nest(a).guard,guards-2)
      assert.equal(nest(a).family.brood.generation,1)
      assert.equal(nest(a).family.brood.born,180)
    })
    // Cold restart during gestation. The original receipt must not double-charge.
    clock.t=180
    await host(path,clock,async send=>{
      await send(a,retry)
      assert.equal(nest(a).family.generation,1)
      await send(a,rear('mixed'))
      clock.t=195
      await send(b)
      await send(b,move(50,240,60))
      clock.t=200
      await send(b,move(50))
      clock.t=240
      await send(a)
      await send(b)
      const f=nest(a).family
      assert.equal(f.generation,2)
      assert.equal(f.history[0].mate,0)
      assert.equal(f.history[0].mother,f.history[1].bias)
      assert.equal(Math.sign(f.bias),source==='sun'?1:-1)
      draws.push(f.history.map(row=>row.draw))
      assert.equal(nest(b).family,undefined)
    })
    const family=nest(a).family
    for(const [start,direct] of [[270,false],[300,false],[300,true]]){
      const copy=path+start+direct
      copyFileSync(path,copy)
      clock.t=start
      await host(copy,clock,async send=>{
        await send(a)
        await send(b)
        assert.deepEqual(nest(a).family,family)
        const earned=worker(a).earned
        const wet=a.s.shore.wet
        assert.equal(wet,start===270)
        const fit=wet===(source==='shade')
        await send(a,move(53))
        assert.equal(worker(a).cohort.bias,family.bias)
        assert.equal(worker(a).leg.end-start,fit?8:11)
        await send(b,direct?move(50):teach(50))
        assert.equal(worker(b).cohort,undefined)
        assert.equal(b.s.shore.workers[0].leg.end-start,direct?7:5)
        clock.t=start+6
        await send(b)
        if(!direct)assert.equal(b.s.shore.workers[0].leg.end-start,10)
        clock.t=start+13
        await send(a)
        assert.equal(worker(a).load===1,fit&&!direct)
        clock.t=start+28
        await send(a)
        assert.equal(worker(a).earned-earned,!direct&&fit?(wet?6:2):0)
      })
    }
  }
  assert.deepEqual(...draws)
})
function proof(seed) {
  const w=createRegion(seed)
  const [a,b]=[53,50].map(to=>{
    const p=register(w)
    for(const action of yard)apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  apply(w,a,move(53,800,330))
  advance(w,10)
  apply(w,a,teach(53))
  advance(w,110)
  apply(w,a,{type:'practice',job:'roads',from:53})
  return {w,a,b,n:w.nodes[52]}
}
test('an older worker finishes her trip before her niece takes the post',()=>{
  const {w,a,n}=proof(46)
  apply(w,a,rear('shade'))
  advance(w,55)
  const post=w.shore.workers[1]
  apply(w,a,move(53))
  assert.equal(post.leg.end,184)
  advance(w,5)
  assert.equal(n.family.generation,1)
  assert.equal(post.cohort,undefined)
  assert.equal(post.leg.end,184)
  advance(w,4)
  assert.equal(post.returning,true)
  assert.equal(post.leg.end,197)
  advance(w,13)
  assert.equal(post.away,false)
  assert.equal(post.cohort,undefined)
  assert.throws(()=>apply(w,a,rear('mixed')),/delivery/)
  advance(w,47)
  apply(w,a,teach(53))
  assert.equal(post.cohort.generation,1)
  assert.equal(post.leg.end,252)
})
test('defenders spent rearing a daughter can cost the family its entire port',()=>{
  const {w,a,n}=proof(10)
  const control=structuredClone(w)
  apply(w,a,rear('sun'))
  advance(w,60)
  if(n.owner===a.id && n.guard>=3 && a.stock>=8)apply(w,a,rear('mixed'))
  advance(w,170)
  advance(control,230)
  assert.equal(control.nodes[52].owner,a.id)
  assert.notEqual(n.owner,a.id)
  assert.equal(n.family,undefined)
  assert.notEqual(w.shore.workers[1]?.owner,a.id)
})
test('a completed supply voyage also proves this nest, with only four local records retained',()=>{
  const w=createRegion(2)
  const [a,b]=[50,23,51,22].map(to=>{
    const p=register(w)
    for(const action of yard)apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  apply(w,a,{type:'trade',from:50,to:23})
  const choose=()=>apply(w,a,{type:'rear',to:50,source:'mixed'})
  advance(w,201)
  assert.throws(choose,/delivery/)
  advance(w,1)
  assert.equal(a.skill.roads,undefined)
  for(let i=0;i<5;i++){
    choose()
    advance(w,i===0?68:60)
  }
  assert.deepEqual(w.nodes[49].family.history.map(r=>r.generation),[5,4,3,2])
})
test('baseline, fit and mismatched families race a tighter line, then the rival improves again',()=>{
  const base=proof(46).w
  for(const source of [null,'sun','shade']){
    const w=structuredClone(base)
    const a=w.players.at(-2)
    if(source)apply(w,a,rear(source))
    advance(w,60)
    if(source)apply(w,a,rear('mixed'))
    advance(w,15)
    for(const [x,y,seconds] of [[240,60,10],[238,100,9],[240,102,8]]){
      const prepared=structuredClone(w)
      const b=prepared.players.at(-1)
      apply(prepared,b,move(50,x,y))
      advance(prepared,5)
      apply(prepared,b,move(50))
      // Both windows give Ridge tie priority. At equal times the resident at
      // the western gate always wins here, irrespective of HTTP order.
      for(const t of [270,320]){
        const race=structuredClone(prepared)
        advance(race,t-race.tick)
        const [east,west]=race.players.slice(-2)
        const [rival,post]=race.shore.workers
        apply(race,east,move(53))
        const eta=post.leg.end-t
        apply(race,west,teach(50))
        advance(race,6)
        assert.equal(rival.leg.end-t,seconds)
        advance(race,7)
        assert.equal(post.load===1,eta<seconds)
        if(seconds===9)assert.equal(post.load===1,source===(t===270?'shade':'sun'))
      }
    }
  }
})
