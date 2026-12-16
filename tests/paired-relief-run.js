// Produce an earned warning from the historical wood-ant campaign checkpoint.
// No hidden fruit, rival state, spawn schedule or supplied resources steer play.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {advance,blocked,launch,order,site,visit,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {readiness} from '../src/migration.js'
import {pantryOrder} from '../src/pantry.js'
import {pledgeOrder} from '../src/pledge.js'
import {load,dump} from '../src/save.js'
import {seasonOrder} from '../src/seasons-long.js'
import {addRelief,shortage} from '../src/shortage.js'
import {step,command} from '../src/sim.js'

const time=w=>Math.round(w.tick/30)
function restore(raw){
  const {realm:w,s}=load(raw)
  site(w).sim=s
  return w
}
function checkpoint(w){
  const s=site(w).sim
  const nodes=w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)
  return dump({s,realm:{...w,nodes},muted:true,scents:true})
}
function second(w){
  for(let i=0;i<30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function orders(w){
  const creek=site(w,'creek'),desert=site(w,'desert'),house=site(w,'house')
  const act=(n,cmd,target=n)=>{
    assert.ok(visit(w,n.id))
    console.log(time(w),n.name,order(w,cmd,target.id))
  }
  for(const n of [creek,desert])if(n.owner==='us'){
    const s=n.sim
    if(!s.rooms&&!s.buildTo)act(n,'plan')
    if(workers(s)>=2&&s.reserve!==32)act(n,'reserve')
  }
  if(creek.owner!=='us')return
  if(desert.owner==='wild'&&!w.trips.some(t=>t.to==='desert'&&t.kind==='found')){
    if(!blocked({...w,active:'creek'},desert)){
      assert.ok(visit(w,'creek'))
      console.log(time(w),launch(w,'desert',0))
    }else if(workers(creek.sim)<6&&workers(house.sim)>4&&!readiness(house,creek,1)&&
        !w.trips.some(t=>t.kind==='move'&&t.to==='creek'))act(house,'move1',creek)
  }
  if(desert.owner==='us'&&!creek.sim.pledge){
    const f=creek.sim.foods.find(f=>f.kind==='sugar'&&f.seen&&f.taught&&f.amount)
    if(f){
      assert.ok(visit(w,'creek'))
      console.log(time(w),pledgeOrder(w,'desert',f.id))
    }
  }
}

function earn(until){
  const w=restore(gunzipSync(readFileSync('src/turns/crop.json.gz')).toString())
  const creek=site(w,'creek')
  assert.ok(visit(w,'house'))
  command(site(w).sim,{type:'assign',id:-1})
  console.log(time(w),seasonOrder(w,'start'))
  for(let i=0;i<1500;i++){
    if(time(w)%5===0)orders(w)
    const last=w.log.at(-1)
    second(w)
    for(const e of w.log.slice(w.log.lastIndexOf(last)+1))
      if(/raiding|packing|switched|Trail empty|drought/.test(e.text))console.log(time(w),e.text)
    if(time(w)===until)return checkpoint(w)
    const alert=shortage(w,creek,true)
    if(alert){
      console.log(time(w),alert.status,alert.detail)
      return checkpoint(w)
    }
  }
  assert.fail('Did not earn a paired warning within 1500s')
}

function play(raw,choice){
  const w=restore(raw),creek=site(w,'creek'),desert=site(w,'desert'),home=site(w,'home')
  const alert=shortage(w,creek,true)
  assert.ok(alert)
  const route=(from,to)=>assert.match(addRelief(w,'creek',from,to),/now shares/)
  let scout,recovered
  const active=choice.startsWith('urgent')
  if(active)assert.match(pantryOrder(w,'pantries:respond:creek:house'),/Sharing spare/)
  if(['dedicate','split','pack','repeat'].includes(choice))route('house','desert')
  if(choice==='split')route('home','creek')
  if(choice==='reverse'){route('house','creek');route('home','desert')}
  if(choice==='pack'||choice==='repeat'){
    assert.ok(visit(w,'home'))
    const s=home.sim
    assert.ok(s.foods[8].seen&&s.foods[8].amount&&!s.foods[8].taught)
    console.log(choice,time(w),pledgeOrder(w,'creek',8))
    if(choice==='repeat')command(s,{type:'repeat',id:8})
  }
  if(['urgent-rest','urgent-follow','rest'].includes(choice)){
    const match=alert.actions.match(/watchScout:desert:(\d+)/)
    assert.ok(match)
    assert.ok(visit(w,'desert'))
    const s=desert.sim
    command(s,{type:'follow',id:Number(match[1])})
    scout=s.ants.find(a=>a.id===s.player)
    console.log(choice,time(w),'Worker',scout.number,'strength',Math.round(scout.health*100))
    if(choice!=='urgent-follow'){
      command(s,{type:'retreat'})
      assert.equal(scout.task,'flee')
    }
  }
  const seen=new Set()
  let first,offered=0,lost=0
  for(let i=0;i<330;i++){
    const last=w.log.at(-1)
    second(w)
    if(scout&&!recovered&&choice!=='urgent-follow'&&scout.health===1){
      recovered=time(w)
      command(desert.sim,{type:'auto'})
    }
    for(const t of w.trips)if(t.kind==='supply'&&!seen.has(t)){
      seen.add(t)
      first??=t.from+' → '+t.to
      offered+=6
    }
    for(const e of w.log.slice(w.log.lastIndexOf(last)+1))
      if(/Red took|turned away|scattered Red|Guards repelled/.test(e.text))console.log(choice,time(w),e.text)
    const count=creek.sim.stats.lost+desert.sim.stats.lost
    if(count!==lost){
      console.log(choice,time(w),'lost',creek.sim.stats.lost,desert.sim.stats.lost)
      lost=count
    }
  }
  const stats=n=>[n.sim.sugar,workers(n.sim),n.sim.stats.lost].join('/')
  return {choice,first,offered,creek:stats(creek),desert:stats(desert),lost,
    workerBack:recovered,workerAlive:scout&&desert.sim.ants.includes(scout),
    taught:!!home.sim.foods[8].taught,packed:home.sim.pledge?.sent}
}

export {restore,checkpoint,second,earn}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {values:{from,save},positionals:branches}=parseArgs({allowPositionals:true,
    options:{from:{type:'string'},save:{type:'string'}}})
  const raw=from?readFileSync(from,'utf8'):earn()
  if(save)writeFileSync(save,raw)
  for(const choice of branches){
    assert.ok(['idle','dedicate','split','reverse','pack','repeat','urgent','urgent-follow','urgent-rest','rest'].includes(choice))
    console.log(play(raw,choice))
  }
}
