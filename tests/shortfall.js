// Play a saved network with no further orders after a single intervention.
// Save provenance and timing are documented in PLAYTESTS.md.
import {readFileSync} from 'node:fs'
import {advance,order,site,visit,workers} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {seasonOrder} from '../src/seasons-long.js'
function play(file,choice){
  const {realm:w,s}=JSON.parse(readFileSync(file))
  site(w).sim=s
  const donor=site(w,'creek'),d=donor.sim,recipient=site(w,'desert'),r=recipient.sim
  const losses=r.stats.lost
  const start=w.time
  let empty=0,needed=0,minimum=999,first,back,crew=workers(r),reason=''
  if(choice.startsWith('respond')){
    for(const id of choice.split('-').slice(1)){
      visit(w,id)
      reason=order(w,'respond',id)
    }
  }
  if(choice==='shelter')reason=seasonOrder(w,'prepare','desert')
  if(choice==='relief'||choice==='extra'){
    visit(w,choice==='extra'?'house':'creek')
    reason=order(w,'aid','desert')
  }
  if(choice==='scout'||choice==='visit'){
    visit(w,'creek')
    if(choice==='scout')command(d,{type:'role',id:d.player,role:'scout'})
  }
  if(choice.startsWith('walk')){
    visit(w,'creek')
    const target=d.foods[Number(choice.slice(4))]
    command(d,{type:'move',x:target.x,y:target.y})
  }
  for(;w.time<5560;){
    const current=site(w).sim
    step(current,1/30);advance(w,1/30);recordHistory(current)
    if(choice.startsWith('walk')&&!reason&&d.foods[Number(choice.slice(4))].seen){
      command(d,{type:'food',id:Number(choice.slice(4))})
      reason='discovered at '+Math.round(w.time)
    }
    if(choice.startsWith('walk')&&reason&&d.ants.find(a=>a.id===d.player)?.load&&!reason.includes('picked')){
      command(d,{type:'auto'})
      reason+=' picked at '+Math.round(w.time)
    }
    if(!r.sugar)empty++
    if(!d.sugar)needed++
    if(w.tick%30!==0)continue
    minimum=Math.min(minimum,d.sugar)
    crew=Math.min(crew,workers(r))
    if(d.pledge?.state==='dry')first??=Math.round(w.time)
    if(first&&d.pledge?.state==='transit')back??=Math.round(w.time)
    if(recipient.owner!=='us'||donor.owner!=='us')break
  }
  console.log({choice,start:Math.round(start),reason,empty:Math.round(empty/30),donorEmpty:Math.round(needed/30),minimum,crew,losses:r.stats.lost-losses,sent:d.pledge?.sent,first,back,stock:r.sugar,relief:w.nodes.filter(n=>n.sim?.relief).map(n=>[n.id,n.sim.relief.sent,n.sim.relief.to])})
}
for(const choice of process.argv.slice(3))play(process.argv[2],choice)
