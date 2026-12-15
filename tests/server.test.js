import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { createFrontier } from '../server/index.js'
import { apply, register, advance, createRegion, snapshot } from '../server/region.js'

const opening = ['defend','defend','forage','nurse','nurse','nurse']

async function setup(t) {
  const dir=mkdtempSync(join(tmpdir(),'ants-region-'))
  const path=join(dir,'world.db')
  let stamp=1_000_000, api, url, sequence=0
  async function close() {
    if(api.server.listening) {
      api.server.close()
      await once(api.server,'close')
    }
  }
  async function restart(restore=false) {
    if(api) await close()
    if(restore) copyFileSync(path+'.bak',path)
    api=createFrontier({path,seed:42,now:()=>stamp})
    api.server.listen(0,'127.0.0.1')
    await once(api.server,'listening')
    url='http://127.0.0.1:'+api.server.address().port
  }
  await restart()
  t.after(async()=>{await close();rmSync(dir,{recursive:true})})
  const client=()=>{
    let cookie=''
    async function request(endpoint,body,expected=200,headers={}) {
      const res=await fetch(url+'/api/'+endpoint,{
        method:body?'POST':'GET',
        headers:{Cookie:cookie,'Content-Type':'application/json',...headers},
        body:body ? JSON.stringify(body) : undefined
      })
      const data=await res.json()
      assert.equal(res.status,expected,endpoint+' '+data.error)
      if(res.headers.has('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0]
      return data
    }
    const order=(cmd,status)=>request('order',{key:String(++sequence),...cmd},status)
    async function qualify() {
      let state=await request('join',{})
      for(const action of opening) state=await order({type:'yard',action})
      assert.ok(state.me.qualified)
      return state.me
    }
    return {request,order,qualify,state:()=>request('state')}
  }
  return {client,restart,close,path,elapse:seconds=>{stamp+=seconds},backup:()=>api.backup()}
}

test('sessions isolate the sanctuary, reject forged progression and replay successful commands at most once',async t=>{
  const {client,restart}=await setup(t)
  const a=client(), b=client()
  await a.request('state',null,401)
  await a.request('join',{},403,{Origin:'https://example.org'})
  const s=await a.request('join',{qualified:true,stock:999})
  assert.equal(s.me.qualified,false)
  assert.equal(s.me.stock,0)
  await a.order({type:'found',to:5,qualified:true},409)
  await a.request('order',{},400)
  const cmd={key:'defense-1',type:'yard',action:'defend'}
  await Promise.all([a.order(cmd),a.order(cmd)])
  assert.equal((await a.state()).me.home.guards,1)
  await restart()
  await a.order(cmd)
  await a.order({...cmd,action:'nurse'},409)
  assert.equal((await a.state()).me.home.turn,1)
  for(let i=0;i<5;i++) await a.order({type:'yard',action:'forage'})
  const reset=(await a.state()).me
  assert.equal(reset.home.turn,0)
  assert.equal(reset.qualified,false)
  const qualified=await b.qualify()
  const other=(await a.state()).players.find(p=>p.id===qualified.id)
  assert.deepEqual(Object.keys(other),['id','name'])
  await b.order({type:'yard',action:'forage'},409)
  await b.order({type:'policy',policy:'endless'},409)
})

test('two clients race to found, make a pact and reinforce a neighbor without double spending',async t=>{
  const {client,elapse}=await setup(t)
  const a=client(), b=client()
  const pa=await a.qualify(), pb=await b.qualify()
  const race=await Promise.allSettled([a.order({type:'found',to:6}),b.order({type:'found',to:6})])
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
  const victor=(await a.state()).nodes.find(n=>n.id===6).owner
  const [winner,loser]=victor===pa.id?[a,b]:[b,a]
  assert.equal((await loser.state()).me.stock,20)
  await loser.order({type:'found',to:7})
  await winner.order({type:'supply',from:6,to:7},409)
  await a.order({type:'offer',to:pb.id})
  await a.order({type:'accept',to:pb.id},409)
  await b.order({type:'accept',to:pa.id})
  elapse(15)
  assert.equal((await a.state()).me.stock,18)
  await winner.order({type:'raid',from:6,to:7},409)
  await winner.order({type:'claim',from:7,to:8},409)
  const cmd={type:'supply',from:6,to:7}
  await winner.order(cmd)
  await winner.order(cmd,409)
  assert.equal((await a.state()).routes.length,1)
  elapse(11)
  assert.equal((await a.state()).nodes[6].guard,12)
  elapse(275)
  assert.deepEqual((await b.state()).deals,[])
})

test('offline colony loses a site, reconnects after restart, recovers, and restores from SQLite backup',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const a=client(), b=client()
  const alice=await a.qualify(), bob=await b.qualify()
  await a.order({type:'found',to:6})
  await b.order({type:'found',to:7})
  elapse(15)
  await a.order({type:'claim',from:6,to:5}) // Leave two guards
  await b.order({type:'raid',from:7,to:6})
  elapse(11)
  const raided=await b.state()
  assert.equal(raided.me.stock,19)
  assert.equal(raided.nodes[4].owner,alice.id)
  elapse(4)
  const departing=await b.order({type:'claim',from:7,to:6})
  assert.ok(departing.routes.length)
  await restart()
  elapse(11)
  const result=await a.state()
  assert.equal(result.nodes[5].owner,bob.id)
  assert.deepEqual(result.me.home,alice.home)
  assert.equal(result.tick,41)
  assert.ok(result.log.some(l=>l.includes('Captured from')))
  backup()
  await a.order({type:'policy',policy:'harvest'})
  await restart(true)
  assert.equal((await a.state()).me.policy,'guard')
  await a.order({type:'policy',policy:'harvest'})
  assert.equal((await a.state()).me.policy,'harvest')
})

test('total loss leaves a safe landing path and server-side qualification intact',()=>{
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  apply(w,a,{type:'found',to:6})
  apply(w,b,{type:'found',to:7})
  advance(w,15)
  apply(w,a,{type:'raid',from:6,to:7})
  apply(w,b,{type:'claim',from:7,to:6})
  advance(w,11)
  assert.equal(w.nodes.some(n=>n.owner===a.id),false)
  assert.equal(a.qualified,true)
  apply(w,a,{type:'found',to:4})
  assert.equal(w.nodes[3].owner,a.id)
})

test('server catch-up produces identical AI outcomes to continuous ticks',()=>{
  const w=createRegion(), replay=structuredClone(w)
  advance(w,3600)
  for(let i=0;i<3600;i++) advance(replay,1)
  assert.deepEqual(snapshot(w,w.players[0]),snapshot(replay,replay.players[0]))
  assert.ok(w.nodes.filter(n=>n.owner).length>2)
  assert.ok(w.nodes.some(n=>!n.owner))
})

test('a well-timed second attack can break a full garrison during recovery',()=>{
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  apply(w,a,{type:'found',to:3})
  apply(w,b,{type:'found',to:4})
  advance(w,60)
  const target=w.nodes[3]
  assert.equal(target.guard,12)
  apply(w,a,{type:'claim',from:3,to:4})
  apply(w,a,{type:'claim',from:3,to:4})
  advance(w,30)
  assert.equal(target.guard,2)
  assert.equal(target.owner,b.id)
  assert.ok(target.siegeUntil>w.tick)
  apply(w,a,{type:'claim',from:3,to:4})
  advance(w,11)
  assert.equal(target.owner,a.id)
  assert.equal(target.siegeUntil,0)
})

test('one day of disconnected AI play preserves a landing without unbounded growth',()=>{
  const w=createRegion()
  advance(w,86400)
  assert.equal(w.nodes.length,48)
  assert.ok(w.nodes.some(n=>!n.owner))
  assert.equal(w.log.length,24)
  assert.ok(w.nodes.every(n=>n.guard>=0 && n.guard<=12))
})

test('cross-region trade needs permission and both endpoints at delivery',async t=>{
  const {client,restart,elapse}=await setup(t)
  const a=client(), b=client()
  const pa=await a.qualify(), pb=await b.qualify()
  await a.order({type:'found',to:4})
  await b.order({type:'found',to:13})
  await a.order({type:'trade',from:4,to:13},409)
  await a.order({type:'offer',to:pb.id})
  await b.order({type:'accept',to:pa.id})
  const sent=await a.order({type:'trade',from:4,to:13})
  assert.equal(sent.me.stock,9)
  const route=sent.routes[0]
  assert.equal(route.type,'trade')
  assert.equal(route.arrival,83)
  assert.equal(sent.regions.length,4)
  await restart()
  elapse(82)
  const beforeA=await a.state(), beforeB=await b.state()
  elapse(1)
  const afterA=await a.state(), afterB=await b.state()
  assert.equal(afterA.me.stock,beforeA.me.stock+4)
  assert.equal(afterB.me.stock,beforeB.me.stock+4)
  assert.ok(afterA.log[0].includes('crossing'))
  assert.deepEqual(afterA.regions,sent.regions)
  assert.deepEqual(afterA.nodes.map(n=>n.yield),sent.nodes.map(n=>n.yield))
  assert.ok(afterA.players.filter(p=>p.ai).length===8)
})

test('a trade pact expiring in transit cancels the delivery',()=>{
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  apply(w,a,{type:'found',to:4})
  apply(w,b,{type:'found',to:13})
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  advance(w,240)
  apply(w,a,{type:'trade',from:4,to:13})
  advance(w,83)
  assert.deepEqual(w.deals,[])
  assert.ok(w.log[0].includes('trade route closed'))
})

test('seeded public territory keeps gate trails reciprocal and replayable',()=>{
  const first=createRegion(313)
  assert.deepEqual(first,createRegion(313))
  assert.notDeepEqual(first.nodes,createRegion(314).nodes)
  for(const n of first.nodes) for(const id of n.links) assert.ok(first.nodes[id-1].links.includes(n.id))
  const reached=new Set([1])
  for(const id of reached) for(const next of first.nodes[id-1].links) reached.add(next)
  assert.equal(reached.size,48)
})

test('v1 migration preserves an existing user, territory, cookie and in-flight order with a pre-upgrade copy',async t=>{
  const {client,restart,close,path}=await setup(t)
  const user=client()
  await user.qualify()
  await close()
  const db=new DatabaseSync(path)
  const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
  w.version=1
  delete w.seed
  delete w.regions
  w.nodes=w.nodes.slice(0,12)
  for (const n of w.nodes) {
    delete n.region
    n.links=n.links.filter(id=>id<=12)
  }
  const old=w.players.at(-1)
  old.id=3
  w.players=[w.players[0],w.players[1],old]
  for(const p of w.players) delete p.ai
  w.nodes[5].owner=3
  w.routes=[{owner:3,from:6,to:7,type:'claim',arrival:11}]
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(w))
  db.exec('UPDATE sessions SET player=3')
  db.close()
  await restart()
  const state=await user.state()
  assert.equal(state.me.id,3)
  assert.equal(state.me.qualified,true)
  assert.deepEqual(state.me.home,old.home)
  assert.equal(state.nodes[5].owner,3)
  assert.equal(state.nodes.length,48)
  assert.deepEqual(state.routes,w.routes)
  const before=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.equal(JSON.parse(before.prepare('SELECT data FROM region').get().data).version,1)
  before.close()
})
