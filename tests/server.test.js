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
  let stamp=1_000_000, api, url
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
    let cookie='', session, next
    const used=new Map()
    async function request(endpoint,body,expected=200,headers={}) {
      const res=await fetch(url+'/api/'+endpoint,{
        method:body?'POST':'GET',
        headers:{Cookie:cookie,'Content-Type':'application/json',...headers},
        body:body ? JSON.stringify(body) : undefined
      })
      const data=await res.json()
      assert.equal(res.status,expected,endpoint+' '+data.error)
      if(data.me) { session=api; next=data.me.orderKey }
      if(res.headers.has('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0]
      return data
    }
    async function order(cmd,status) {
      if(session!==api) await request('state')
      const key=used.get(cmd.key)??next
      const data=await request('order',{...cmd,key},status)
      if(cmd.key&&data.me) used.set(cmd.key,key)
      return data
    }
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
  assert.equal((await a.state()).me.stock,17)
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
  assert.ok(result.me.chronicle.some(l=>l.includes('Captured from')))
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
  assert.equal(w.nodes.length,192)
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
  assert.equal(sent.regions.length,16)
  await restart()
  elapse(82)
  const beforeA=await a.state(), beforeB=await b.state()
  assert.equal(beforeA.me.stock,9+5*3) // five ordinary harvests before the crossing
  elapse(1)
  const afterA=await a.state(), afterB=await b.state()
  assert.equal(afterA.me.stock,beforeA.me.stock+4)
  assert.equal(afterB.me.stock,beforeB.me.stock+4)
  assert.ok(afterA.me.chronicle[0].includes('crossing'))
  assert.deepEqual(afterA.regions.map(r=>r.links),sent.regions.map(r=>r.links))
  assert.deepEqual(afterA.nodes.map(n=>n.yield),sent.nodes.map(n=>n.yield))
  assert.ok(afterA.players.filter(p=>p.ai).length===32)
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
  assert.ok(a.chronicle[0].includes('trade route closed'))
})

test('seeded public territory keeps gate trails reciprocal and replayable',()=>{
  const first=createRegion(313)
  assert.deepEqual(first,createRegion(313))
  assert.notDeepEqual(first.nodes,createRegion(314).nodes)
  for(const n of first.nodes) for(const id of n.links) assert.ok(first.nodes[id-1].links.includes(n.id))
  const reached=new Set([1])
  for(const id of reached) for(const next of first.nodes[id-1].links) reached.add(next)
  assert.equal(reached.size,192)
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
  assert.equal(state.nodes.length,192)
  assert.deepEqual(state.routes,w.routes)
  const before=new DatabaseSync(path+'.bak',{readOnly:true})
  assert.equal(JSON.parse(before.prepare('SELECT data FROM region').get().data).version,1)
  before.close()
})

test('scoped snapshots follow home, preserve gateway visibility and summarize distant attacks',async t=>{
  const {client,elapse}=await setup(t)
  const a=client(), b=client()
  const pa=await a.qualify(), pb=await b.qualify()
  await a.order({type:'found',to:4})
  await b.order({type:'found',to:13})
  const view=async (client,region,status=200)=>client.request('state',null,status,{'X-Ants-Region':region})
  await view(a,'-1',400)
  await view(a,'24',400)
  const home=await view(b,'home')
  assert.equal(home.region,1)
  assert.ok(home.nodes.some(n=>n.id===4))
  assert.equal(home.regions[1].owned,1)
  assert.ok(home.regions[1].links.includes(4))
  const distant=await view(a,'15')
  assert.ok(distant.nodes.length < 40)
  assert.equal(distant.nodes.filter(n=>n.region===15).length,12)
  assert.ok(distant.nodes.some(n=>n.owner===pa.id))
  assert.equal(distant.regions.reduce((sum,r)=>sum+r.wild,0),distant.wild)
  assert.deepEqual(distant.regions.map(r=>r.id),Array.from({length:16},(_,i)=>i))
  assert.equal(distant.regions[0].season,'Mild')
  assert.notEqual(distant.regions[4].season,distant.regions[7].season)
  elapse(15)
  await b.order({type:'claim',from:13,to:4})
  const inbound=await view(a,'4')
  assert.equal(inbound.regions[0].incoming,1)
  assert.ok(inbound.routes.some(r=>r.owner===pb.id))
  assert.equal((await view(b,'4')).regions[1].departures,1)
})

