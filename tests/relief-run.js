// Measure network costs including hunger and peak risk away from the target.
// node tests/relief-run.js /tmp/shortfall-73.json 1800 hold fixed house home all
import {readFileSync} from 'node:fs'
import {advance,order,site,visit,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
const [path,duration,...choices]=process.argv.slice(2)
for(const strategy of choices){
  const {s,realm:w}=JSON.parse(readFileSync(path))
  site(w).sim=s
  const start=w.tick
  const owned=w.nodes.filter(n=>n.owner==='us')
  const data=Object.fromEntries(owned.map(n=>[n.id,{lost:-n.sim.stats.lost,empty:0,thin:0,min:n.sim.sugar,sent:0,to:{}}]))
  for(const n of owned){
    if(strategy==='all'||strategy===n.id||strategy==='fixed'&&n.id==='house'){
      visit(w,n.id)
      order(w,strategy==='fixed'?'aid':'respond',strategy==='fixed'?'desert':n.id)
    }
  }
  for(let i=0;i<Number(duration)*30;i++){
    const current=site(w).sim
    step(current,1/30);advance(w,1/30);recordHistory(current)
    if(w.tick%30)continue
    for(const {id,sim} of owned){
      if(!sim)continue
      const d=data[id]
      if(!sim.sugar)d.empty++
      if(sim.sugar<7)d.thin++
      d.min=Math.min(d.min,sim.sugar)
    }
    for(const t of w.trips)if(t.kind==='supply'&&t.start===w.time&&t.cargo!=='protein'){
      const d=data[t.from]
      d.sent+=6
      d.to[t.to]=(d.to[t.to]||0)+6
    }
    if(site(w).sim?.over)break
  }
  for(const n of owned){
    const d=data[n.id]
    d.lost+=n.sim?.stats.lost||0
    d.workers=n.sim?workers(n.sim):0
    d.sugar=n.sim?.sugar||0
  }
  const totals=Object.fromEntries(['lost','empty','thin','sent','workers','sugar'].map(k=>[k,Object.values(data).reduce((v,d)=>v+d[k],0)]))
  console.log(JSON.stringify({seed:w.seed,strategy,elapsed:(w.tick-start)/30,totals,data}))
}
