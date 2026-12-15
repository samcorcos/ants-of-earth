import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step,command} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {campaign,launch,advance,visit,site,workers} from '../src/campaign.js'
import {departureBlock,depart,arriveSpecial,specialHTML} from '../src/budding.js'
import {freeSpaces} from '../src/migration.js'

function colony(species='guard',seed=42) {
  const s=createGame(seed)
  s.lineage=createLineage(species)
  Object.assign(s,{rooms:2,capacity:10,sugar:36,protein:6})
  for(let i=0;i<5;i++){
    const a=worker(s)
    a.career.delivered=i+1
    a.health=.9
  }
  return s
}

function play(w,seconds){
  for(let i=0;i<30*seconds;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}

test('only wood ants and leafcutters see a fourth option',()=>{
  for(const id of ['guard','fungus','seed','trail']){
    const s=colony(id)
    const html=specialHTML(s)
    if(id==='guard'){
      assert.match(html,/found:3/)
      assert.match(html,/simplify wood ant founding/)
      assert.match(html,/Workers 2 and 3/)
    }else if(id==='fungus'){
      assert.match(html,/found:3/)
      assert.match(html,/disabled/)
    }else{
      assert.equal(html,'')
      assert.ok(departureBlock(s))
      assert.equal(depart(s,'Oak Hollow'),null)
    }
  }
})

test('budding keeps the selected worker and occupied sisters at home',()=>{
  const s=colony()
  const [lead,loaded,injured,busy,party,general]=s.ants.filter(a=>!a.rival)
  lead.auto=true
  loaded.load='protein'
  injured.health=.45
  busy.task='dig'
  s.group={members:[{id:party.id}]}
  const before=structuredClone(s)
  assert.ok(departureBlock(s))
  assert.equal(depart(s,'Oak Hollow'),null)
  assert.deepEqual(before,s)
  delete s.group
  party.role=general.role='nurse'
  assert.match(departureBlock(s),/General/)
  general.role='general'
  const spaces=freeSpaces(s)
  const b=depart(s,'Oak Hollow')
  assert.deepEqual(b.party,[general,party])
  assert.ok(s.ants.includes(lead))
  assert.equal(s.outgoing,2)
  assert.equal(freeSpaces(s),spaces)
})

test('failed buds restore the exact workers only to the original living nest',()=>{
  const sim=colony()
  const original=structuredClone(sim.ants)
  const t={special:depart(sim,'Oak Hollow'),duration:50}
  const a={sim,name:'Oak Hollow',owner:'us'}
  const replacement={...a,sim:colony('guard',7)}
  const lost=structuredClone(a)
  lost.sim.over=true
  for(const target of [lost,replacement]){
    const count=workers(target.sim)
    arriveSpecial(target,structuredClone(t),null)
    assert.equal(workers(target.sim),count)
  }
  arriveSpecial(a,t,null)
  arriveSpecial(a,t,null)
  assert.deepEqual(sim.ants.sort((a,b)=>a.id-b.id),original)
  assert.equal(sim.outgoing,0)
  assert.equal(arriveSpecial(a,{kind:'found'},null),'')
})

test('a staffed parent garden gives its daughter a head start but still needs a local Nurse',()=>{
  const s=colony('fungus')
  const e=s.lineage.economy
  e.garden=3
  assert.match(departureBlock(s),/Nurse/)
  s.ants[3].role='nurse'
  s.ants[3].inside=true
  const t={special:depart(s,'Oak Hollow')}
  assert.equal(e.garden,0)
  assert.equal(workers(s),6)
  const child=createGame(72)
  child.lineage=createLineage('fungus')
  arriveSpecial({sim:s},t,child)
  const bed=child.lineage.economy
  assert.equal(bed.garden,1)
  assert.equal(bed.progress,.75)
  for(let i=0;i<600;i++){step(child);traits(child,1/30)}
  assert.equal(bed.harvest,0)
  command(child,{type:'role',id:child.player,role:'nurse'})
  for(let i=0;i<600;i++){step(child);traits(child,1/30)}
  assert.equal(bed.harvest,1)
  assert.equal(bed.garden,0)
  assert.equal(child.protein+child.stats.fed,2)
})

test('an atlas bud survives saving during travel and settles with two workers in place of one',()=>{
  let w=campaign(colony())
  const source=site(w).sim
  launch(w,'garden',3)
  assert.equal(source.sugar,26)
  assert.equal(source.protein,4)
  assert.equal(workers(source),4)
  assert.equal(w.trips[0].duration,50)
  play(w,25)
  w=JSON.parse(JSON.stringify(w))
  play(w,26)
  const child=site(w,'garden').sim
  assert.equal(workers(child),2)
  assert.equal(child.history.series[0].workers,2)
  assert.equal(site(w).sim.outgoing,0)
  assert.equal(freeSpaces(child),0)
  assert.equal(child.lineage.generation,1)
  assert.equal(child.lineage.history[0].choice,'mixed')
  assert.deepEqual(child.ants.filter(a=>!a.rival).map(a=>a.career.delivered),[1,2])
  for(const a of child.ants.filter(a=>!a.rival)){
    assert.equal(a.origin,'Oak Hollow')
    assert.equal(a.career.born,-50)
    assert.equal(a.career.inherited.generation,0)
    assert.equal(a.career.inherited.climate,0)
  }
  assert.ok(visit(w,'garden'))
  play(w,35)
  assert.ok(child.stats.fed>0)
})

test('normal flights still work and a losing bud race returns the sisters but costs the provisions',()=>{
  const normal=campaign(colony())
  launch(normal,'garden',2)
  assert.equal(normal.trips[0].duration,35)
  assert.equal(workers(site(normal).sim),6)
  play(normal,36)
  assert.equal(workers(site(normal,'garden').sim),1)
  const race=campaign(colony())
  race.trips.push({kind:'red',start:0,progress:0,duration:40,from:'home',to:'garden'})
  launch(race,'garden',3)
  play(race,51)
  assert.equal(site(race,'garden').owner,'red')
  assert.equal(workers(site(race).sim),6)
  assert.equal(site(race).sim.outgoing,0)
  assert.equal(race.ledger.length,0)
  assert.match(race.log.at(-1).text,/sisters returned/)
})

test('the atlas validates the leafcutter option before spending food and carries the starter through a save',()=>{
  const source=colony('fungus')
  const w=campaign(source)
  const before=structuredClone(w)
  assert.match(launch(w,'garden',3),/leaves/)
  assert.deepEqual(w,before)
  source.lineage.economy.garden=3
  command(source,{type:'role',id:3,role:'nurse'})
  play(w,7)
  assert.match(launch(w,'garden',3),/Starter garden/)
  assert.equal(source.lineage.economy.garden,0)
  assert.equal(workers(source),6)
  const loaded=JSON.parse(JSON.stringify(w))
  play(loaded,36)
  const daughter=site(loaded,'garden').sim
  assert.equal(workers(daughter),1)
  assert.equal(daughter.lineage.economy.progress,.75)
  assert.equal(daughter.lineage.economy.garden,1)
  assert.equal(daughter.lineage.economy.harvest,0)
})