test('a long-distance trade grants a temporary local guard bonus at each port',()=>{
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  apply(w,a,{type:'found',to:20})
  apply(w,b,{type:'found',to:53})
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  apply(w,a,{type:'trade',from:20,to:53})
  const arrival=w.routes[0].arrival
  assert.equal(arrival,203)
  // Isolate the mechanics of crossing from territorial interference.
  for(const p of w.players) if(p.ai) p.ai=false
  advance(w,arrival)
  assert.equal(a.bonus[1],293)
  assert.equal(b.bonus[4],293)
  assert.equal(snapshot(w,a,1).regions[1].bonusUntil,293)
  apply(w,a,{type:"claim",from:20,to:19})
  assert.equal(w.nodes[19].guard,7)
  advance(w,7)
  assert.equal(w.nodes[19].guard,10)
  advance(w,90)
  assert.equal(snapshot(w,a,4).regions[4].season,"Dry")
})

test('v2 world upgrade preserves identities, terrain, in-flight traffic, receipts and outstanding pacts',async t=>{
  const {client,restart,close,path}=await setup(t)
  const a=client(),b=client()
  const pa=await a.qualify(),pb=await b.qualify()
  const founder={key:'land-4',type:'found',to:4}
  await a.order(founder)
  await b.order({type:'found',to:13})
  await a.order({type:'offer',to:pb.id})
  await b.order({type:'accept',to:pa.id})
  const sent=await a.order({type:'trade',from:4,to:13})
  await close()
  const db=new DatabaseSync(path)
  const w=JSON.parse(db.prepare('SELECT data FROM region').get().data)
  w.version=2
  w.nodes=w.nodes.slice(0,48)
  for(const n of w.nodes) n.links=n.links.filter(id=>id<=48)
  w.regions=w.regions.slice(0,4).map(({id,name,lat,lon,climate})=>({id,name,lat,lon,climate}))
  // Reconstruct the pre-expansion human IDs after the eight original AIs.
  w.players=[...w.players.slice(0,8),...w.players.slice(-2)]
  for(const p of w.players) {
    delete p.chronicle
    delete p.bonus
    if(p.id>8) p.id-=24
  }
  for (const n of w.nodes) if(n.owner>8) n.owner-=24
  w.deals[0].from-=24
  w.deals[0].to-=24
  w.routes[0].owner-=24
  w.routes[0].partner-=24
  db.exec('UPDATE sessions SET player=player-24; UPDATE receipts SET player=player-24;')
  db.prepare('UPDATE region SET data=?').run(JSON.stringify(w))
  db.close()
  await restart()
  const state=await a.order(founder)
  assert.equal(state.me.id,9)
  assert.equal(state.me.stock,sent.me.stock)
  assert.equal(state.nodes[3].owner,9)
  assert.deepEqual(state.routes,w.routes)
  assert.deepEqual(state.deals,w.deals)
  assert.equal(state.regions.length,16)
  assert.equal(state.regions[4].lat,49.7)
  assert.deepEqual(state.nodes.slice(0,48).map(n=>n.yield),w.nodes.map(n=>n.yield))
})

test('Guard spends a finite reserve on the last mature garrison and persists across a restart',()=>{
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  // Isolate the two players. Every flight uses the real duration and guards.
  for(const p of w.players) p.ai=false
  apply(w,a,{type:'found',to:3})
  apply(w,b,{type:'found',to:4})
  // Bank four extra stock before Guard so two rallies still leave a
  // twelve-stock food reserve for the next attack.
  apply(w,b,{type:'policy',policy:'harvest'})
  advance(w,30)
  apply(w,b,{type:'policy',policy:'guard'})
  advance(w,90)
  let save=w
  for(let i=0;i<3;i++) {
    const attacker=save.players[a.id-1], defender=save.players[b.id-1]
    const target=save.nodes[3]
    assert.ok(target.mustered)
    assert.equal(target.guard,12)
    assert.equal(defender.relief,2-i)
    const stock=defender.stock
    for(let wave=0;wave<2;wave++) apply(save,attacker,{type:'claim',from:3,to:4})
    advance(save,11)
    if(i<2) {
      assert.equal(target.guard,12)
      assert.equal(target.siegeUntil,0)
      assert.equal(defender.stock,stock-12)
      assert.equal(defender.relief,1-i)
      assert.ok(defender.chronicle.some(event=>event.includes('rallied')))
      advance(save,64)
    } else {
      assert.equal(target.guard,2)
      assert.ok(target.siegeUntil>save.tick)
      assert.equal(defender.stock,stock)
      advance(save,20)
      apply(save,attacker,{type:'claim',from:3,to:4})
      advance(save,11)
      assert.equal(target.owner,attacker.id)
      apply(save,defender,{type:'found',to:8})
      assert.equal(defender.relief,2)
    }
    save=JSON.parse(JSON.stringify(save))
  }
})

