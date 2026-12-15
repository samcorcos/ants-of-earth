// node tests/frontier-weeks.js 42 8 14 ordinary|passive|plant
import {createFrontier} from '../server/index.js'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
let now=100
import {tmpdir} from 'node:os'
const root=mkdtempSync(join(tmpdir(),'world-study-'))
const seed=Number(process.argv[2]??42)
const path=join(root,'region.db')
let server
async function boot(){
 server=createFrontier({path,seed,now:()=>now}).server
 server.listen(0,'127.0.0.1');await once(server,'listening')
}
async function stop(){
 server.close();await once(server,'close')
}
async function issue(c,cmd){
 const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+(cmd?'order':c.cookie?'state':'join'),{
 method:cmd||!c.cookie?'POST':'GET',headers:{Cookie:c.cookie??'','Content-Type':'application/json'},body:cmd?JSON.stringify({...cmd,key:c.key}):!c.cookie?'{}':undefined})
 const s=await r.json()
 if(!r.ok)throw Error(JSON.stringify(s))
 c.cookie??=r.headers.get('set-cookie').split(';')[0]; c.key=s.me.orderKey
 return s
}
await boot()
const db=new DatabaseSync(path)
const read=()=>JSON.parse(db.prepare('SELECT data FROM region').get().data)
const clients=Array.from({length:Number(process.argv[3]??8)},()=>({}))
for(const [i,c] of clients.entries()){
 let s=await issue(c)
 for(const action of ['forage','defend','defend','nurse','nurse','nurse'])s=await issue(c,{type:'yard',action})
 const n=s.nodes.find(n=>n.region===i%16&&!n.owner)??s.nodes.find(n=>!n.owner)
 await issue(c,{type:'found',to:n.id})
}
const mode=process.argv[5]??'ordinary'
const days=Number(process.argv[4]??14)
let previous=read()
let held=0
for(let d=1;d<=days;d++){
 await stop()
 now+=86400
 await boot()
 let s=await issue(clients[0])
 const w=read()
 const owners=new Map()
 for(const n of w.nodes)owners.set(n.owner,(owners.get(n.owner)||0)+1)
 const ai=[...owners].filter(([k])=>k&&w.players[k-1].ai).sort((a,b)=>b[1]-a[1])
 const players=[...owners].filter(([k])=>k&&!w.players[k-1].ai)
 held+=players.length
 let metrics={granted:0,planted:0,landed:0}
 const out=JSON.stringify({d,seed,tick:s.tick,alive:ai.length,max:ai[0],top3:ai.slice(0,3).reduce((n,[,k])=>n+k,0),wild:owners.get(0),players:players.length,change:w.nodes.filter((n,i)=>n.owner!==previous.nodes[i]?.owner).length,routes:w.routes.length,damage:w.nodes.filter(n=>n.ground).length,stock:s.me.stock})
 previous=w
 // Rejoin after work and try the current ordinary recommendation.
 for(const c of clients){
  const t=await issue(c)
  if(t.nodes.some(n=>n.owner===t.me.id)||t.me.stock<8)continue
  const g=t.me.grants?.[0]
  if(mode!=='ordinary'&&t.me.stock>=20&&g){
   const land=await issue(c,{type:'resettle',to:g.id,host:g.host,tenure:g.tenure})
   metrics.granted++
   if(mode==='plant'){
    const f=[land.field,land.shore,...(land.grounds??[])].find(f=>f?.sites.includes(g.id))
    const i=f.sites.indexOf(g.id), food=f.crops[1+i%2]
    const command={type:'forage',to:g.id,ground:f.id}
    await issue(c,{...command,action:'scatter',enabled:true})
    await issue(c,{...command,action:'move',x:food.x,y:food.y})
   }
   continue
  }
  const n=t.me.landing??t.nodes.find(n=>!n.owner)
  if(n)metrics.landed++
  if(n)await issue(c,{type:'found',to:n.id})
 }
 now+=30
 const after=await issue(clients[0])
 metrics.planted=read().players.filter(p=>p.returnSite?.seeded>after.tick-30).length
 console.log(out.slice(0,-1)+','+JSON.stringify(metrics).slice(1))
 now-=30
}
await stop(); db.close()
rmSync(root,{recursive:true,force:true})

console.log({mode,held,observations:days*clients.length})
