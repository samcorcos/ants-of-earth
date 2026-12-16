// Obtain one creek flight through ordinary play. No forced weather or supplies.
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {mature} from '../src/mature.js'
import {advance,blocked,campaign,launch,order,ours,site,visit,workers} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {recordHistory} from '../src/history.js'
import {nurses,plantingCost} from '../src/culture.js'
import {departureBlock} from '../src/budding.js'
import {lineageOrder} from '../src/lineage.js'
import {fungalMeals,helping} from '../src/tips.js'
import {dump,load} from '../src/save.js'

const dir=process.argv[2]
export {manage,restore,run,snapshot,summary}

function run(w,seconds){
  for(let frame=0;frame<30*seconds;frame++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function snapshot(w,key,root=dir){
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  const raw=dump({s,realm,muted:true,scents:true})
  writeFileSync(join(root,key+'.json'),raw)
  return raw
}
function manage(w,n){
  const s=n.sim,e=s.ecology,id=n.id,count=workers(s)
  const here=()=>assert.ok(visit(w,id))
  if(count>=2&&s.reserve!==32){
    here()
    order(w,'reserve',id)
  }
  if(!s.rooms&&!s.buildTo){
    here()
    order(w,'plan',id)
  }
  if(count>=4&&!s.ants.some(a=>!a.rival&&a.role==='nurse')){
    const a=s.ants.find(a=>!a.rival&&!a.load&&a.role==='general'&&a.id!==s.player)
    if(a){
      here()
      command(s,{type:'role',role:'nurse',id:a.id})
    }
  }
  if(id==='house'&&!e.policy){here();assert.ok(ecologyOrder(s,'policy'))}
  if(id==='house'&&e.exposure>=44&&!e.swept&&!e.success&&s.sugar>=2){
    here()
    assert.ok(ecologyOrder(s,'hide'))
  }
  if(id==='creek'&&!e.secured&&e.age%150>=75&&e.age%150<95&&s.sugar>=2){
    here()
    assert.ok(ecologyOrder(s,'levee'))
  }
}
function openFlight(w){
  const source={...w,active:'creek'},s=site(source).sim,e=s.lineage.economy
  return !blocked(source,site(w,'desert'))&&!blocked(source,site(w,'forest'))&&
    e.harvest>=1&&e.garden>=3+plantingCost(s)&&!departureBlock(s)
}
function prepare(seed){
  const w=campaign(mature(seed).s,'fungus'),creek=site(w,'creek')
  let captured=false,early
  const show=()=>ours(w).map(n=>{
    const s=n.sim,e=s.lineage.economy
    return [n.id,workers(s),s.sugar,s.protein,nurses(s),e.garden,e.harvest].join('/')
  })
  for(let sec=0;sec<=2400;sec+=5){
    for(const n of ours(w))manage(w,n)
    // Branch before the foragers have a dedicated Nurse. Visiting only
    // the copy keeps the earned Creek campaign on its normal trajectory.
    const pantry=site(w,'house').sim
    if(!captured&&pantry?.lineage?.economy.harvest&&pantry.lineage.economy.garden>=5&&
        fungalMeals(pantry)<=1&&!nurses(pantry)&&pantry.ants.some(helping)){
      const branch=structuredClone(w)
      assert.ok(visit(branch,'house'))
      snapshot(branch,'helper-'+seed)
      captured=true
      console.log('helper',sec,show())
    }
    for(const [from,to,choice] of [['home','house',0],['house','creek',1]]){
      const a=site(w,from),n=site(w,to)
      if(a.owner==='us'&&n.owner==='wild'&&!blocked({...w,active:from},n)){
        assert.ok(visit(w,from))
        console.log(sec,launch(w,to,choice))
      }
    }
    if(creek.owner==='us'){
      const s=creek.sim,e=s.lineage.economy
      // Earlier than a legal flight. The player can still replant from
      // Lineage and put a second Nurse to work while the brood matures.
      if(!early&&workers(s)===4&&nurses(s)===1&&e.harvest>=2&&e.garden>=8){
        assert.ok(visit(w,'creek'))
        console.log('early',sec,show())
        early=snapshot(w,'early-'+seed)
      }
      if(openFlight(w)){
        assert.ok(visit(w,'creek'))
        console.log('ready',sec,show())
        assert.ok(early,'No four-worker checkpoint')
        return {early,raw:snapshot(w,'creek-'+seed)}
      }
    }
    run(w,5)
  }
  console.log('last reports',w.log.slice(-8))
  assert.fail('Not ready')
}
function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function summary(n){
  const s=n.sim,e=s.lineage.economy
  return {workers:workers(s),nurses:nurses(s),sugar:s.sugar,protein:s.protein,harvest:e.harvest,
    leaves:e.garden,servings:fungalMeals(s),fed:s.stats.fed,progress:Math.round(100*e.progress)}
}

function trial(raw,destination,line,plan){
  const w=restore(raw),m=site(w),d=site(w,destination),s=m.sim,e=s.lineage.economy
  const key=[destination,line,plan].join('-'),report={key,start:w.time}
  const early=plan==='early',restoreWet=line==='dry'&&(plan==='return'||early)
  const start=summary(m),starter=plan!=='regular',changed=line!=='mixed'
  const helper=s.ants.find(a=>!a.rival&&a.number===4)
  if(changed){
    assert.equal(lineageOrder(s,'bed-line-'+line),'Bed replanted')
    const before=structuredClone(w)
    assert.match(departureBlock(s),/Harvest once/)
    assert.match(launch(w,d.id,3),early?/Raise six workers/:/Harvest once/)
    assert.deepEqual(w,before)
  }
  if(starter&&changed){
    if(plan==='deep')assert.match(lineageOrder(s,'bed-start'),/second Nurse/)
    if(line==='dry')command(s,{type:'role',id:helper.id,role:'nurse'})
    let sec=0
    while(sec<480){
      run(w,1)
      sec++
      if(early&&sec%5===0)for(const n of ours(w))manage(w,n)
      if(nurses(s)===2&&report.relief==null){
        report.relief=sec
        if(plan==='deep'){
          assert.match(lineageOrder(s,'bed-start'),/Deep bed planted/)
          assert.match(launch(w,d.id,3),/Harvest once/)
        }
      }
      if(e.harvest>start.harvest){
        report.firstAtParent??=sec
        if(early&&line==='dry'&&helper.role==='nurse')command(s,{type:'role',role:'general',id:helper.id})
        if(!early||sec%5===0&&openFlight(w))break
      }
    }
    assert.ok(visit(w,'creek'))
    report.wait=sec
    assert.ok(e.harvest>start.harvest,key+' grew no crop')
  }else report.wait=0
  report.before=summary(m)
  const offer=launch(w,d.id,starter?3:2)
  assert.match(offer,starter?/Starter garden/:/Queen in flight/)
  if(plan==='deep'){
    assert.equal(e.deep.remaining,2)
    report.mold=Math.round(e.deep.mold)
    assert.match(lineageOrder(s,'bed-line-wet'),/Finish/)
  }
  if(restoreWet){
    assert.equal(lineageOrder(s,'bed-line-wet'),'Bed replanted')
    if(helper.role==='nurse')command(s,{type:'role',id:helper.id,role:'general'})
  }
  report.after=summary(m)
  assert.equal(report.before.sugar-report.after.sugar,16)
  assert.equal(report.before.protein-report.after.protein,3)
  assert.equal(report.before.leaves-report.after.leaves,starter?(restoreWet?5:3):0)
  const journey=w.trips.find(t=>t.to===destination&&t.kind==='found').duration
  report.travel=journey
  run(w,journey+1)
  assert.equal(d.owner,'us')
  assert.ok(visit(w,d.id))
  const a=d.sim,b=a.ants.find(v=>!v.rival)
  assert.equal(a.lineage.economy.culture||'mixed',line)
  report.ground=a.groundSeed
  report.genes=a.lineage.genes
  if(starter){
    command(a,{type:'role',role:'nurse',id:b.id})
    assert.equal(b.role,'nurse')
    assert.equal(a.lineage.economy.progress,.75)
  }
  for(let t=1;t<=45;t++){
    run(w,1)
    if(a.lineage.economy.harvest)report.harvest??=t
  }
  if(report.harvest){
    report.elapsed=report.wait+journey+1+report.harvest
    report.firstCropTime=report.start+report.elapsed
  }
  report.daughter=summary(d)
  report.mother=summary(m)
  if(plan==='deep')report.bed=e.lastBed
  snapshot(w,key+'-report')
  console.log(JSON.stringify(report))
  return report
}

// Compare cuttings with the middle mating pool, the same family draw
// and the same ground. Count waiting at home as well as labor at landing.
const read=name=>readFileSync(join(dir,name+'-42.json'))
if(import.meta.main){
  if(!dir)throw Error('Pass an output directory for the earned saves')
  mkdirSync(dir,{recursive:true})
  const {raw,early}=process.argv.includes('--prepared')?{raw:read('creek'),early:read('early')}:prepare(42)
  if(!process.argv.includes('--prepare'))for(const destination of ['desert','forest']){
    const dry=trial(raw,destination,'dry','return')
    const wet=trial(raw,destination,'wet','keep')
    const mixed=trial(raw,destination,'mixed','keep')
    const regular=trial(raw,destination,'dry','regular')
    const planned=trial(early,destination,destination==='desert'?'dry':'wet','early')
    const others=[wet,mixed,regular,planned]
    if(destination==='desert'){
      const deep=trial(raw,destination,'dry','deep')
      assert.ok(deep.wait<dry.wait)
      assert.equal(deep.harvest,dry.harvest)
      assert.ok(deep.mold>0)
      assert.match(deep.bed,/1 leaf lost/)
      others.push(deep)
    }
    for(const other of others){
      assert.equal(dry.ground,other.ground)
      assert.deepEqual(dry.genes,other.genes)
    }
    assert.ok(dry.wait>wet.wait&&wet.wait>0)
    assert.ok(dry.relief>0&&dry.relief<dry.wait)
    assert.equal(mixed.wait,0)
    assert.equal(regular.wait,0)
    const [match,opposite]=destination==='desert'?[dry,wet]:[wet,dry]
    assert.ok(match.harvest<mixed.harvest)
    assert.ok(match.firstCropTime>mixed.firstCropTime)
    assert.ok(planned.firstAtParent<planned.wait)
    assert.ok(planned.firstCropTime<mixed.firstCropTime)
    assert.equal(match.daughter.harvest,1)
    assert.equal(opposite.daughter.harvest,0)
    assert.equal(opposite.daughter.progress,75)
    assert.equal(regular.daughter.progress,0)
  }
}