test('harvesting, short reserves and another surviving site prevent emergency relief',()=>{
  for(const situation of ['harvest','poor','multiple']) {
    const w=createRegion(), a=register(w), b=register(w)
    for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
    for(const p of w.players) p.ai=false
    apply(w,a,{type:'found',to:3})
    apply(w,b,{type:'found',to:4})
    if(situation==='multiple'){
      advance(w,15)
      apply(w,b,{type:'claim',from:4,to:8})
      advance(w,105)
    } else advance(w,120)
    if(situation==='harvest') apply(w,b,{type:'policy',policy:'harvest'})
    if(situation==='poor') b.stock=11
    const before=b.stock
    for(let wave=0;wave<2;wave++) apply(w,a,{type:'claim',from:3,to:4})
    advance(w,11)
    assert.equal(w.nodes[3].guard,2)
    assert.equal(b.stock,before)
    assert.equal(b.relief,2)
  }
})

test('pact relief earns one lasting public honor only when guards arrive',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const a=client(),b=client()
  await a.request('join',{})
  await a.order({type:'charter',species:'fungus'},409)
  const pa=await a.qualify(),pb=await b.qualify()
  await a.order({type:'charter',species:'bogus'},409)
  const choose={type:'charter',species:'fungus',key:'pick',count:1,earnedAt:5}
  const blank=await a.order(choose)
  assert.equal(blank.me.charters.length,4)
  assert.ok(blank.me.charters.every(c=>!c.count && c.earnedAt===null))
  await a.order({type:'found',to:6})
  await b.order({type:'found',to:7})
  await a.order({type:'offer',to:pb.id})
  await b.order({type:'accept',to:pa.id})
  elapse(15)
  const cmd={type:'supply',from:6,to:7,key:'supplies'}
  const sent=await a.order(cmd)
  assert.deepEqual(sent.honors,[])
  await restart()
  elapse(11)
  const received=await a.order(cmd)
  const record=received.me.charters.find(c=>c.species==='fungus')
  assert.equal(record.earnedAt,26)
  assert.equal(record.site,'Honeydew stand')
  await a.order({type:'charter',species:'guard'})
  backup()
  await restart(true)
  const restored=await a.order(choose)
  assert.equal(restored.me.charter,'guard')
  assert.deepEqual(restored.me.charters,received.me.charters)
  const neighbor=await b.state()
  assert.deepEqual(neighbor.honors,[{name:pa.name,title:record.title,site:record.site,tick:26}])
  assert.deepEqual(neighbor.players.find(p=>p.id===pa.id),{id:pa.id,name:pa.name,earned:['fungus']})
  assert.deepEqual((await b.request('state',null,200,{'X-Ants-Region':'1'})).honors,[])
})

function charterGame(species,from,to) {
  const w=createRegion(), a=register(w), b=register(w)
  for(const p of w.players) p.ai=false
  for(const p of [a,b]) for(const action of opening) apply(w,p,{type:'yard',action})
  apply(w,a,{type:'found',to:from})
  apply(w,b,{type:'found',to})
  if(species) apply(w,a,{type:'charter',species})
  return {w,a,b}
}

test('Bloom harvest checks the season and treaty at delivery, including the exact transition',()=>{
  for(const [start,depart,earned] of [[96,96,299],[97,97,null],[300,397,null],[397,397,600]]) {
    const {w,a,b}=charterGame('seed',20,53)
    advance(w,start)
    apply(w,a,{type:'offer',to:b.id})
    apply(w,b,{type:'accept',to:a.id})
    advance(w,depart-start)
    apply(w,a,{type:'trade',from:20,to:53})
    advance(w,203)
    assert.equal(snapshot(w,a).me.charters.find(c=>c.species==='seed').earnedAt,earned)
    assert.equal(snapshot(w,b).honors.length,earned===null?0:1)
  }
})

test('only trade between retained personal outposts earns Trading trail',()=>{
  const {w,a,b}=charterGame('trail',4,13)
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  apply(w,a,{type:'trade',from:4,to:13})
  advance(w,300)
  assert.equal(a.records,undefined)
  // Establish a second outpost along a different trail across the border.
  const home=w.nodes.find(n=>!n.owner && n.region===0 && n.links.some(id=>w.nodes[id-1].region!==0 && !w.nodes[id-1].owner))
  const c=register(w)
  for(const action of opening) apply(w,c,{type:'yard',action})
  apply(w,c,{type:'charter',species:'trail'})
  apply(w,c,{type:'found',to:home.id})
  advance(w,15)
  const to=home.links.find(id=>w.nodes[id-1].region!==0 && !w.nodes[id-1].owner)
  apply(w,c,{type:'claim',from:home.id,to})
  advance(w,120)
  apply(w,c,{type:'trade',from:home.id,to})
  const due=w.routes[0].arrival
  advance(w,due-w.tick)
  assert.equal(c.records.trail.earnedAt,due)
})

