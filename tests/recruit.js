// node tests/recruit.js [--quick]
// Same player orders, four seeds, three yards, each recruitment choice.
// No focus overrides. Switch from balance to a 32-sugar reserve at minute 14.
import {createGame,step,command} from '../src/sim.js'
import {campaign,order} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {recruitOrder} from '../src/recruit.js'

function run(seed,yard,mode,release=840){
  const s=createGame(seed,yard),w=campaign(s)
  recruitOrder(s,mode)
  const orders=new Map([
    [0,{type:'move',x:s.foods[0].x,y:s.foods[0].y}],[8,{type:'food',id:0}],
    [30,{type:'move',x:s.foods[1].x,y:s.foods[1].y}],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],
    [300,{type:'dig'}],[360,{type:'auto'}],
  ])
  let first=null,empty=0,scout
  for(let second=0;second<1800&&!s.over;second++){
    if(orders.has(second))command(s,orders.get(second))
    if(second===540){
      scout=s.ants.find(a=>!a.rival&&a.id!==s.player)
      if(scout)command(s,{type:'role',role:'scout',id:scout.id})
    }
    if(second===release&&scout)command(s,{type:'role',role:'general',id:scout.id})
    if(second===840)order(w,'reserve','home')
    for(let i=0;i<30&&!s.over;i++){
      step(s)
      recordHistory(s)
      if(first==null&&s.stats.delivered)first=+s.time.toFixed(1)
      if(!s.sugar)empty++
    }
  }
  return {seed,yard,mode,first,stored:s.stats.delivered,workers:s.ants.filter(a=>!a.rival).length,
    sugar:s.sugar,fed:s.stats.fed,empty:Math.round(empty/30),lost:s.stats.lost,won:s.history.won,alive:!s.over}
}
// Keep the reserve order fixed and change only the Scout's last shift.
if(process.argv.includes('--release')){
  console.table([840,1000,1200,1800].map(release=>({release,...run(77,'lean','gate',release)})))
}else survey()

function survey(){
  const results=[]
  for(const seed of process.argv.includes('--quick')?[42]:[42,73,1234,77]){
    for(const yard of ['oak','lean','crossing']){
      for(const mode of ['classic','old','discovery','gate'])results.push(run(seed,yard,mode))
    }
  }
  console.table(results)
  for(const mode of ['classic','old','discovery','gate']){
    const subset=results.filter(row=>row.mode===mode)
    const total=key=>subset.reduce((n,row)=>n+Number(row[key]),0)
    console.log(mode,subset.length+' games',total('alive')+' survived',total('won')+' won',
      total('stored')+' deliveries',total('lost')+' losses',total('empty')+' seconds out of sugar')
  }
}
