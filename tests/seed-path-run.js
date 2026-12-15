// node tests/seed-path-run.js
// Both branches start from the same earned desktop expansion start.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {advance,site,visit,order,campaign,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {recordHistory} from '../src/history.js'
import {describePath} from '../src/seed-path.js'
import {choosePath} from '../src/paths.js'

export function run(id){
  const w=campaign(mature(42).s,'seed')
  const sim=k=>site(w,k).sim
  const home=sim('home'),departure=w.tick
  order(w,'reserve','home')
  launch(w,'house',0)
  while(!sim('house')&&w.tick-departure<60*30){
    step(home);recordHistory(home);advance(w,1/30)
  }
  const house=sim('house')
  assert.ok(house)
  const start=w.tick
  choosePath(w,id)
  assert.equal(w.path.id,id)
  let prior=''
  function until(done,limit=120){
    for(let i=0;!done()&&i<limit;i++){
      for(let j=0;j<30;j++){
        const current=site(w).sim
        step(current);recordHistory(current);advance(w,1/30)
      }
      const note=describePath(w,w.path)
      if(note!==prior&&!note.includes('tending ')){console.log(id,(w.tick-start)/30,note);prior=note}
    }
    assert.ok(done(),String(done))
  }
  if(id==='keepers'){
    const food=home.foods.find(f=>f.seen&&f.amount>=6&&!f.heavy)
    const leader=home.ants.find(a=>a.id===home.player)
    for(let trip=0;trip<6&&home.lineage.economy.reserve<6;trip++){
      const before=leader.career.delivered
      command(home,{type:'food',id:food.id})
      until(()=>leader.career.delivered>before)
    }
    visit(w,'house')
    until(()=>[house,home].every(s=>s.lineage.economy.reserve>=3&&s.sugar>=3),200)
    const staff=[]
    for(const place of ['house','home']){
      visit(w,place)
      const yard=sim(place)
      const a=yard.ants.find(a=>!a.rival&&a.task!=='dig')
      staff.push(a)
      command(yard,{type:'role',id:a.id,role:'nurse'})
    }
    until(()=>staff.every(a=>a.inside))
    for(const place of ['house','home']){
      visit(w,place)
      assert.match(lineageOrder(sim(place),'shelf-3'),/moved/)
    }
    until(()=>w.path.completed)
    until(()=>!home.lineage.economy.tray)
    visit(w,'home')
    assert.match(lineageOrder(home,'shelf-3'),/moved/)
    assert.equal(home.lineage.economy.tray.quick,true)
    until(()=>home.lineage.economy.tray.ripe,25)
  }else{
    visit(w,'house')
    until(()=>house.lineage.economy.reserve>=1)
    command(house,{type:'dig'})
    visit(w,'home')
    lineageOrder(home,'mill')
    const a=home.ants.find(a=>!a.rival&&a.id!==home.player&&!a.load)
    command(home,{type:'role',id:a.id,role:'carrier'})
    command(home,{type:'switch',id:a.id})
    const choices=home.foods.filter(f=>f.seen&&f.amount&&!f.heavy&&f.kind==='protein')
    for(const f of choices.slice(0,2)){
      const before=a.career.delivered
      command(home,{type:'food',id:f.id})
      until(()=>a.career.delivered>before)
    }
    assert.ok(a.career.runner.qualified)
    command(home,{type:'follow',id:home.ants.find(b=>!b.rival&&b!==a).id})
    until(()=>house.rooms>0)
    console.log(order(w,'chooseMigrant','house',a.id))
    const arrived=()=>house.ants.find(b=>!b.rival&&b.career.runner)
    until(arrived,45)
    visit(w,'house')
    const migrant=arrived()
    const field=house.foods.find(f=>f.seen&&f.amount&&!f.heavy)
    command(house,{type:'switch',id:migrant.id})
    command(house,{type:'food',id:field.id})
    until(()=>w.path.completed)
    const supply=house.foods.find(f=>f.seen&&f.amount&&f.kind==='sugar')
    command(house,{type:'food',id:supply.id})
    until(()=>house.lineage.economy.extraSeeds)
  }
  assert.ok(w.path.completed)
  console.log(id,'reward verified')
  return w
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const id of ['keepers','runners'])run(id)
}