test('defenses persist through defeat and switching, without changing combat or income',()=>{
  function duel(species) {
    const {w,a,b}=charterGame(species,4,3)
    advance(w,60)
    apply(w,b,{type:'claim',from:3,to:4})
    advance(w,11)
    if(species) {
      assert.equal(a.records.guard.count,1)
      apply(w,a,{type:'charter',species:'trail'})
      apply(w,a,{type:'charter',species:'guard'})
    }
    apply(w,b,{type:'claim',from:3,to:4})
    advance(w,45)
    apply(w,b,{type:'claim',from:3,to:4})
    advance(w,11)
    assert.equal(w.nodes[3].owner,b.id)
    if(species) {
      assert.equal(a.records.guard.count,2)
      assert.equal(a.records.guard.earnedAt,82)
      assert.equal(snapshot(w,a).honors.length,1)
    }
    return {nodes:w.nodes,stock:[a.stock,b.stock],routes:w.routes}
  }
  assert.deepEqual(duel('guard'),duel())
})


test('a full nest and an inactive charter each prevent a supply award',()=>{
  for(const full of [false,true]) {
    const {w,a,b}=charterGame('fungus',6,7)
    apply(w,a,{type:'offer',to:b.id})
    apply(w,b,{type:'accept',to:a.id})
    advance(w,full?60:15)
    apply(w,a,{type:'supply',from:6,to:7})
    if(!full) apply(w,a,{type:'charter',species:'trail'})
    advance(w,11)
    assert.equal(w.nodes[6].guard,12)
    assert.equal(a.records,undefined)
  }
})

test('two colonies return to a shared scout checkpoint after restart and protect Rose gate offline',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const a=client(),b=client()
  const pa=await a.qualify(),pb=await b.qualify()
  await a.order({type:'found',to:4})
  await b.order({type:'found',to:3})
  const scout=step=>({type:'scout',to:3,step})
  const teach={type:'teach',to:3,key:'taught',guards:20,cost:0}
  await a.order(scout(4),409)
  await b.order(teach,409)
  for(const step of [6,-1,{},'4',null]) await b.order(scout(step),409)
  await b.order(scout(1))
  await b.order(scout(0))
  const first={...scout(4),key:'first'}
  await Promise.all([b.order(first),b.order(first)])
  await restart()
  const resumed=(await b.order(first)).nodes[2].detour
  assert.deepEqual(resumed.path,[0,4])
  assert.equal(resumed.cost,6)
  assert.equal(resumed.guards,5)
  assert.equal((await a.state()).nodes[2].detour,undefined)
  await b.order(scout(5))
  await b.order(scout(6))
  await b.order(scout(3),409)
  await b.order(teach)
  await b.order(scout(5),409)
  assert.equal((await b.order(teach)).me.stock,12)
  backup()
  await restart(true)
  elapse(60)
  const attack={type:'claim',from:4,to:3}
  await a.order(attack)
  await a.order(attack)
  elapse(30)
  const result=await a.order(attack)
  assert.equal(result.nodes[2].guard,7)
  assert.equal(result.nodes[2].detour,undefined)
  assert.equal(result.nodes[3].owner,pa.id)
  elapse(11)
  await restart()
  const after=await b.order(teach)
  assert.equal(after.nodes[2].owner,pb.id)
  assert.equal(after.nodes[2].guard,2)
  assert.equal(after.nodes[2].detour.uses,1)
  assert.equal(after.nodes[2].detour.readyAt,146)
  assert.equal(after.me.stock,12+6*3-6)
  assert.ok(after.me.chronicle.some(e=>e.includes('Root detour brought 5 guards for 6 stock')))
  await b.order({type:'recall',to:3})
  for(const step of [1,2,3,6]) await b.order(scout(step))
  const swapped=await b.order({type:'teach',to:3})
  assert.equal(swapped.nodes[2].detour.uses,1)
  assert.equal(swapped.nodes[2].detour.readyAt,146)
  assert.equal(swapped.me.stock,after.me.stock)
})

test('same attack takes the unprotected nest, both detours save it, capture severs the route',()=>{
  for(const steps of [[],[1,2,3,6],[4,5,6]]) {
    const {w,a,b}=charterGame(null,4,3)
    const claim=()=>apply(w,a,{type:'claim',from:4,to:3})
    const n=w.nodes[2]
    advance(w,60)
    claim()
    claim()
    advance(w,11)
    assert.equal(n.guard,2)
    for(const step of steps) apply(w,b,{type:'scout',to:3,step})
    const before=b.stock
    if(steps.length) apply(w,b,{type:'teach',to:3})
    assert.equal(before-b.stock,steps.length===4?3:steps.length?6:0)
    advance(w,19)
    claim()
    advance(w,11)
    if(!steps.length) {
      assert.equal(n.owner,a.id)
      continue
    }
    assert.equal(n.owner,b.id)
    assert.equal(n.guard,steps.length===4?0:2)
    advance(w,34)
    claim()
    advance(w,11)
    assert.equal(n.owner,a.id)
    assert.equal(n.detour,undefined)
    assert.deepEqual(snapshot(w,a).nodes[2].detour.path,[0])
    assert.throws(()=>apply(w,b,{type:'teach',to:3}))
    assert.ok(b.chronicle.some(e=>e.includes('lost their detour')))
  }
})

