// Optional pact branches from the last planting in ford-lease.js.
// Both clients control their own actions and have separate order keys.
import assert from 'node:assert/strict'
import {copyFileSync} from 'node:fs'
import {journey} from '../server/corridor.js'
import {supplyTerms} from '../src/frontier-aid.js'

const site=(s,id)=>s.nodes.find(n=>n.id===id)
const timing=s=>{
  const from=site(s,28),to=site(s,27)
  return supplyTerms(s,from,to,journey(from,to))
}
const visible=s=>s.routes.filter(r=>r.to===27&&r.type==='raid')

export async function pactChoices({t,p,q,db,start,stop,send,compare,log}){
  for(const [name,first] of [['single',802],['two',802],['together',802],['edge',840],['tie',841],['late',842]]){
    const a={...p},b={...q}
    copyFileSync(db('plant'),db(name))
    await start(name,t+780)
    const shared=await compare(a,b,t+780)
    assert.equal(timing(shared),'')
    await send(b,t+780,{type:'offer',to:a.id})
    const pending=await send(a,t+782)
    assert.equal(timing(pending),'')
    assert.equal(visible(pending).length,0)
    const allied=await send(a,t+788,{type:'accept',to:b.id})
    assert.match(timing(allied),/7s after 1 raid and 33s before 1 raid/)
    assert.equal(visible(allied).length,2)
    assert.equal(allied.players.find(r=>r.id===b.id).stock,undefined)

    const help=async sec=>{
      const before=await send(a,t+sec)
      const after=await send(a,t+sec,{type:'supply',from:28,to:27})
      const trip=after.routes.find(r=>r.type==='supply'&&r.from===28&&r.to===27)
      assert.equal(trip.arrival,t+sec+11)
      assert.equal(after.me.stock,before.me.stock-5)
      assert.equal(site(after,28).guard,site(before,28).guard-5)
      return timing(before)
    }
    const cue=await help(first)
    assert.match(cue,first===802?/19s before 1 raid/:first===840?/1s before 2 claims/:
      first===841?/tie 2 claims in 11s.*Earlier orders arrive first/:/1s after 2 claims/)
    const contact=await compare(a,b,t+852)
    assert.equal(site(contact,27).owner===b.id,first<=840)
    if(name==='edge')assert.equal(site(contact,27).guard,1)
    if(name==='two')await help(855)
    if(name==='together')await send(b,t+860,{type:'duty',action:'start',to:27})
    await stop()
    await start(name,t+912)
    const next=await compare(a,b,t+912)
    assert.equal(site(next,27).owner===b.id,['two','together'].includes(name))
    const end=await compare(a,b,t+1320)
    assert.equal(site(end,27).owner===b.id,name==='together')
    assert.equal(site(end,28).owner,a.id)
    const recipient=await send(b,t+1320)
    log('pact',{name,first,cue,owners:[contact,next,end].map(s=>site(s,27).owner),
      calls:[end.me.duty?.calls,recipient.me.duty?.calls]})
    await stop()
  }
}
