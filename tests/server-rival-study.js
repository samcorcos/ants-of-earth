// node tests/server-rival-study.js [seeds] [path to comparison server/region.js]
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as live from '../server/region.js'

const count=Number(process.argv[2]||30)
function landing(api,seed,site){
  const w=api.createRegion(seed), human=api.register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    api.apply(w,human,{type:'yard',action})
  api.apply(w,human,{type:'found',to:site})
  return {w,human}
}
function openings(api) {
  const result={landings:0,retained:0,watched:0,canSweep:0,delayedLoss:0,fasterLoss:0}
  for(const seed of [42,...Array.from({length:count},(_,i)=>i+1).filter(s=>s!==42)])
    for(let site=50;site<60;site++){
      const {w,human}=landing(api,seed,site)
      result.landings++
      let seen=false
      const held=g=>g.nodes[site-1].owner===human.id
      while(w.tick<1200 && held(w)){
        api.advance(w,Math.min(15,1200-w.tick))
        if(!held(w) || seen || !w.watches?.some(a=>a.to===site)) continue
        result.watched++
        seen=true
        if(w.nodes[site-1].guard<2||human.stock<1) continue
        result.canSweep++
        const a=structuredClone(w), b=structuredClone(w)
        api.apply(b,b.players[human.id-1],{type:'sweep',to:site})
        for(let t=0;t<240;t+=5){
          api.advance(a,5)
          api.advance(b,5)
          if(held(a)!==held(b)){
            if(held(b))result.delayedLoss++
            else result.fasterLoss++
            break
          }
          if(!held(a))break
        }
      }
      if(held(w)) result.retained++
    }
  return result
}
function cost(api,seed) {
  const w=api.createRegion(seed)
  const start=performance.now(),cpu=process.cpuUsage()
  api.advance(w,86400)
  const ms=performance.now()-start
  const memory=w.players.filter(p=>p.recon).map(p=>p.recon)
  return {ms:Math.round(ms),cpuMs:Math.round(process.cpuUsage(cpu).user/1000),specialists:memory.length,bytes:JSON.stringify(memory).length}
}
const versions={live}
if(process.argv[3])versions.comparison=await import(pathToFileURL(resolve(process.argv[3])))
for(const [name,api] of Object.entries(versions))console.log(name,openings(api))
for(const seed of [42,1,2,3,4])
  for(const [name,api] of Object.entries(versions))console.log(seed,name,cost(api,seed))
