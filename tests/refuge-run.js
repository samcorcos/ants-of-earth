// Compare preparation before peak drought from one earned network.
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,order,site,visit,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {pledgeOrder} from '../src/pledge.js'
import {freeSpaces} from '../src/migration.js'
import {recordHistory} from '../src/history.js'
const [path,...choices]=process.argv.slice(2)
for(const strategy of choices){
  const data=JSON.parse(readFileSync(path)),w=data.realm
  site(w).sim=data.s
  const host=site(w,'creek'),a=site(w,'desert'),s=a.sim,h=host.sim
  const start=w.tick
  const old=[s.stats.lost,h.stats.lost]
  let count=0,held=0,first,empty=0,blocked=0
  const actions=[]
  if(strategy.includes('dig')){
    visit(w,host.id)
    actions.push(order(w,'plan',host.id))
  }
  if(strategy.includes('stop')){
    visit(w,host.id)
    actions.push(pledgeOrder(w,'stop'))
  }
  if(strategy.includes('hedge')){
    visit(w,'house')
    actions.push(order(w,'respond','house'))
  }
  if(strategy.includes('share')){
    visit(w,'house')
    actions.push(order(w,'aid',host.id))
  }
  visit(w,'desert')
  if(strategy.includes('hold'))actions.push(order(w,'refuge',host.id))
  for(let i=0;i<1200*30;i++){
    const current=site(w).sim
    step(current,1/30);recordHistory(current);advance(w,1/30)
    if(w.tick%30)continue
    const at=Math.round(w.time)
    if(h.refuge)held+=Math.min(freeSpaces(h),h.refuge.places)
    if(w.trips.some(t=>t.kind==='move'&&t.from==='desert'&&t.start===w.time)){
      const tr=w.trips.find(t=>t.kind==='move'&&t.from==='desert'&&t.start===w.time)
      count+=tr.party.length
      first??=at
      actions.push([at,s.flightRecord])
      if(process.env.SAVE&&count===tr.party.length){
        const save={...data,s:current,realm:{...w,nodes:w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)}}
        writeFileSync(process.env.SAVE+'-'+strategy+'.json',JSON.stringify(save))
      }
    }
    if(!s.sugar)empty++
    if(h.refuge?.status?.startsWith('Host needs'))blocked++
    if(a.owner!=='us'||host.owner!=='us')break
  }
  console.log(JSON.stringify({strategy,elapsed:(w.tick-start)/30,count,first,held,empty,blocked,loss:[s.stats.lost-old[0],h.stats.lost-old[1]],workers:[workers(s),workers(h)],rooms:h.rooms,stock:[s.sugar,h.sugar],actions}))
}
