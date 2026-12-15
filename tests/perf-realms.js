// node tests/perf-realms.js OLD_DIRECTORY 120 1,4,8 trail.json guard.json ...
// Independent campaigns on one Node thread. Each node still runs all 30 Hz
// updates. Compare trusted local builds, including a midpoint client reload.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [other,duration,sizes,...files]=process.argv.slice(2)
const seconds=Number(duration),counts=sizes?.split(',').map(Number)
assert.ok(other&&seconds>0&&seconds%30===0&&counts?.every(n=>n>0&&Number.isInteger(n))&&files.length)
const hash=text=>createHash('sha256').update(text).digest('hex')
const saves=files.map(f=>readFileSync(f,'utf8'))
const old=pathToFileURL(resolve(other)+'/'),current=new URL('../',import.meta.url)
assert.notEqual(old.href,current.href)
console.log(JSON.stringify({node:process.version,seconds,counts,fixtures:saves.map(hash)}))

async function load(root){
  const {site,visit,advance,ours}=await import(new URL('src/campaign.js',root))
  const {step,command}=await import(new URL('src/sim.js',root))
  const {recordHistory}=await import(new URL('src/history.js',root))
  const restore=text=>{
    const {s,realm:w}=JSON.parse(text)
    site(w).sim=s
    return w
  }
  function snapshot(w){
    const s=site(w).sim,nodes=w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)
    return JSON.stringify({s,realm:{...w,nodes}})
  }
  function prepare(count){
    let worlds=Array.from({length:count},(_,i)=>restore(saves[i%saves.length]))
    const advanceTick=w=>{
      const s=site(w).sim
      assert.ok(!s.over)
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    // Offset repeated seeds so the workloads don't march in lockstep.
    for(const [i,w] of worlds.entries())for(let j=0;j<30*(30+i);j++)advanceTick(w)
    const sites=worlds.flatMap(ours),ants=sites.reduce((n,v)=>n+v.sim.ants.length,0)
    return {sites:sites.length,ants,window(elapsed){
      const start=process.cpuUsage(),wall=performance.now()
      for(let tick=0;tick<450;tick++){
        for(const [i,w] of worlds.entries()){
          if(tick===0){
            const live=ours(w)
            assert.ok(visit(w,live[(elapsed/15+i)%live.length].id))
            const s=site(w).sim
            const f=s.foods.find(f=>f.seen&&f.amount&&!f.heavy)
            if(f)command(s,{type:'food',id:f.id})
            else command(s,{type:'move',x:s.home.x+175,y:s.home.y+55})
          }else if(tick===180)command(site(w).sim,{type:'auto'})
          advanceTick(w)
        }
      }
      const {user,system}=process.cpuUsage(start)
      const timing={cpu:(user+system)/1000,wall:performance.now()-wall}
      const text=worlds.map(snapshot)
      if(elapsed+15===seconds/2)worlds=text.map(restore)
      return {...timing,states:text}
    }}
  }
  return prepare
}

const before=await load(old),after=await load(current)
for(const count of counts){
  const a=before(count),b=after(count)
  const digests=createHash('sha256')
  let base=0,candidate=0,baseWall=0,afterWall=0,wins=0
  for(let t=0;t<seconds;t+=15){
    const [x,y]=t%30?[a.window(t),b.window(t)]:[b.window(t),a.window(t)].reverse()
    for(let i=0;i<count;i++){
      assert.ok(x.states[i]===y.states[i],'Campaign '+i+' differs at '+(t+15)+' seconds')
      digests.update(x.states[i])
    }
    base+=x.cpu
    candidate+=y.cpu
    baseWall+=x.wall
    afterWall+=y.wall
    if(y.cpu<x.cpu)wins++
  }
  console.log(JSON.stringify({count,sites:a.sites,ants:a.ants,beforeMs:Math.round(base),afterMs:Math.round(candidate),
    beforeWall:Math.round(baseWall),afterWall:Math.round(afterWall),wins,windows:seconds/15,
    savedPercent:+(100*(1-candidate/base)).toFixed(2),
    cpuMsPerTick:+(candidate/(30*seconds)).toFixed(4),digest:digests.digest('hex')}))
}