test('workers wait for stock during a siege and defer to the mature emergency response',()=>{
  for(const mature of [false,true]) {
    const {w,a,b}=charterGame(null,4,3)
    const n=w.nodes[2]
    for(const step of [4,5,6]) apply(w,b,{type:'scout',to:3,step})
    apply(w,b,{type:'teach',to:3})
    advance(w,mature?120:60)
    if(!mature) b.stock=3
    const initial=b.stock
    for(let i=0;i<2;i++) apply(w,a,{type:'claim',from:4,to:3})
    advance(w,11)
    assert.equal(n.detour.uses,0)
    assert.equal(n.guard,mature?12:2)
    assert.equal(b.stock,mature?initial-12:3)
    const restored=JSON.parse(JSON.stringify(w))
    advance(w,4)
    for(let i=0;i<4;i++) advance(restored,1)
    assert.deepEqual(restored,w)
    assert.equal(n.detour.uses,mature?0:1)
    assert.equal(n.guard,mature?12:7)
    if(!mature) assert.equal(b.stock,0)
  }
})

test('the right detour changes with the garrison and available stores',()=>{
  function defend(steps,departure,stock) {
    const {w,a,b}=charterGame(null,4,3)
    const n=w.nodes[2]
    for(const step of steps) apply(w,b,{type:'scout',to:3,step})
    apply(w,b,{type:'teach',to:3})
    advance(w,departure)
    if(stock!==undefined) b.stock=stock
    const claim=()=>apply(w,a,{type:'claim',from:4,to:3})
    claim()
    claim()
    advance(w,11)
    // A fresh attacker can reach the gate before the second harvest.
    if(stock!==undefined) {
      const c=register(w)
      for(const action of opening) apply(w,c,{type:'yard',action})
      apply(w,c,{type:'found',to:2})
      advance(w,4)
      apply(w,c,{type:'claim',from:2,to:3})
    } else {
      advance(w,90-w.tick)
      claim()
    }
    advance(w,11)
    return n.owner===b.id
  }
  const moss=[1,2,3,6], root=[4,5,6]
  assert.equal(defend(moss,45),false)
  assert.equal(defend(root,45),true)
  assert.equal(defend(moss,60,1),true)
  assert.equal(defend(root,60,1),false)
})

test('standing satellite order survives absence and restart and withdraws before fighting a new owner',async t=>{
  const {client,restart,elapse}=await setup(t)
  const a=client(),b=client()
  await a.request('join',{})
  const toggle={key:'stand',type:'outpost',enabled:true}
  await a.order(toggle,409)
  const pa=await a.qualify(),pb=await b.qualify()
  assert.equal(pa.outpost,false)
  await a.order({...toggle,enabled:'on'},409)
  await a.order({type:'found',to:6})
  await a.order(toggle)
  elapse(30)
  const waiting=await a.state()
  assert.equal(waiting.nodes[5].guard,9)
  assert.match(waiting.me.outpostReport,/10 guards/)
  await restart()
  elapse(15)
  const sent=await a.order(toggle)
  const trip=sent.routes.find(r=>r.owner===pa.id)
  assert.equal(trip.outpost,true)
  assert.equal(trip.to,7)
  assert.equal(sent.nodes[5].guard,6)
  assert.equal(sent.me.stock,22)
  const landed=await b.order({type:'found',to:7})
  assert.equal(landed.regions[0].incoming,0)
  await a.order({type:'outpost',enabled:false})
  await restart()
  elapse(11)
  const withdrawn=await a.order(toggle)
  assert.equal(withdrawn.me.outpost,false)
  assert.equal(withdrawn.nodes[6].owner,pb.id)
  assert.equal(withdrawn.nodes[6].guard,5)
  assert.equal(withdrawn.me.stock,22)
  assert.ok(withdrawn.me.chronicle.some(e=>e.includes('without a fight')))
})

