// node tests/load-grounds.js [path to previous server/region.js] [hours]
// One process. All stock and trail teaching from ordinary player commands.
import * as live from '../server/region.js'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const previous=process.argv[2] && process.argv[2]!=='-' && await import(pathToFileURL(resolve(process.argv[2])))
const hours=Number(process.argv[3]||6)
const size=x=>Buffer.byteLength(JSON.stringify(x))
function play(api,on){
  let w=api.createRegion(42)
  const start=process.cpuUsage()
  const clock=()=>{const cpu=process.cpuUsage(start);return Math.round((cpu.user+cpu.system)/1000)}
  let commands=0,trained=0,residents=0,atHome=0
  const people=[]
  function join(){
    const p=api.register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])api.apply(w,p,{type:'yard',action})
    const initial=api.snapshot(w,p,'home')
    const id=initial.me.landing?.id??w.nodes.filter(n=>!n.owner).sort((a,b)=>b.yield-a.yield)[0].id
    api.apply(w,p,{type:'found',to:id})
    api.apply(w,p,{type:'outpost',enabled:true})
    people.push(p.id)
  }
  for(let i=0;i<128;i++)join()
  api.advance(w,3600)
  w=JSON.parse(JSON.stringify(w))
  for(let i=0;i<128;i++)join()
  const starters=[]
  for(const i of people){
    const p=w.players[i-1]
    const s=api.snapshot(w,p,'home')
    let found=false
    for(const f of s.grounds??[]){
      for(const [j,to] of f.sites.entries()){
        const n=w.nodes[to-1]
        if(n.owner!==p.id||n.guard<2)continue
        found=true
        if(f.sites.some(id=>w.nodes[id-1].owner&&w.nodes[id-1].owner!==p.id))residents++
        if(on){
          const {x,y}=f.crops[1+j%2]
          api.apply(w,p,{type:'forage',to,ground:f.id,action:'move',x,y})
          starters.push([i,to]);commands++
        }
      }
    }
    if(found)atHome++
  }
  api.advance(w,10)
  for(const [i,to] of starters){
    const p=w.players[i-1]
    const f=api.snapshot(w,p,'home').grounds?.find(f=>f.sites.includes(to))
    const a=f?.workers[f.sites.indexOf(to)]
    if(a?.route.length&&!a.away){api.apply(w,p,{type:'forage',ground:f.id,action:'teach',to});trained++}
  }
  const initialCpu=clock(),world=size(w),grounds=size(w.grounds??{}),groups=Object.keys(w.grounds??{}).length
  const snapshots=people.map(i=>size(api.snapshot(w,w.players[i-1],'home'))).sort((a,b)=>a-b)
  const snapshotCpu=clock()-initialCpu
  console.log({on,occupiedProfiles:atHome,contestedPosts:residents,commands,trained,nodes:w.nodes.length,groups,world,grounds,p95:snapshots[243],snapshotCpu})
  const saved=JSON.stringify(w)
  const play=clock()
  for(let h=1;h<=hours;h++){
    api.advance(w,3600)
    const workers=Object.values(w.grounds??{}).flatMap(f=>f.workers.filter(Boolean))
    console.log({h,elapsedCpu:clock()-play,workers:workers.length,auto:workers.filter(a=>a.auto).length,
      trips:workers.reduce((sum,a)=>sum+a.trips,0),world:size(w),grounds:size(w.grounds??{})})
    w=JSON.parse(JSON.stringify(w))
  }
  if(on){
    const replay=JSON.parse(saved)
    api.advance(replay,hours*3600)
    assert.deepEqual(w,JSON.parse(JSON.stringify(replay)))
  }
  return w
}
const before=previous&&play(previous,false)
const after=play(live,false)
if(before)assert.deepEqual(before,after)
play(live,true)
