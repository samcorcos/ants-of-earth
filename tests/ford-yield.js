// Optional continuation of ford-lease.js --yield. Start with the west
// retry in the two-player contest. Copy only closed test databases.
import assert from 'node:assert/strict'
import {copyFileSync} from 'node:fs'
import {pactChoices} from './ford-pact.js'
import {lastLayer,nurseWatch} from '../src/frontier-laurel.js'

const site=s=>s.nodes.find(n=>n.id===27)
const field=s=>s.grounds.find(f=>f.id===27)
const carrier=s=>field(s).workers[0]
const threats=s=>s.routes.filter(r=>r.to===27&&['claim','raid'].includes(r.type))
const growing=s=>lastLayer(s,site(s),field(s),carrier(s))
const defense=s=>nurseWatch(s,site(s),field(s),carrier(s),threats(s))

export async function lastPlanting({tag,t,a,b,db,start,stop,send,compare,log}){
  const west=(p,sec,action,extra)=>send(p,t+sec,{type:'forage',to:27,ground:27,action,...extra})
  copyFileSync(db(tag),db('west'))
  await start('west',t+295)
  await compare(a,b,t+295)
  await west(b,295,'teach')
  const open=await send(b,t+390)
  assert.match(growing(open),/Yield 2 → 3 may draw raids/)
  const seed=await send(b,t+410)
  assert.equal(carrier(seed).load,2)
  assert.equal(carrier(seed).leg.end,t+415)
  assert.equal(threats(seed).length,0)
  assert.deepEqual([site(seed).guard,seed.me.stock],[11,80])
  assert.match(growing(seed),/Brook 12/)
  assert.match(growing(seed),/Root bridge 10/)
  assert.match(growing(seed),/unloads in 5s/)
  log('west',{report:carrier(seed).report,cue:growing(seed)})
  await stop()

  for(const order of ['defer','plant','nurses','late','repeat','repeat-nurses']){
    const p={...a},q={...b}
    copyFileSync(db('west'),db(order))
    await start(order,t+410)
    await compare(p,q,t+410)
    const read=sec=>send(q,t+sec)
    const shift=sec=>send(q,t+sec,{type:'duty',to:27,action:'start'})
    const deferred=order==='defer'
    if(deferred){
      const off=await west(q,410,'scatter',{enabled:false})
      assert.match(growing(off),/Scattering off/)
    }
    const home=await read(416)
    assert.match(carrier(home).report,deferred?/\+0 stock/:/Viable seed scattered/)
    if(!order.startsWith('repeat'))await west(q,420,'home')
    const before=await read(509)
    assert.deepEqual([site(before).guard,before.me.stock,site(before).yield,
      carrier(before).runs,carrier(before).earned],[12,80,2,3,2])
    const rain=await read(510)
    assert.equal(site(rain).yield,deferred?2:3)
    const routes=s=>threats(s).map(r=>[r.type,r.from,r.arrival-t])
    assert.deepEqual(routes(rain),deferred?[]:[['raid',10,592]])
    if((deferred||order==='plant')&&process.argv.includes('--opening')){
      await stop()
      const {opening}=await import('./ford-opening.js')
      await opening({order,t,p,q,db,start,stop,send,compare,log})
      await start(order,t+510)
      await compare(p,q,t+510)
    }
    const warning=await read(780)
    if(!deferred)assert.match(defense(warning),/2 raids.*Call nurses/)
    if(order==='plant'&&process.argv.includes('--pact')){
      await stop()
      await pactChoices({t,p,q,db,start,stop,send,compare,log})
      await start(order,t+780)
      await compare(p,q,t+780)
    }
    if(order.endsWith('nurses'))await shift(800)
    if(order==='late')await shift(833)
    const attack=await read(840)
    const waves=routes(attack).filter(r=>r[0]==='claim'&&r[2]===852)
    const both=await compare(p,q,t+852)
    const held=site(both).owner===b.id
    assert.equal(held,deferred||order.endsWith('nurses'))
    assert.equal(waves.length,held?0:2)
    const end=await compare(p,q,t+1320)
    const result=await read(1320)
    if(held)assert.equal(site(end).owner,b.id)
    log('layer',{order,raids:routes(warning),guards:site(attack).guard,waves:waves.length,
      owner:site(both).owner,later:site(end).owner,stock:result.me.stock,calls:result.me.duty?.calls})
    await stop()
  }
}