test('the second nest supplies a besieged neighbor even with the player absent',()=>{
  const {w,a,b}=charterGame(null,6,10)
  apply(w,a,{type:'outpost',enabled:true})
  advance(w,120)
  const home=w.nodes[5], satellite=w.nodes[6]
  assert.deepEqual(w.nodes.filter(n=>n.owner===a.id).map(n=>n.id),[6,7])
  for(let i=0;i<2;i++) apply(w,b,{type:'claim',from:10,to:6})
  const replay=structuredClone(w)
  advance(w,15)
  assert.equal(home.guard,2)
  assert.equal(satellite.guard,7)
  assert.equal(a.stock,68) // first mature harvest paid for three pairs at home
  assert.equal(w.routes.length,1)
  assert.equal(w.routes[0].type,'supply')
  advance(w,11)
  assert.equal(home.guard,7)
  for(let i=0;i<26;i++) advance(replay,1)
  assert.deepEqual(replay,w)
})

test('the standing order respects reserves, existing expeditions and inbound threats',()=>{
  for(const reason of ['stores','incoming','outgoing']) {
    const {w,a,b}=charterGame(null,6,10)
    advance(w,59)
    if(reason==='stores') a.stock=11
    if(reason==='incoming') apply(w,b,{type:'claim',from:10,to:6})
    if(reason==='outgoing') apply(w,a,{type:'raid',from:6,to:10})
    apply(w,a,{type:'outpost',enabled:true})
    advance(w,1)
    assert.ok(!w.routes.some(r=>r.outpost))
    if(reason==='stores') assert.equal(a.stock,16)
    if(reason==='outgoing') assert.equal(w.nodes[5].guard,10)
  }
})


test('twelve active pacts cannot manufacture stock for landless colonies',()=>{
  const w=createRegion()
  const group=Array.from({length:14},()=>{
    const p=register(w)
    for(const action of opening) apply(w,p,{type:'yard',action})
    return p
  })
  const [control,hub,...partners]=group
  for(const partner of partners) {
    apply(w,hub,{type:'offer',to:partner.id})
    apply(w,partner,{type:'accept',to:hub.id})
  }
  advance(w,75)
  assert.equal(w.deals.length,12)
  assert.equal(control.stock,25)
  assert.equal(hub.stock,control.stock)
  assert.ok(partners.every(p=>p.stock===control.stock))
})

test('only mature pairs beyond five guards consume food and own projections match the ledger',()=>{
  const {w,a,b}=charterGame(null,5,4)
  advance(w,90)
  const forecast=()=>snapshot(w,a,1).me.food
  assert.deepEqual(forecast(),{gross:2,demand:0,paid:0,nextStock:26,net:2,shortage:false})
  advance(w,15)
  assert.equal(a.stock,26)
  assert.deepEqual(forecast(),{gross:2,demand:3,paid:3,nextStock:25,net:-1,shortage:false})
  assert.deepEqual(snapshot(w,a).nodes[4].food,{gross:1,demand:3})
  assert.equal(snapshot(w,b).nodes[4].food,undefined)
  for(let i=0;i<24;i++) {
    const food=forecast()
    advance(w,15)
    assert.equal(a.stock,food.nextStock)
    assert.ok(a.stock>=12)
  }
  assert.equal(a.stock,12)
  for(let guard=0;guard<=12;guard++) {
    w.nodes[4].guard=guard
    assert.equal(forecast().demand,guard<7?0:guard<9?1:guard<11?2:3)
  }
})

test('a lean site can forage automatically or sustain its full guard by choosing Harvest',()=>{
  const {w,a}=charterGame(null,5,4)
  advance(w,315)
  const reserve=snapshot(w,a).me.food
  assert.equal(reserve.shortage,true)
  assert.equal(reserve.demand,3)
  assert.equal(reserve.paid,2)
  const other=structuredClone(w)
  apply(other,other.players[a.id-1],{type:'policy',policy:'harvest'})
  advance(w,30)
  advance(other,30)
  assert.equal(w.nodes[4].guard,10)
  assert.equal(other.nodes[4].guard,12)
  assert.equal(a.stock,12)
  assert.equal(other.players[a.id-1].stock,12)
})

test('a productive satellite feeds a poor nest through remote observation and offline replay',()=>{
  const {w,a}=charterGame(null,5,4)
  advance(w,15)
  apply(w,a,{type:'claim',from:5,to:6})
  advance(w,165)
  const f=snapshot(w,a,15).me.food
  assert.equal(f.gross,6)
  assert.equal(f.demand,6)
  assert.equal(f.net,0)
  const restored=JSON.parse(JSON.stringify(w))
  for(let i=0;i<120;i++){
    const view=snapshot(w,a,i%16)
    assert.equal(view.me.food.net,0)
    advance(w,15)
  }
  advance(restored,1800)
  assert.deepEqual(w,restored)
  assert.equal(a.stock,f.nextStock)
})

