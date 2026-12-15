// node tests/wood-run.js [--save /tmp/wood.json]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {mature} from '../src/mature.js'
import {campaign,site,order,advance,visit,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {lineageOrder} from '../src/lineage.js'

function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}

const w=campaign(mature(42).s,'guard')
assert.match(launch(w,'garden',3),/Colony bud/)
run(w,52)
visit(w,'garden')
const garden=site(w).sim
order(w,'plan','garden')
ecologyOrder(garden,'policy')
run(w,1)
command(garden,{type:'move',x:1460,y:1060})
run(w,6)
command(garden,{type:'food',id:0})
run(w,16)
command(garden,{type:'dig'})
run(w,34)
command(garden,{type:'auto'})
run(w,11)
visit(w,'home')
assert.match(order(w,'move3','garden'),/Migration/)
visit(w,'garden')
const file=process.argv.indexOf('--save')
for(const shipments of [0,2]){
  const start=structuredClone(w)
  for(let tick=120;tick<220;tick++){
    const s=site(start).sim
    if(shipments&&(tick===127||tick===157)){
      visit(start,'home')
      assert.match(order(start,'supply','garden'),/Six sugar/)
      visit(start,'garden')
    }
    if(tick===165){
      const id=s.ants.find(a=>!a.rival&&a.id!==s.player&&!a.errand).id
      command(s,{type:'role',id,role:'guard'})
    }
    run(start,1)
  }
  const s=site(start).sim
  command(s,{type:'assign',id:0})
  console.log(shipments,'shipments · starting escorts',s.lineage.economy.escorts,'aphids',s.ecology.rose.aphids)
  if(shipments&&file!==-1){
    const nodes=start.nodes.map(n=>n.id===start.active?{...n,sim:undefined}:n)
    writeFileSync(process.argv[file+1],JSON.stringify({s,realm:{...start,nodes},muted:true,scents:true}))
  }
  for(const policy of ['roam','peach','rose','relief','late']){
    const world=structuredClone(start),v=site(world).sim
    const choice=policy==='roam'?'roam':policy==='rose'?3:0
    lineageOrder(v,'wood-'+choice)
    if(policy==='relief')lineageOrder(v,'wood-relief')
    run(world,33)
    if(policy==='late')lineageOrder(v,'wood-relief')
    run(world,57)
    const r=v.ecology.rose
    console.log(policy,'new escorts',v.lineage.economy.escorts-s.lineage.economy.escorts,
      'lost',r.lost,'repelled',r.repelled,'sugar',v.sugar,'calls',v.wood?.calls??v.lastWood?.calls??0)
  }
}
