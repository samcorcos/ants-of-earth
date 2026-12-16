// Reproduce the seeded Ford experiment with two local HTTP sessions.
// Add --pact to test consent, relief timing and two clients sharing the cost.
// Add --yield to play through both layers of Laurel's recovery.
// Add --neighbors for a second active player at the end of the truce.
// Add --day for 25 hours of observation or --return for the paired next orders.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fordReturn,riverAdvice,seedHandoff} from '../src/frontier-sunrise.js'
import {lastPlanting} from './ford-yield.js'
import {createFrontier} from '../server/index.js'

const planting=process.argv.includes('--yield')||process.argv.includes('--pact')
const neighbors=planting||process.argv.includes('--neighbors')
const returns=process.argv.includes('--return')
const day=returns||process.argv.includes('--day')
const folder=mkdtempSync(join(tmpdir(),'ants-ford-'))
const db=tag=>join(folder,tag+'.db')
const worker=s=>s.grounds?.find(g=>g.id===27)?.workers[1]
const ford=s=>s.nodes.find(n=>n.id===28)
const ledge={x:712,y:107},seed={x:712,y:205}
const log=(event,values)=>console.log(event,JSON.stringify(values))
let clock=0,server
async function start(tag,t){
  clock=t
  const api=createFrontier({path:db(tag),seed:2654435761,now:()=>1000000+clock})
  server=api.server
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
}
async function stop(){
  if(!server)return
  const done=once(server,'close')
  server.close()
  await done
  server=null
}

async function send(p,t,cmd){
  assert.ok(t>=clock)
  clock=t
  const route=!p.cookie?'join':cmd?'order':'state'
  const headers={'X-Ants-Region':'2','Content-Type':'application/json'}
  if(p.cookie)headers.Cookie=p.cookie
  const post=route!=='state'
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{
    headers,method:post?'POST':'GET',body:post?JSON.stringify({key:p.key,...cmd}):undefined
  })
  const data=await r.json()
  assert.equal(r.status,200,data.error)
  if(!p.cookie)p.cookie=r.headers.get('set-cookie').split(';')[0]
  p.key=data.me.orderKey
  assert.equal(data.tick,t)
  return data
}
const forage=(p,t,action,extra)=>send(p,t,{type:'forage',to:28,ground:27,action,...extra})

async function open(){
  await start('base',0)
  const a={},b={}
  for(const [p,to] of [[a,2],[b,13]]){
    await send(p,0)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])await send(p,0,{type:'yard',action})
    const s=await send(p,0,{type:'found',to})
    p.nursery=s.me.home
    p.id=s.me.id
  }
  const r=await send(a,2670)
  const g=r.me.grants.find(o=>o.id===28)
  assert.ok(r.me.recovering&&g)
  const paid=await send(a,2670,{type:'resettle',to:28,host:g.host,tenure:g.tenure})
  assert.equal(r.me.stock-paid.me.stock,20)
  assert.equal(paid.me.returnSite.until,2970)
  await forage(a,2670,'move',seed)
  await forage(a,2680,'teach')
  const stood=await send(a,2933)
  assert.deepEqual(worker(stood).route,[seed])
  assert.equal(worker(stood).runs,3)
  const seen=await send(b,2933)
  assert.equal(ford(seen).owner,a.id)
  assert.equal(worker(seen)?.route,undefined)
  log('lease',{partner:g.partner,tenure:g.tenure,host:g.host,player:a.id,stock:stood.me.stock,
    observer:b.id,observerOffers:seen.me.grants?.map(o=>o.id)})
  await stop()
  return {a,b,host:g.host}
}

// Always let the second profile observe first on a cold replay. Compare
// the same gate while keeping the first profile's private route hidden.
async function compare(p,q,t){
  const other=await send(q,t),s=await send(p,t)
  assert.equal(ford(s).owner,ford(other).owner)
  assert.equal(worker(other)?.route,undefined)
  const seed=s.me.milestones?.seed
  if(seed)assert.ok(!JSON.stringify(other).includes(seed.text))
  assert.deepEqual(s.me.home,p.nursery)
  assert.deepEqual(other.me.home,q.nursery)
  if(t===3101||t===89070)log('clients',{t,owners:[ford(s).owner,ford(other).owner],
    nurseries:[s,other].map(v=>[v.me.home.brood,v.me.home.guards]),
    observerKnowsRoute:!!worker(other)?.route})
  return s
}
function describe(mode,s){
  const {owner,guard}=ford(s),a=worker(s)
  log(mode,{t:s.tick,owner,guard,yield:ford(s).yield,stock:s.me.stock,until:s.me.returnSite?.until,
    truce:s.me.returnSite?.until>s.tick,food:[s.me.food.gross,s.me.food.demand],runs:a?.runs,earned:a?.earned,auto:a?.auto,report:a?.report,
    inbound:s.routes.filter(r=>r.to===28).map(r=>[r.type,r.owner,r.arrival])})
}