test('Dry creek rewards early defense against an immediate threat and provisioning against a later one',()=>{
  function holds(first,saveFood) {
    const {w,a,b}=charterGame(null,6,5)
    if(saveFood) apply(w,b,{type:'policy',policy:'harvest'})
    for(const t of [120,165,195,240]) {
      advance(w,t-w.tick)
      if(t===165 && saveFood) apply(w,b,{type:'policy',policy:'guard'})
      if(t===first || t===first+75)
        for(let i=0;i<2;i++) apply(w,a,{type:'claim',from:6,to:5})
    }
    advance(w,11)
    return w.nodes[4].owner===b.id
  }
  assert.equal(holds(120,false),true)
  assert.equal(holds(120,true),false)
  assert.equal(holds(165,false),false)
  assert.equal(holds(165,true),true)
})

test('an occupied junction keeps its scout through restart and exposes the same relief opportunity to either observer window',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const a=client(),b=client(),c=client(),outside=client()
  const observer=await a.qualify(),farmer=await b.qualify(),invader=await c.qualify()
  await outside.qualify()
  await a.order({type:'found',to:3})
  await b.order({type:'found',to:4})
  await b.order({type:'policy',policy:'harvest'})
  await c.order({type:'found',to:13})
  elapse(45)
  const scout={type:'watch',from:3,to:4,key:'junction',until:999,guard:99}
  const sent=await a.order(scout)
  assert.equal(sent.nodes[2].guard,10)
  assert.equal(sent.me.stock,20)
  assert.equal(sent.routes.find(r=>r.type==='watch').arrival,56)
  await a.order({...scout,key:'other'},409)
  await outside.order({type:'watch',from:3,to:4},409)
  await b.order({type:'sweep',to:4},409)
  assert.equal((await a.state()).nodes[12].guard,undefined)
  elapse(15)
  await c.order({type:'claim',from:13,to:4})
  await c.order({type:'claim',from:13,to:4})
  elapse(12)
  backup()
  await restart(true)
  const resumed=await a.order(scout)
  assert.deepEqual(resumed.me.watch,{owner:observer.id,from:3,to:4,until:131})
  const attacks=s=>s.routes.filter(r=>r.owner===invader.id && r.to===4)
  for(const region of [undefined,0,1,15]) {
    const view=client=>client.request('state',null,200,region===undefined?{}:{'X-Ants-Region':region})
    const intel=await view(a),hidden=await view(outside)
    assert.equal(attacks(intel).length,2)
    assert.equal(intel.nodes.find(n=>n.id===13).guard,2)
    assert.equal(attacks(hidden).length,0)
    assert.ok(hidden.nodes.every(n=>!n.owner||n.guard===undefined&&n.orchard===undefined&&n.siegeUntil===undefined))
    assert.equal(hidden.field,undefined)
    assert.ok(!hidden.log.some(line=>line.includes('scout')))
  }
  assert.equal((await b.state()).nodes[3].watched,true)
  await a.order({type:'sweep',to:4},409)
  await a.order({type:'supply',from:3,to:4},409)
  await a.order({type:'offer',to:farmer.id})
  await b.order({type:'accept',to:observer.id})
  elapse(48)
  await b.order({type:'claim',from:4,to:8})
  elapse(5)
  await a.order({type:'supply',from:3,to:4})
  elapse(18)
  const held=await a.state()
  assert.equal(held.me.watch,undefined)
  assert.equal(held.nodes[3].owner,farmer.id)
  assert.equal(held.nodes[3].guard,2)
  const record=(await outside.state()).evidence.find(e=>e.id===observer.id)
  assert.deepEqual(record.events,[{tick:136,site:'Mill pond',region:0,other:farmer.name,kind:'aid',help:true}])
})

