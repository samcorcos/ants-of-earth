// node tests/load-landings.js [path to comparison server/region.js]
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import * as live from '../server/region.js'

function simulate(api,seed,interval) {
  let w=api.createRegion(seed)
  const result={seed,interval,late:0,options:0,expand:0,partner:0,lowYield:0,retained:0,pairs:0,losses:0,repeated:0,cold:0}
  const players=[]
  // All founders use the same public geography in both runs. Look for an
  // unclaimed neighbor, then a potential partner and productive habitat.
  function choose(p){
    const wild=w.nodes.filter(n=>!n.owner)
    const choices=wild.map(n=>{
      const neighbors=n.links.map(id=>w.nodes[id-1])
      const expand=wild.length>1 && neighbors.some(n=>!n.owner)
      const partner=neighbors.some(n=>n.owner && !w.players[n.owner-1].ai)
      const tie=(Math.imul(n.id+p.id*421,2654435761)>>>0)/2**32
      return {n,expand,partner,score:10*Number(expand)+5*Number(partner)+n.yield+tie}
    })
    return {options:wild.length,...choices.sort((a,b)=>b.score-a.score)[0]}
  }
  function found(person){
    const p=w.players[person.id-1]
    if(p.stock<8) return
    const {n,partner,expand,options}=choose(p)
    if(person.late && person.losses===0){
      if(api===live) {
        const view=api.snapshot(w,p,'home')
        assert.equal(view.me.landing.id,n.id)
        assert.equal(view.me.landing.expand,expand)
        assert.equal(view.me.landing.partner,partner)
      }
      result.late++
      result.options+=options
      if(expand) result.expand++
      if(partner) result.partner++
      if(n.yield<2) result.lowYield++
    }
    api.apply(w,p,{type:'found',to:n.id})
    person.away=false
  }
  function join(late) {
    const p=api.register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
      api.apply(w,p,{type:'yard',action})
    const person={id:p.id,late,losses:0}
    players.push(person)
    found(person)
    api.apply(w,p,{type:'outpost',enabled:true})
  }
  function wait(seconds) {
    while(seconds>0){
      const step=Math.min(60,seconds)
      api.advance(w,step)
      seconds-=step
      const alive=new Set(w.nodes.map(n=>n.owner))
      for(const person of players) if(!alive.has(person.id)){
        if(!person.away) person.losses++
        person.away=true
        found(person)
      }
    }
  }
  for(let i=0;i<128;i++) join(false)
  wait(3600)
  w=JSON.parse(JSON.stringify(w))
  for(let i=0;i<128;i++) {
    if(i && i%8===0)wait(interval)
    join(true)
  }
  wait(3600)
  for(const p of players.filter(p=>p.late)){
    const sites=w.nodes.filter(n=>n.owner===p.id)
    if(!p.losses)result.retained++
    if(p.losses>1)result.repeated++
    result.losses+=p.losses
    if(sites.length>=2)result.pairs++
    if(!sites.length)result.cold++
  }
  result.options/=result.late
  return {...result,sites:w.nodes.length,regions:w.regions.length}
}
const versions={live}
if(process.argv[2])versions.baseline=await import(pathToFileURL(resolve(process.argv[2])))
for(const [name,api] of Object.entries(versions)){
  const runs=[]
  for(const seed of [42,1,2]) for(const interval of [0,60,300])runs.push(simulate(api,seed,interval))
  console.log(name)
  console.table(runs)
  console.log(Object.fromEntries(['late','expand','partner','lowYield','retained','pairs','losses','repeated','cold']
    .map(k=>[k,runs.reduce((n,r)=>n+r[k],0)])))
}
