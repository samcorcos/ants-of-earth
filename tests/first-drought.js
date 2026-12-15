// From a seven-site trail victory, use tests/empire.js with pledge.
// node tests/first-drought.js /tmp/pledged.json [none|garden|creek|home|all] [seconds] [delay] [snapshot-file]
import {readFileSync,writeFileSync} from 'node:fs'
import {order,site,visit,workers,advance} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
const [file,policy='none',seconds='1500',delay='0',save]=process.argv.slice(2)
const {s,realm:w}=JSON.parse(readFileSync(file))
site(w).sim=s
function respond(){
  const restore=w.active
  for(const n of w.nodes)if(policy==='all'||policy===n.id){
    visit(w,n.id)
    if(!n.respond)order(w,'respond',n.id)
    visit(w,restore)
  }
}
const c=site(w,'creek'),d=site(w,'desert')
const watch={empty:{},state:{},firstLoss:null,min:100}
const count=(list,x)=>list[x]=(list[x]||0)+1
const losses=d.sim.stats.lost
let key
for(let i=0;i<Number(seconds);i++){
  if(i===Number(delay)){
    if(save){
      const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
      writeFileSync(save,JSON.stringify({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}))
    }
    respond()
  }
  for(let j=0;j<30;j++){
    const active=site(w).sim
    step(active,1/30)
    recordHistory(active)
    advance(w,1/30)
  }
  for(const n of w.nodes)if(n.sim&&!n.sim.sugar&&!n.sim.over)count(watch.empty,n.id)
  const p=c.sim?.pledge
  const row=[p?.state,p?.source,p?.sent,d.sim?.stats.lost]
  if(d.sim&&d.sim.stats.lost>losses&&!watch.firstLoss)watch.firstLoss=w.time
  watch.min=Math.min(watch.min,c.sim?.sugar??0)
  count(watch.state,p?.state)
  if(key!==String(row)||i%120===0||d.owner!=='us'){
    const a=c.sim
    const f=a.foods[p?.source]
    const closest=a.foods.filter(x=>x.seen&&x.kind==='sugar'&&x.amount).map(x=>[x.id,x.amount,+!!x.taught])
    console.log(Math.round(w.time),a.sugar,workers(a),d.sim?.sugar,d.sim&&workers(d.sim),...row,f?.amount,JSON.stringify(closest))
    key=String(row)
  }
  if(d.owner!=='us')break
}
console.log(JSON.stringify({policy,time:Math.round(w.time),...watch,nests:w.nodes.map(n=>[n.id,n.owner,n.sim?.sugar,n.sim?.stats.lost,n.sim?.relief?.sent])}))