test('a delegated worker turns back for an attack, survives restart, then resumes a personally taught trail',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const a=client(),b=client()
  const owner=await a.qualify(),rival=await b.qualify()
  await a.order({type:'found',to:5})
  await b.order({type:'found',to:6})
  const worker=(action,options={})=>({type:'forage',to:5,action,...options})
  const duty=worker('duty',{enabled:true,key:'defend',trips:40,route:[{x:450,y:205}]})
  await a.order(duty,409)
  await b.order(duty,409)
  await a.order({type:'policy',policy:'harvest'})
  await a.order(worker('move',{x:265,y:85}))
  elapse(5)
  await a.order(worker('move',{x:450,y:205}))
  elapse(19)
  const taught=await a.order(worker('teach'))
  assert.equal(taught.field.workers[0].earned,4)
  elapse(21)
  await a.order({type:'policy',policy:'guard'})
  backup()
  for(const delegate of [false,true]) {
    if(delegate) {
      elapse(-26)
      await restart(true)
      await a.order(duty)
      const ack=await a.order(duty)
      assert.equal(ack.field.workers[0].trips,1)
      assert.equal(ack.field.workers[0].route.length,2)
    }
    elapse(15)
    for(let i=0;i<2;i++) {
      const sight=(await b.order({type:'claim',from:6,to:5})).field.workers[0]
      for(const key of ['auto','route','paths','duty','recalls']) assert.equal(sight[key],undefined)
    }
    await restart()
    elapse(11)
    const result=await b.state()
    assert.equal(result.nodes[4].owner,delegate?owner.id:rival.id)
    assert.equal(result.nodes[4].guard,delegate?0:1)
    if(!delegate) {
      assert.equal(result.field.workers[0],null)
      await b.order(worker('duty',{enabled:true}),409)
    }
  }
  elapse(133)
  const recovered=await a.state()
  const home=recovered.field.workers[0]
  assert.equal(recovered.tick,204)
  assert.equal(home.recalls,1)
  assert.equal(home.trips,2)
  assert.equal(home.earned,8)
  assert.ok(home.duty && home.auto && !home.away)
  assert.equal(recovered.nodes[4].guard,8)
})

test('four authenticated profiles can forward or divert the same relief after restoring a live convoy',async t=>{
  const {client,elapse,restart,backup}=await setup(t)
  const [a,b,c,d]=[client(),client(),client(),client()]
  const [donor,relay,recipient,rival]=await Promise.all([a.qualify(),b.qualify(),c.qualify(),d.qualify()])
  for(const [person,to] of [[a,2],[b,3],[c,7],[d,4]])await person.order({type:'found',to})
  const propose={type:'corridor',action:'offer',from:2,via:3,to:7}
  const step=(action,id=1)=>({type:'corridor',action,id})
  await b.order(propose,409)
  for(const [person,p] of [[a,donor],[c,recipient]]) {
    await b.order({type:'offer',to:p.id})
    await person.order({type:'accept',to:relay.id})
  }
  elapse(15)
  await d.order({type:'claim',from:4,to:8})
  elapse(75)
  await b.order({type:'supply',from:3,to:2})
  await b.order({...propose,recipient:rival.id},409)
  const offered=await b.order(propose)
  assert.equal(offered.me.corridor.travel,23)
  await b.order(propose,409)
  await a.order(step('send'),409)
  await d.order(step('decline'),409)
  await a.order(step('pledge'),409)
  const before=(await c.state()).me.stock
  const pledge={...step('pledge'),key:'reserve',stock:999}
  await c.order(pledge)
  assert.equal((await c.order(pledge)).me.stock,before-5)
  await c.order(step('pledge'),409)
  const send={...step('send'),key:'launch',arrival:91,guards:30}
  await a.order(send)
  const sent=await a.order(send)
  assert.equal(sent.me.corridor.eta,113)
  assert.equal(sent.routes.filter(r=>r.type==='relay').length,1)
  assert.equal(sent.nodes[1].guard,7)
  await c.order(step('decline'),409)
  await d.order(step('divert'),409)
  const external=await d.state()
  assert.equal(external.me.corridor,undefined)
  assert.ok(!external.routes.some(r=>r.type==='relay'))
  assert.ok(!JSON.stringify(external).includes('pledge'))
  elapse(1)
  for(let i=0;i<2;i++)await d.order({type:'claim',from:4,to:3})
  backup()
  for(const divert of [false,true]){
    if(divert) {
      elapse(-23)
      await restart(true)
    }
    elapse(6)
    assert.equal((await a.order(send)).me.corridor.arrival,101)
    if(divert) {
      await b.order(step('divert'))
      await b.order(step('divert'),409)
    }
    await restart()
    elapse(6)
    for(let i=0;i<2;i++)await d.order({type:'claim',from:8,to:7})
    elapse(2)
    await c.order({type:'claim',from:7,to:11})
    elapse(9)
    const region=await a.state()
    assert.equal(region.tick,114)
    assert.equal(region.nodes[2].owner,divert?relay.id:rival.id)
    assert.equal(region.nodes[6].owner,divert?rival.id:recipient.id)
    assert.equal(region.me.stock,divert?28:31)
    const dest=await c.state()
    assert.equal(dest.me.stock,divert?42:37)
    assert.equal(dest.me.pledge,undefined)
    assert.equal(dest.deals.length,divert?0:1)
    assert.equal(region.me.corridor,undefined)
    assert.equal(region.routes.some(r=>r.type==='relay'),false)
    const evidence=region.evidence.find(e=>e.id===relay.id)
    assert.equal(evidence.events[0].kind,divert?'diversion':'aid')
    await b.order(step('divert'),409)
  }
})