// Keep the long no-order comparison intact. Try the following orders
// on a closed copy of the database at the instant Mallow's truce ends.
function advice(s){
  const f=s.grounds.find(g=>g.id===27)
  return fordReturn(s,ford(s),f,worker(s),s.routes.find(r=>r.to===28&&r.type==='raid'))
}

async function nextChoice(mode,base){
  const trained=mode==='teach'
  for(const order of trained?['trained']:['early','scout-first','teach-first','guard','nurses','scout-44','scout-45']){
    const file='return-'+order
    copyFileSync(db(mode),db(file))
    const p={...base.a},q={...base.b}
    await start(file,89070)
    let s=await compare(p,q,89070)
    assert.deepEqual([s.me.stock,ford(s).guard,ford(s).siegeUntil],[80,10,89084])
    assert.ok(s.routes.some(r=>r.type==='raid'&&r.from===9&&r.to===28&&r.arrival===89129))
    const scout=t=>send(p,t,{type:'watch',from:28,to:9})
    const proved=s=>s.me.skill?.roads?.from===28
    assert.equal(proved(s),trained)
    if(trained)assert.equal(advice(s),undefined)
    else assert.match(advice(s),/Teach the ledge first/)
    if(order==='scout-44'||order==='scout-45'){
      const open=order==='scout-44',time=open?89114:89115
      await forage(p,89073,'teach')
      assert.match(advice(await send(p,time)),open?/scout to Willow bend/:/attack is due by her next departure/)
      await scout(time)
      const back=await compare(p,q,89128)
      assert.equal(proved(back),open)
      const hit=await compare(p,q,89130)
      assert.equal(proved(hit),open)
      log('boundary',{order,at:time,canRear:proved(back),stock:hit.me.stock,guards:ford(hit).guard})
      await stop()
      continue
    }
    if(order==='nurses'){
      await send(p,89073,{type:'duty',action:'start',to:28})
      await forage(p,89080,'teach')
      s=await compare(p,q,89098)
    }else if(!trained){
      if(order==='scout-first'){
        await scout(89087)
        await forage(p,89091,'teach')
      }else{
        const taught=await forage(p,89073,'teach')
        assert.match(advice(taught),/Siege holds her for 11s/)
        if(order==='guard')await forage(p,89075,'duty',{enabled:true})
        if(order==='teach-first'){
          const clear=await send(p,89085)
          assert.match(advice(clear),/scout to Willow bend costs 1 stock and 1 guard/)
        }
        const away=await scout(order==='early'?89077:89090)
        if(order==='teach-first')assert.match(advice(away),/Pantry space available/)
        if(order==='guard')assert.equal(advice(away),undefined)
      }
      s=await send(p,89107)
      if(order==='teach-first'){
        assert.equal(worker(s).load,3)
        await stop()
        await start(file,89113)
      }
      s=await compare(p,q,89113)
    }
    if(order==='scout-first')assert.match(advice(s),/Seed delivered · \+0 stock/)
    const earned=trained||order==='teach-first'||order==='nurses'
    log('return',{order,t:s.tick,runs:worker(s).runs,earned:worker(s).earned,
      stock:s.me.stock,guards:ford(s).guard,canRear:proved(s),report:worker(s).report})
    assert.equal(proved(s),earned)
    if(order==='scout-first'){
      const called=await send(p,89116,{type:'duty',action:'start',to:28})
      assert.match(advice(called),/East seed in 11s/)
      const late=await compare(p,q,89218)
      assert.ok(proved(late))
      assert.equal(worker(late).runs,5)
      log('retry',{order,t:late.tick,stock:late.me.stock,canRear:proved(late)})
    }
    if(earned){
      assert.equal(advice(s),undefined)
      const time=trained?89073:order==='nurses'?89108:89120
      const before=await send(p,time)
      const paid=await send(p,time,{type:'rear',to:28,source:'sun'})
      const {born,bias}=ford(paid).family.brood
      assert.equal(paid.me.stock,before.me.stock-8)
      assert.equal(ford(paid).guard,ford(before).guard-2)
      const adult=await compare(p,q,born)
      assert.equal(ford(adult).family.generation,1)
      log('daughter',{order,time,born,bias,stock:paid.me.stock,guards:ford(paid).guard})
    }
    await stop()
  }
}

