// node tests/field-turnover.js DIR [samples|early|late] [seconds] [carrier,nurse,away]
// Use the directory produced by tests/cohort-field.js. Follow the same
// predecessor through independent management, visits and retirement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {ageInfo,cohortHTML,cohortOrder} from '../src/cohorts.js'
import {site,order,visit,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {queenOrder,queenHTML} from '../src/queens.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,mode='samples',duration,choices]=process.argv
const read=key=>restore(readFileSync(join(dir,key+'.json')))
const home=w=>site(w,'home').sim
const round=t=>Math.round(t*10)/10
const at=s=>round(s.time)
const local=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const adult=(s,num)=>local(s).find(a=>a.number===num)
const gen=(s,a)=>a.career.inherited?.generation??s.lineage.generation
const stock=s=>[workers(s),s.sugar,s.protein,s.stats.delivered,s.stats.fed,s.ageLosses||0]

function samples(){
  let migrant,previous
  for(const key of ['plum','open-creek','open-choose','close-pair','close-local-612','close-local-1152','close-local-1260']){
    const w=read(key),s=home(w),crew=local(s)
    assert.equal(site(w,'home').owner,key==='plum'?'us':'kin')
    const a=adult(s,11),c=a.career
    assert.equal(a.origin,'Rose Garden')
    assert.equal(c.originNumber,3)
    if(!migrant)migrant=c
    assert.equal(c.life,migrant.life)
    assert.equal(c.originKey,migrant.originKey)
    assert.equal(c.born,migrant.born)
    assert.deepEqual(c.inherited,migrant.inherited)
    const info=ageInfo(s,a),generations={}
    if(previous){
      assert.ok(info.field>=previous.field)
      assert.ok(info.field-previous.field<=Math.ceil(info.age-previous.age))
      const spent=info.age-previous.age+.6*(info.field-previous.field)
      assert.ok(Math.abs(previous.left-info.left-spent)<1e-5)
    }
    previous=info
    for(const b of crew){
      const family=b.origin?'from '+b.origin:gen(s,b)
      generations[family]=(generations[family]||0)+1
    }
    console.log(JSON.stringify({key,at:at(s),queen:s.lineage.generation,stock:stock(s),
      generations,migrant:{age:round(info.age),field:info.field,left:round(info.left),
        deliveries:c.delivered,role:a.role,life:c.life}}))
  }
}

function branch(plan){
  const early=mode==='early',num=early?1:11
  const w=read(early?'open-choose':'close-local-1260'),s=home(w)
  const veteran=adult(s,num),start=s.tick,info=ageInfo(s,veteran)
  assert.ok(info.elder)
  assert.equal(veteran.role,'carrier')
  assert.equal(veteran.auto,true)
  const label=cohortHTML(s,veteran)
  assert.match(label,/min on field duty/)
  const result={plan,num,at:at(s),initial:stock(s),age:round(info.age),field:info.field,
    early:info.early,late:info.late,initialLoads:veteran.career.delivered,initialMeals:veteran.career.fed,born:[]}
  if(plan!=='kin'){
    assert.match(order(w,'steward','home'),/Following Oak Hollow/)
    assert.ok(queenHTML(w,site(w)).includes('data-act="queen:local"'))
    assert.match(queenOrder(w,'local'),/local climate/)
    if(plan.startsWith('nurse'))command(s,{type:'role',id:veteran.id,role:'nurse'})
    if(plan.endsWith('general'))assert.match(cohortOrder(s,'general'),/start as General/)
    if(plan.endsWith('away'))assert.ok(visit(w,'desert'))
    assert.equal(veteran.role,plan.startsWith('nurse')?'nurse':'carrier')
  }
  const end=start+30*Number(duration||(early?200:720))
  while(s.tick<end){
    const issued=s.issued,losses=s.ageLosses||0
    run(w,1/30)
    assert.ok(!s.over&&home(w)===s)
    if(s.issued>issued){
      for(const a of local(s).filter(a=>a.number>issued)){
        result.born.push({at:at(s),number:a.number,gen:gen(s,a),mother:s.lineage.generation,
          size:a.career.frame?.size,role:a.role,nurse:a.career.nurses?.[0].number})
      }
    }
    if(!result.endDuty&&!adult(s,num)){
      const c=veteran.career
      result.endDuty={at:at(s),elapsed:round((s.tick-start)/30),field:(c.fieldSeconds||0)-info.field,
        loads:c.delivered-result.initialLoads,meals:c.fed-result.initialMeals,aged:(s.ageLosses||0)>losses,stock:stock(s)}
      if(early){
        const panel=cohortHTML(s)
        const nurse=plan.startsWith('nurse'),automatic=!plan.endsWith('general')
        assert.equal(adult(s,11).origin,'Rose Garden')
        assert.equal(adult(s,11).role,'carrier')
        assert.doesNotMatch(panel,/Open posts · Carrier/)
        if(automatic){
          if(nurse)assert.match(panel,/Open posts · Nurse/)
          else assert.match(panel,/Worker 11 covers Carrier/)
          assert.ok(panel.includes('If staffing holds, the next worker starts as '+(nurse?'Nurse':'General')))
        }else assert.match(panel,/Every new worker can forage and nurse/)
        snapshot(w,'post-'+plan,dir)
      }
    }
    for(const entry of result.born){
      const a=adult(s,entry.number)
      if(!a)continue
      entry.field=a.career.fieldSeconds||0
      if(a.career.delivered)entry.delivered??=at(s)
      if(a.career.fed)entry.fed??=at(s)
    }
  }
  result.last=stock(s)
  result.atEnd=at(s)
  result.queen=s.lineage.generation
  if(early&&result.born.length){
    const next=result.born[0]
    assert.equal(next.gen,1)
    assert.equal(next.number,17)
    assert.equal(next.nurse,2)
    assert.equal(next.role,plan.startsWith('nurse')&&!plan.endsWith('general')?'nurse':'general')
  }
  const again=home(restore(snapshot(w,'field-'+mode+'-'+plan,dir)))
  assert.deepEqual(stock(again),result.last)
  console.log(JSON.stringify(result))
  return result
}

if(mode==='samples')samples()
else{
  const arms=Object.fromEntries((choices||'carrier,nurse,away').split(',').map(key=>[key,branch(key)]))
  for(const [a,b] of [['carrier','away'],['nurse','nurse-away']]){
    if(!arms[a]||!arms[b])continue
    assert.deepEqual({...arms[a],plan:b},arms[b])
  }
}
