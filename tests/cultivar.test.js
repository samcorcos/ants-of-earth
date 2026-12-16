import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,launch,workers} from '../src/campaign.js'
import {createGame,worker,command,step} from '../src/sim.js'
import {createLineage,inherit,lineageOrder,traits,kinForecast,lineageHTML} from '../src/lineage.js'
import {specialHTML,arriveSpecial,departureBlock} from '../src/budding.js'
import {cuttingHTML,firstCrop} from '../src/cultivar.js'
import {ancestryHTML} from '../src/ancestry.js'
import {bedLabel} from '../src/fungus.js'
import {bedWorkers,nurses,helping} from '../src/garden-labor.js'
import {bloomBoard} from '../src/culture.js'
import {expeditionHTML} from '../src/expedition.js'
import {choosePath,stepPaths} from '../src/paths.js'
import {pathDelivery} from '../src/fungus-path.js'

function garden(){
  const w=campaign(createGame(42),'fungus')
  const s=site(w).sim
  while(workers(s)<6)worker(s)
  const nurse=s.ants.find(a=>!a.rival&&a.id!==s.player)
  Object.assign(nurse,{auto:true,inside:true,role:'nurse'})
  Object.assign(s,{rooms:1,sugar:30,protein:6,capacity:7})
  Object.assign(s.lineage.economy,{garden:7,harvest:1,progress:.5})
  return {s,w,nurse}
}

test('a starter forecast prices replanting before departure and respects the active mate pool',()=>{
  const {s,w,nurse}=garden()
  const e=s.lineage.economy
  const before=structuredClone(w)
  const html=cuttingHTML(s,'desert')+specialHTML(s,'desert')
  assert.match(html,/Mixed fungus/)
  assert.match(html,/23s with one Nurse/)
  assert.match(html,/Replant parent with Dry · 2 leaves/)
  assert.match(html,/12s with one Nurse/)
  assert.match(html,/Valley foragers/)
  assert.deepEqual(w,before)
  lineageOrder(s,'close')
  assert.match(specialHTML(s,'desert'),/Local · middle/)
  nurse.haul={source:3}
  assert.match(departureBlock(s),/Nurse/)
  delete nurse.haul
  assert.match(lineageOrder(s,'bed-line-wet'),/replanted/)
  assert.equal(e.garden,5)
  assert.equal(e.progress,0)
  assert.match(specialHTML(s,'desert'),/Harvest once/)
  assert.match(cuttingHTML(s,'desert'),/lone worker cannot finish/)
  assert.match(kinForecast(site(w),site(w,'desert')),/Wet fungus · two Nurses/)
  e.deep={remaining:2}
  assert.doesNotMatch(cuttingHTML(s,'desert'),/bed-line-/)
  delete e.deep
  delete e.culture
  e.harvest=0
  assert.doesNotMatch(cuttingHTML(s,'desert'),/bed-line-/)
})