// Both people act after the truce. Their orders are ordinary HTTP orders.
// All branches share the same stored occupation, weather and daughter.
async function nextNeighbors(base){
  const t=89070
  const ground=s=>s.grounds.find(g=>g.id===27)
  const laurel=s=>s.nodes.find(n=>n.id===27)
  const other=s=>ground(s).workers[0]
  const clue=s=>riverAdvice({querySelector:()=>null},{f:ground(s),tick:s.tick},laurel(s),other(s))
  for(const keep of [false,true]){
    const stage=keep?'keeper':'handoff',p={...base.a},q={...base.b}
    copyFileSync(db('once'),db(stage))
    await start(stage,t)
    await compare(p,q,t)
    await forage(p,t+3,'teach')
    await send(p,t+20,{type:'watch',from:28,to:9})
    const born=await send(p,t+50,{type:'rear',to:28,source:'sun'})
    const n=ford(born),brood=n.family.brood
    assert.match(seedHandoff(ground(born),1,worker(born),brood),/Worker 2 by 1s in Dry · tied in Wet/)
    if(keep)await forage(p,t+54,'retain',{enabled:true,generation:brood.generation,occupation:n.occupation??0})
    const grant=(await send(q,t+60)).me.grants.find(o=>o.id===26)
    assert.equal(grant.partner,'Mallow')
    await send(q,t+60,{type:'resettle',to:26,host:grant.host,tenure:grant.tenure})
    await send(q,t+63,{type:'forage',ground:25,to:26,action:'move',...seed})
    await send(q,t+65,{type:'forage',ground:25,to:26,action:'scatter',enabled:true})
    assert.equal((await send(q,t+80)).me.returnSite.seeded,t+73)
    // Even a neighboring player cannot see this attack until a scout arrives.
    await send(q,t+140,{type:'watch',from:26,to:27})
    await send(p,t+150,{type:'claim',from:28,to:27})
    const scout=r=>r.from===28&&r.to===27&&r.type==='claim'
    assert.ok(!(await send(q,t+150)).routes.some(scout))
    const seen=await send(q,t+152)
    assert.equal(seen.me.watch.to,27)
    assert.equal(seen.routes.find(scout).arrival,t+161)
    for(const sec of [155,159])await send(q,t+sec,{type:'claim',from:26,to:27})
    const taken=await compare(p,q,t+170)
    assert.equal(laurel(taken).owner,q.id)
    assert.deepEqual(worker(taken).route,[ledge,seed])
    assert.equal(worker(taken).cohort?.generation??0,keep?0:1)
    const watch=await send(p,t+230,{type:'duty',action:'start',to:28})
    assert.equal(worker(watch).earned,6)
    await stop()

    for(const path of keep?['race','late']:['race','early','tie','west','retry']){
      const tag=stage+'-'+path,a={...p},b={...q}
      copyFileSync(db(stage),db(tag))
      await start(tag,t+234)
      await compare(a,b,t+234)
      const west={x:188,y:205}
      const lead=(at,point)=>send(b,t+at,{type:'forage',ground:27,to:27,action:'move',...point})
      await lead(234,path==='west'?west:{x:712,y:56})
      await send(b,t+237,{type:'forage',ground:27,to:27,action:'scatter',enabled:true})
      const first=await send(b,t+249)
      assert.equal(worker(first).cohort,undefined)
      assert.equal(worker(first).route,undefined)
      if(path==='early')await lead(250,seed)
      const seen=await send(b,t+256)
      if(path!=='early'){
        assert.deepEqual(worker(seen).leg.to,ledge)
        const view=other(await send(a,t+256))
        if(path!=='west')assert.deepEqual([view.x,view.y],[712,56])
        assert.equal(view.scatter,undefined)
        assert.equal(worker(seen).route,undefined)
        if(path!=='west')await lead(path==='tie'?256:path==='late'?258:257,seed)
      }
      const picked=await compare(a,b,t+261)
      const wins=path==='early'||path==='tie'||keep&&path==='race'
      assert.equal(other(picked).route,undefined)
      assert.equal(other(picked).report,undefined)
      assert.equal(other(picked).load===3,wins)
      assert.equal(worker(picked).load===3,!wins)
      const missed=await send(b,t+280)
      if(!wins&&path!=='west')assert.match(clue(missed),/west seed is ready/)
      if(path==='retry')await lead(280,west)
      const held=await compare(a,b,t+291)
      const due=laurel(held).ground.until-t
      const sown=wins||path==='retry'
      assert.equal(due,path==='west'?43470:sown?390:1590)
      await stop()
      if(planting&&path==='retry')await lastPlanting({tag,t,a,b,db,start,stop,send,compare,log})
      await start(tag,t+391)
      const result=await compare(a,b,t+391),home=await send(b,t+391)
      const layers=sown||path==='west'?2:1
      assert.equal(laurel(result).yield,layers)
      assert.equal(laurel(home).yield,layers)
      if(layers===2)assert.match(clue(home),/Another layer/)
      log('neighbors',{stage,path,seed:wins?'Laurel':'Ford',due,layers,
        stock:[result.me.stock,home.me.stock],earned:worker(result).earned})
      await stop()
    }
  }
}

