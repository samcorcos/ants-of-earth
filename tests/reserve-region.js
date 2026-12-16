// node tests/policies.js --reserve-region [--place=pilot|reach|bend|hook]
// [--look=1] [--until=1900] [--orders=auto,pause,gate] [--out=/tmp/visits]
// Keep this regional comparison separate from --standing. Red can settle
// neighboring sites and send a field party. All branches pay normal costs.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {advance,campaign,order,site} from '../src/campaign.js'
import {groupOrder} from '../src/groups.js'
import {recordHistory} from '../src/history.js'
import {placeStart} from '../src/place.js'
import {raidFor} from '../src/raids.js'
import {dump,load} from '../src/save.js'
import {createGame,step} from '../src/sim.js'
import {dist} from '../src/terrain.js'

const flag=(key,def)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)??def
const ours=s=>s.ants.filter(a=>!a.rival)
const occupied=w=>site(w,'house').owner==='red'
const flying=w=>w.trips.some(t=>t.kind==='red'&&t.to==='house')
function snapshot(w){
  const n=site(w),s=n.sim
  return dump({s,muted:true,scents:true,realm:{...w,nodes:w.nodes.map(a=>a===n?{...a,sim:undefined}:a)}})
}
function second(w,trace){
  const s=site(w).sim
  for(let i=0;i<30&&!s.over;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(trace&&s.incursion&&s.tick%6===0){
      // Inspect after the encounter, never to choose an action. Keep the
      // workers and their loads within the same radius as a local clash.
      const fleeing=s.ants.filter(a=>a.visiting&&a.visible&&a.task==='flee')
      if(fleeing.length>(trace.at(-1)?.fleeing??0)){
        const near=ours(s).filter(a=>!a.inside&&dist(a,s.incursion.entry)<110)
        trace.push({at:s.tick/30,fleeing:fleeing.length,near:near.map(a=>
          [a.number,a.task,a.load,a.load?a.source+1:null])})
      }
    }
  }
}
function sample(s){
  const team=ours(s)
  return {at:s.tick/30,sugar:s.sugar,protein:s.protein,workers:team.length,
    delivered:s.stats.delivered,lost:s.stats.lost,won:s.history.won,
    fruit:s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount).map(f=>[f.id+1,f.amount]),
    indoors:team.filter(a=>a.inside&&a.task==='idle').map(a=>a.number),
    scouting:team.filter(a=>a.task==='scout').length}
}
function branch(start,choice,controller,look,until,save){
  const policy=choice.replace(/\+gate$/,'')
  const watch=policy==='gate'||choice!==policy
  const {s,realm:w}=load(start)
  site(w).sim=s
  const decide=controller(s,'auto'),events=[],losses=[]
  const result={policy:choice,look,events,losses,empty:0,entrance:[]}
  const stock=['pause','early','hold','alarm','fixed32','floor'].includes(policy)
  let low=false,firstRaid,settled=false
  assert.ok(stock||['auto','post','gate'].includes(choice))
  for(let t=s.tick/30;t<until&&!s.over;t++){
    decide(t)
    const raid=raidFor(w)
    if(!settled&&occupied(w)){
      settled=true
      result.settled=sample(s)
      if(policy==='auto')save('settled',w)
    }
    if(!firstRaid&&raid){
      firstRaid=raid
      result.alarm=sample(s)
      save(choice+'-alarm',w)
    }
    if(t%look===0){
      if(!low&&stock&&(occupied(w)||policy==='early'&&flying(w))){
        order(w,policy==='fixed32'?'reserve':'reserve12')
        assert.equal(s.reserve,policy==='fixed32'?32:12)
        events.push([t,s.reserve])
        low=true
      }
      const alarm=['early','pause','alarm'].includes(policy)&&raid
      const floor=['floor','pause'].includes(policy)&&s.sugar<=12
      if(low&&s.reserve===12&&(alarm||floor)){
        order(w,'autoReserve')
        assert.equal(s.reserve,undefined)
        events.push([t,'Auto'])
      }
      if(raid&&watch&&!s.gateWatch?.size){
        events.push([t,groupOrder(s,'gate',raid)])
        if(s.gateWatch){
          result.firstWatch=s.group.members.map(m=>s.ants.find(a=>a.id===m.id).number)
          events.push([t,groupOrder(s,'watch-2',raid)])
        }
      }
      if(raid&&policy==='post'&&!events.length)events.push([t,order(w,'defend',w.active)])
    }
    if(!s.sugar)result.empty++
    if(t===1800)result.at30=sample(s)
    if(t===1900)result.at1900=sample(s)
    const old=ours(s)
    second(w,raid&&raid===firstRaid&&result.entrance)
    for(const a of old)if(!s.ants.includes(a)){
      const reason=s.events.findLast(e=>e.text.startsWith('Worker lost'))?.text
      losses.push([t+1,a.number,reason])
    }
  }
  result.final=sample(s)
  result.raids=w.log.filter(e=>/scattered Red|Red took|repelled Red/.test(e.text))
    .map(e=>[Math.ceil(e.time-1e-6),e.text])
  return result
}
export function reserveRegion(controller){
  const place=flag('place','pilot'),look=+flag('look',1),until=+flag('until',1900)
  const settings=place==='pilot'?{mode:'crossing',seed:20}:placeStart(place)
  assert.ok(['pilot','reach','bend','hook'].includes(place)&&Number.isInteger(look)&&look>0&&Number.isInteger(until))
  const {mode,seed}=settings
  const s=createGame(seed,mode),w=campaign(s),decide=controller(s,'auto')
  const path=flag('out','')
  if(path)mkdirSync(path,{recursive:true})
  const save=(key,realm)=>{if(path)writeFileSync(join(path,place+'-'+key+'.json'),snapshot(realm))}
  // Play the same opening with all regional activity from the first tick.
  // Fork when Red's flight is public. Never inspect a hidden rival plan.
  while(!s.over&&s.tick<until*30&&!(w.unlocked&&(flying(w)||occupied(w)))){
    decide(s.tick/30)
    second(w)
  }
  if(s.over||s.tick>=until*30){
    console.log(JSON.stringify({place,seed,mode,noDecision:true,end:sample(s)}))
    return
  }
  const start=snapshot(w)
  const options=flag('orders','auto,pause,gate,hold,early,post,fixed32,alarm,floor').split(',')
  for(const p of options){
    const row=branch(start,p,controller,look,until,save)
    console.log(JSON.stringify({place,seed,mode,...row}))
  }
}
