// Start from the same earned Willow books as tests/flood-walk-run.js.
// Vary only the time of release, role and trail chosen at the marked peach.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {load,dump} from '../src/save.js'
import {site} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {command} from '../src/sim.js'
import {deck} from '../src/sunrise.js'
import {ledgeScent} from '../src/sunrise-scent.js'
import {play} from './shoreline-run.js'

const dir=process.argv[2]
function start(before){
  const {s,realm:w}=load(readFileSync(join(dir,before+'.json'),'utf8'))
  site(w).sim=s
  command(s,{type:'trail',id:12,points:deck})
  command(s,{type:'food',id:12})
  return w
}
function save(w,age){
  const n=site(w)
  const realm={...w,nodes:w.nodes.map(q=>q===n?{...n,sim:undefined}:q)}
  writeFileSync(join(dir,'scent-'+age+'.json'),dump({s:n.sim,realm,muted:true,scents:true}))
}
function dispatch(before,choice,duty='carrier',saveAtReturn){
  const w=structuredClone(before),n=site(w),s=n.sim
  const a=s.ants.find(a=>a.number===2&&!a.rival)
  assert.ok(a)
  const t=s.time,age=s.ecology.age,f=s.foods[12]
  const scent=()=>ledgeScent(s,f,deck[1])
  const now=scent()
  if(choice!=='marked')command(s,{type:'trail',id:12,points:choice==='auto'?null:[]})
  if(s.ecology.policy)ecologyOrder(s,'policy')
  if(duty==='carrier')command(s,{type:'role',id:a.id,role:duty})
  command(s,{type:'assign',id:12})
  let pickup,read,run
  const fed=s.stats.fed,bonus=s.lineage.economy.bonus
  play(w,95,()=>{
    if(!pickup&&a.load){
      pickup=s.time-t
      read=!!a.reason.match(/ledge scent/)
    }
    if(!run){
      run=n.memories?.find(r=>r.worker===a.number&&r.end>before.time)
      if(run&&saveAtReturn)save(w,saveAtReturn)
    }
    return false
  })
  assert.ok(run)
  const result={age,choice,duty,now,pickup:+pickup.toFixed(1),read,fate:run.fate,
    elapsed:+(run.end-before.time).toFixed(1),fed:s.stats.fed-fed,sugar:s.sugar,bonus:s.lineage.economy.bonus-bonus}
  console.log(JSON.stringify(result))
  return result
}

for(const [before,ages] of [['pick-127',[195,200]],['river-199',[219,222,230,245,260]]]){
  const w=start(before),s=site(w).sim
  for(const age of ages){
    assert.ok(play(w,100,()=>s.ecology.age===age))
    save(w,age)
    if(process.argv.includes('--saves-only'))continue
    const auto=dispatch(w,'auto')
    const lost='Sunrise flood · load lost'
    assert.equal(auto.fate,[219,260].includes(age)?lost:'Delivered')
    assert.equal(auto.read,auto.fate==='Delivered')
    if(age===219)continue
    if(age<260){
      const cut=dispatch(w,'direct')
      assert.equal(cut.read,false)
      assert.equal(cut.fate,age<=200?'Delivered':lost)
      if(age<=200)assert.ok(auto.elapsed-cut.elapsed>8)
    }
    if(age<230)continue
    const fixed=dispatch(w,'marked')
    assert.equal(fixed.fate,'Delivered')
    assert.equal(fixed.read,false)
    if(age<260){
      assert.ok(fixed.elapsed-auto.elapsed>9)
      assert.equal(fixed.bonus,auto.bonus+1)
    }
    const general=dispatch(w,'auto','general')
    assert.equal(general.fed,auto.fed+1)
    assert.equal(general.fate,age===245?lost:'Delivered')
    assert.equal(general.read,age===230)
    assert.ok(general.pickup>auto.pickup)
    if(age===245)assert.ok(auto.pickup<auto.now&&general.pickup>auto.now)
    if(age===260)assert.ok(auto.pickup>auto.now&&general.elapsed<fixed.elapsed)
  }
}

// One second later the outward worker meets a Red scout before she
// reaches the peach. No sibling can follow a scent she never laid.
if(!process.argv.includes('--saves-only')){
  const w=start('river-200'),s=site(w).sim
  assert.ok(play(w,30,()=>s.ecology.age===222))
  assert.ok(s.clash&&!s.clash.load&&s.clash.ours===s.clash.theirs)
  console.log('After the 211.4s tie')
  const missed=dispatch(w,'auto'),fixed=dispatch(w,'marked','carrier','recovery')
  assert.equal(missed.read,false)
  assert.equal(missed.fate,'Sunrise flood · load lost')
  assert.equal(fixed.fate,'Tie with Red · load lost')
  assert.equal(fixed.elapsed,48.2)
  assert.ok(play(w,5,()=>s.ecology.age===225))
  const later=dispatch(w,'marked')
  assert.equal(later.fate,'Delivered')
}