async function branch(mode,base){
  // The server is closed before every file copy. The branches contain
  // identical orders through 2933, including the funded transfer.
  copyFileSync(db('base'),db(mode))
  const p={...base.a},q={...base.b},turn=mode==='teach'||mode==='once'
  await start(mode,2933)
  await send(p,2933)
  if(turn){
    const first=await forage(p,2933,'move',ledge)
    assert.deepEqual(worker(first).leg.to,ledge)
    await forage(p,2936,'scatter',{enabled:true})
    await forage(p,2939,'move',seed)
  }else if(mode==='scatter'||mode==='manual'){
    if(mode==='manual')await forage(p,2933,'move',seed)
    const first=await forage(p,2933,'scatter',{enabled:true})
    assert.deepEqual(worker(first).leg.to,seed)
  }
  const crossing=worker(await send(p,2944))
  if(turn)assert.deepEqual(crossing.leg.to,ledge)
  log('restart',{mode,t:2944,load:crossing.load,goal:crossing.leg?.to})
  await stop()
  await start(mode,2949)
  const arrival=await compare(p,q,2949)
  assert.equal(arrival.me.returnSite.seeded,turn?2949:undefined)
  assert.equal(arrival.me.returnSite.until,turn?89070:2970)
  if(!turn)assert.match(worker(arrival).report,/Sunrise flood/)
  if(mode==='teach')await forage(p,2951,'teach')
  const pending=await send(p,3100)
  const claims=pending.routes.filter(r=>r.to===28&&r.type==='claim'&&r.owner===base.host)
  assert.deepEqual(claims.map(r=>r.arrival),turn?[]:[3101,3101])
  describe(mode,pending)
  const end=await compare(p,q,3101)
  assert.equal(ford(end).owner,turn?p.id:base.host)
  if(!turn){
    const mark=end.me.milestones?.seed
    if(mode==='idle')assert.equal(mark,undefined)
    else{
      assert.deepEqual([mark.site,mark.region,mark.tick],[28,2,2940])
      assert.match(mark.text,mode==='manual'?/straight crossing/:/taught trail/)
      log('private',{mode,...mark})
    }
  }
  describe(mode,end)
  const later=await compare(p,q,3450)
  assert.equal(ford(later).yield,turn?2:1)
  if(turn){
    assert.deepEqual(worker(later).route,[ledge,seed])
    assert.equal(worker(later).runs,mode==='teach'?14:3)
  }
  describe(mode,later)
  await stop()
  if(day&&turn||neighbors&&mode==='once'){
    // Advance with no new orders. A cold request from the observer
    // drives each replay. The recovering client then reads that result.
    for(const t of [6270,24270,45870,67470,89069,89070,89100,89129,89130,89670,92670]){
      await start(mode,t)
      const s=await compare(p,q,t)
      describe(mode,s)
      await stop()
      if(returns&&t===89070)await nextChoice(mode,base)
      if(neighbors&&mode==='once'&&t===89070)await nextNeighbors(base)
    }
  }
}

try{
  const base=await open()
  for(const mode of neighbors&&!day?['once']:['idle','scatter','manual','teach','once'])await branch(mode,base)
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
