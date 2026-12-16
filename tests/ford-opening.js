// Run with node tests/ford-lease.js --yield --opening. The only branches
// before harvest are ordinary player orders in the same closed world.
import assert from 'node:assert/strict'
import {copyFileSync} from 'node:fs'
import {journey} from '../server/corridor.js'
import {claimWatch} from '../src/frontier-laurel.js'

const site=(s,id)=>s.nodes.find(n=>n.id===id)
const attacks=s=>s.routes.filter(r=>r.to===27&&r.type==='claim')
const check=s=>{
  const f=s.grounds.find(g=>g.id===27)
  return claimWatch(s,site(s,27),f,f.workers[0],attacks(s))
}
const holdings=s=>s.nodes.filter(n=>n.owner===s.me.id).map(n=>n.id)

export async function opening({order,t,p,q,db,start,stop,send,compare,log}){
  const planted=order==='plant'
  const cases=planted?[['move',601,31],['hold',614,31],['moss',614,26],['late',622,31],['help',616,31]]:
    [['defer',614,31]]
  for(const [name,at,to] of cases){
    const a={...p},b={...q},tag='opening-'+name
    const helped=name==='help',early=name==='move'
    copyFileSync(db(order),db(tag))
    await start(tag,t+510)
    await compare(a,b,t+510)
    const read=sec=>send(b,t+sec)
    if(helped){
      await send(b,t+570,{type:'offer',to:a.id})
      await send(a,t+580,{type:'accept',to:b.id})
    }
    const observer=await compare(a,b,t+600),defender=await read(600)
    const incoming=check(defender)
    assert.equal(site(observer,31).guard,undefined)
    assert.equal(attacks(observer).length,helped?2:0)
    assert.equal(attacks(defender).length,planted?2:0)
    assert.equal(site(defender,31).guard,planted?2:12)
    if(planted)assert.match(incoming,/Brook has 2 guards.*leaves 3.*Keep 5.*rally for 12/)
    else assert.equal(incoming,undefined)
    const ready=await read(at),cue=check(ready)
    const from=site(ready,27),target=site(ready,to)
    if(planted&&!early){
      assert.equal(ready.me.relief,1)
      assert.equal(ready.me.milestones.rally.tick,t+612)
      assert.match(cue,/Moss 3 guards \(siege\).*11s/)
      assert.match(cue,/Brook [24] guards · 12s/)
      assert.match(cue,/5 stock and leaves 2/)
    }
    const launched=await send(b,t+at,{type:'claim',from:27,to})
    const arrives=at+journey(from,target)
    assert.equal(from.guard-site(launched,27).guard,5)
    assert.equal(ready.me.stock-launched.me.stock,5)
    assert.ok(launched.routes.some(r=>r.from===27&&r.to===to&&r.arrival===t+arrives))
    if(helped){
      const aid=await send(a,t+620,{type:'supply',from:28,to:27})
      assert.ok(aid.routes.some(r=>r.type==='supply'&&r.arrival===t+631))
    }
    const contact=holdings(await read(arrives))
    assert.deepEqual(contact,early?[31]:to===26?[26,27]:!planted||name==='late'?[27]:[27,31])
    await stop()
    await start(tag,t+650)
    await compare(a,b,t+650)
    const results=[]
    for(const sec of [852,960,1320]){
      await compare(a,b,t+sec)
      const now=await read(sec)
      results.push([holdings(now),now.me.stock])
    }
    assert.deepEqual(results[0][0],{move:[31],hold:[27,31],moss:[],late:[],help:[27,31],defer:[27]}[name])
    assert.deepEqual(results[1][0],{move:[31],hold:[31],moss:[],late:[],help:[27,31],defer:[27]}[name])
    assert.deepEqual(results[2],{move:[[31],36],hold:[[31],52],moss:[[],80],late:[[],80],help:[[31],68],defer:[[27],78]}[name])
    log('opening',{name,at,arrives,incoming,cue,contact,results})
    await stop()
  }
}