test('Atlas previews the current cutting before the mate buttons and spends only available leaves',()=>{
  const {s,w}=garden(),e=s.lineage.economy
  const html=()=>expeditionHTML(w,'house','')
  e.garden=1
  assert.ok(html().indexOf('Mixed fungus')>=0&&html().indexOf('Mixed fungus')<html().indexOf('data-act="found:0"'))
  assert.match(html(),/bed-line-dry" disabled/)
  const before=structuredClone(w)
  assert.match(lineageOrder(s,'bed-line-dry'),/Need two loose leaves/)
  assert.deepEqual(w,before)
  e.garden=5
  assert.match(html(),/3 leaves left afterward/)
  assert.match(html(),/Gather 1 more leaf for the crop and starter/)
  assert.match(lineageOrder(s,'bed-line-wet'),/replanted/)
  assert.match(html(),/Wet fungus/)
  assert.match(html(),/lone worker cannot finish/)
  assert.match(html(),/Gather 3 more leaves for the crop and starter/)
  assert.match(lineageOrder(s,'bed-line-dry'),/replanted/)
  assert.match(html(),/Dry fungus/)
  assert.doesNotMatch(html(),/lone worker cannot finish/)
  const low=structuredClone(w)
  assert.match(launch(w,'house',3),/Harvest once/)
  assert.deepEqual(w,low)
  assert.match(launch(w,'house',2),/Queen in flight/)
  assert.equal(w.trips[0].lineage.economy.culture,'dry')
})

test('one nurse can finish a matched or mixed starter but the wrong chamber consumes her labor',()=>{
  for(const line of ['dry','wet','mixed']){
    const {s}=garden()
    if(line!=='mixed')lineageOrder(s,'bed-line-'+line)
    for(const habitat of ['desert','forest','garden']){
      const expected=firstCrop(s,habitat)
      const child=createGame(40)
      child.habitat=habitat
      child.lineage=inherit(s.lineage,habitat,'mixed',40)
      const note=arriveSpecial({sim:s},{special:{kind:'garden'}},child)
      const e=child.lineage.economy
      Object.assign(child.ants.find(a=>!a.rival),{role:'nurse',inside:true,auto:true})
      const work=seconds=>{for(let i=0;i<seconds*30;i++)traits(child,1/30)}
      if(expected.need===2){
        assert.match(note,/Two Nurses/)
        work(60)
        assert.equal(e.progress,.75)
        Object.assign(worker(child),{role:'nurse',inside:true,auto:true})
      }else assert.match(note,/Assign a Nurse/)
      work(expected.seconds-1)
      assert.equal(e.harvest,0)
      work(1)
      assert.equal(e.harvest,1)
    }
  }
})

test('the cutting travels independently of the mate and cannot change in midflight',()=>{
  const {s,w}=garden()
  s.lineage.economy.garden=8
  lineageOrder(s,'bed-line-wet')
  for(const i of [0,1,2,3]){
    const clone=structuredClone(w)
    if(i===3){
      const before=structuredClone(clone)
      assert.match(launch(clone,'house',i),/Harvest once/)
      assert.deepEqual(clone,before)
      for(let tick=0;tick<1800;tick++)traits(site(clone).sim,1/30)
    }
    assert.match(launch(clone,'house',i),/Queen in flight|Starter garden/)
    const queen=clone.trips[0].lineage
    assert.equal(queen.economy.culture,'wet')
    lineageOrder(site(clone).sim,'bed-line-dry')
    assert.equal(site(clone).sim.lineage.economy.culture,'dry')
    assert.equal(queen.economy.culture,'wet')
  }
})

test('later replanting, archived gardens and gaps in early records stay distinct',()=>{
  const {w,s}=garden()
  lineageOrder(s,'bed-line-wet')
  const n=site(w,'house'),t=createGame(93)
  t.habitat=n.id
  t.lineage=inherit(s.lineage,n.id,'sun',t.seed)
  Object.assign(n,{owner:'us',parent:'home',sim:t})
  const record={id:n.id,name:n.name,parent:'Oak Hollow',seed:t.seed,born:35,lineage:structuredClone(t.lineage)}
  w.ledger.push(record)
  t.lineage.economy.garden=2
  lineageOrder(t,'bed-line-dry')
  assert.match(ancestryHTML(w),/Queen carried Wet fungus. Current garden · Dry/)
  record.ended=200
  record.lastLineage=structuredClone(t.lineage)
  delete n.sim
  n.owner='wild'
  assert.match(ancestryHTML(w),/Queen carried Wet fungus. Last garden · Dry/)
  delete record.lastLineage
  assert.match(ancestryHTML(w),/Queen carried Wet fungus/)
  assert.doesNotMatch(ancestryHTML(w),/Last garden/)
  delete record.lineage.economy
  assert.match(ancestryHTML(w),/Founding variety unknown/)
  delete record.lineage
  assert.match(ancestryHTML(w),/Family record unavailable/)
})

test('an emergency General is real labor on a mismatched bed, but cannot tend a deep bed',()=>{
  const s=createGame(42)
  Object.assign(s,{lineage:createLineage('fungus'),habitat:'house',sugar:16,protein:6})
  const e=s.lineage.economy,b=s.ants[0]
  Object.assign(e,{culture:'wet',tips:0,garden:3})
  const w={active:'house',nodes:[{id:'house',sim:s,owner:'us',name:'Pantry Lane'}],
    finale:{bloom:{line:'wet',beds:[{id:'house',seed:s.seed,planting:0,harvest:0}]}}}
  const run=seconds=>{for(let i=0;i<30*seconds;i++){step(s);traits(s,1/30)}}
  command(s,{type:'auto'})
  run(10)
  assert.ok(helping(b))
  assert.equal(nurses(s),0)
  assert.equal(bedWorkers(s),1)
  b.haul={source:1}
  assert.equal(bedWorkers(s),0)
  delete b.haul
  assert.equal(e.progress,0)
  assert.match(bedLabel(s)[1],/Needs help/)
  assert.match(lineageHTML(s),/General #1 on emergency garden duty/)
  assert.match(lineageHTML(s),/Growth stopped/)
  assert.match(bloomBoard(w),/Needs another worker/)
  const second=worker(s)
  command(s,{type:'role',id:second.id,role:'nurse'})
  run(10)
  assert.equal(nurses(s),1)
  assert.equal(bedWorkers(s),2)
  assert.ok(e.progress>0)
  assert.match(bedLabel(s)[1],/% grown/)
  assert.match(lineageHTML(s),/1\/1 beds staffed/)
  assert.match(lineageHTML(s),/The deep bed needs two Nurses inside/)
  assert.doesNotMatch(lineageHTML(s),/Growth stopped/)
  assert.match(bloomBoard(w),/Ready · 2 inside including 1 on emergency duty/)
  assert.match(lineageOrder(s,'bed-start'),/second Nurse/)
  command(s,{type:'role',id:b.id,role:'nurse'})
  run(5)
  assert.equal(nurses(s),2)
  assert.match(lineageOrder(s,'bed-start'),/Deep bed planted/)
  run(2)
  assert.ok(e.deep.progress>0)
  const {progress,mold}=e.deep
  command(s,{type:'role',id:b.id,role:'general'})
  run(3)
  assert.equal(e.deep.progress,progress)
  assert.ok(e.deep.mold>mold)
  assert.doesNotMatch(lineageHTML(s),/on emergency garden duty/)
  assert.match(lineageHTML(s),/Growth stopped/)
})

test('Living cuttings can bank leaves on the same harvest that opens a starter flight',()=>{
  const {s,w,nurse}=garden(),e=s.lineage.economy
  e.garden=6
  const carrier=s.ants.find(a=>a.id===s.player)
  assert.match(choosePath(w,'cuttings'),/practice begun/)
  for(const source of [0,3])pathDelivery(s,s.lineage,{source,kind:'sugar'},carrier)
  assert.ok(e.clippings.ready)
  const forecast=()=>cuttingHTML(s,'house')
  assert.match(forecast(),/Living cuttings can set aside two loose leaves/)
  assert.match(forecast(),/Gather 2 more leaves for both plans/)
  const back=structuredClone(w)
  choosePath(back,'leave')
  assert.doesNotMatch(cuttingHTML(site(back).sim,'house'),/Living cuttings|both plans/)
  assert.match(lineageOrder(s,'bed-line-wet'),/replanted/)
  assert.equal(e.garden,4)
  assert.match(forecast(),/Gather 2 more leaves for both plans/)
  for(let tick=0;tick<1800;tick++)traits(s,1/30)
  assert.equal(e.garden,3)
  stepPaths(w,()=>{})
  assert.equal(e.garden,1)
  assert.deepEqual(e.starter,{carrier:carrier.number,nurse:nurse.number})
  assert.match(departureBlock(s),/three leaves/)
  assert.doesNotMatch(forecast(),/both plans/)
  assert.match(specialHTML(s,'house'),/starter saved for Living cuttings stays here/)
})

test('a deep crop unlocks the flight while the remaining bed still prevents replanting',()=>{
  const {s,w}=garden(),e=s.lineage.economy
  e.garden=8
  assert.match(lineageOrder(s,'bed-line-dry'),/replanted/)
  assert.match(lineageOrder(s,'bed-start'),/Deep bed planted/)
  assert.equal(e.garden,3)
  assert.match(cuttingHTML(s,'house'),/harvest from the deep bed counts/)
  assert.doesNotMatch(cuttingHTML(s,'house'),/Gather/)
  for(let tick=0;tick<719;tick++)traits(s,1/30)
  assert.match(departureBlock(s),/Harvest once/)
  traits(s,1/30)
  assert.equal(e.deep.remaining,2)
  assert.equal(departureBlock(s),'')
  assert.match(lineageOrder(s,'bed-line-wet'),/Finish/)
  assert.match(launch(w,'house',3),/Starter garden/)
  assert.equal(e.garden,0)
  assert.equal(e.deep.remaining,2)
})

test('earlier planting can use the flight wait without claiming a site or bypassing costs',()=>{
  for(const [condition,block] of [
    [({s})=>{s.ants=s.ants.filter(a=>a.rival||a.number<=4)},/Raise six workers/],
    [({w})=>{site(w).ready=w.time+26},/Next queen in 26s/],
    [({s})=>{s.sugar=7},/Gather 10 sugar and 2 protein/]
  ]){
    const {s,w}=garden()
    condition({s,w})
    const offer=()=>expeditionHTML(w,'house','')
    assert.match(offer(),block)
    assert.match(offer(),/site stays open to other queens/)
    assert.match(offer(),/Replant parent with Wet/)
    assert.doesNotMatch(offer(),/data-act="(found|guideFound):|leave immediately/)
    assert.match(lineageOrder(s,'bed-line-wet'),/replanted/)
    assert.match(offer(),/Wet fungus/)
    assert.match(offer(),/A starter needs one harvest/)
    assert.doesNotMatch(offer(),/Regular flight available now/)
    const before=structuredClone(w)
    assert.match(launch(w,'house',2),block)
    assert.deepEqual(w,before)
  }
  const {w,s}=garden()
  assert.doesNotMatch(expeditionHTML(w,'forest',''),/Compare garden varieties/)
  s.sugar=1
  s.lineage.economy.harvest=0
  assert.doesNotMatch(expeditionHTML(w,'house',''),/Compare garden varieties/)
  s.sugar=30
  s.lineage.economy.harvest=1
  assert.match(launch(w,'house',2),/Queen in flight/)
  assert.doesNotMatch(expeditionHTML(w,'house',''),/Compare garden varieties/)
})
