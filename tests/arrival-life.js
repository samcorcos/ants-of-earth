// node tests/arrival-life.js DIR [later,light-both] [legacy-dir] after arrival-meals.js.
// Compare a named move on emergence against the first whole-second age sample.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {restore,run,snapshot} from './cultivar-run.js'
import {order,site,visit} from '../src/campaign.js'
import {ageInfo} from '../src/cohorts.js'
import {available,readiness} from '../src/migration.js'
import {expeditionHTML} from '../src/expedition.js'
import {unlocks} from '../src/unlocks.js'

const [,,dir,plans='later,light-both',legacy]=process.argv
const at=s=>Math.round(s.time*30)/30
const find=s=>s.ants.find(a=>!a.rival&&a.number===7)
const life=(s,a)=>{
  const {age,field,left}=ageInfo(s,a)
  return Math.round(left+age+.6*field)
}
const offer=(w,a)=>{
  const page=expeditionHTML(w,'home','','',false,unlocks(site(w).sim,w))
  const line=page.split('data-act="chooseMigrant:home:'+a.id+'"')[1]
  assert.ok(line)
  return line.split('</button>')[0].replace(/^[^>]*>/,'').replace(/<[^>]*>/g,' ')
}

function cross(raw,active){
  const w=restore(raw),h=site(w,'home').sim,t=w.trips.find(t=>t.kind==='move')
  assert.ok(t.progress>.99&&t.progress<1)
  if(active)assert.ok(visit(w,'home'))
  assert.equal(w.active,active?'home':'garden')
  run(w,2.1)
  const b=h.ants.find(v=>!v.rival&&v.origin==='Rose Garden'&&v.career.originNumber===7)
  assert.ok(b)
  assert.equal(h.incoming,0)
  assert.equal(site(w,'garden').sim.outgoing,0)
  return {number:b.number,clock:ageInfo(h,b),genes:b.career.frame.genes,life:b.career.life}
}

function send(raw,plan,wait){
  const w=restore(raw),rose=site(w),oak=site(w,'home'),s=rose.sim,h=oak.sim
  const a=find(s),lifeAtBirth=life(s,a)
  const r={plan,wait,born:at(s),lifeAtBirth,genes:a.career.frame.genes}
  if(wait)while(s.tick%30)run(w,1/30)
  assert.equal(readiness(rose,oak,1),'')
  assert.ok(available(s).includes(a))
  r.sent=at(s)
  r.offer=offer(w,a)
  assert.equal(a.career.life!=null,wait)
  assert.equal(life(s,a),lifeAtBirth)
  const reason=order(w,'chooseMigrant','home',a.id)
  assert.match(reason,/Worker 7 leaves Rose Garden/)
  const t=w.trips.find(t=>t.kind==='move'&&t.to==='home')
  assert.ok(t)
  r.inTransit=t.party[0].career.life
  assert.equal(r.inTransit,r.lifeAtBirth)
  run(w,39.9)
  const near=snapshot(w,'life-'+plan+'-'+(wait?'late':'early')+'-near',dir)
  assert.equal(h.incoming,1)
  assert.equal(s.outgoing,1)
  const outcome=cross(near,false)
  assert.deepEqual(outcome,cross(near,true))
  assert.deepEqual(outcome.genes,r.genes)
  assert.equal(outcome.life,r.lifeAtBirth)
  r.arrivalNumber=outcome.number
  r.after=outcome.life
  console.log(JSON.stringify(r))
  return r
}
for(const plan of plans.split(',')){
  const w=restore(readFileSync(join(dir,'meals-shade-'+plan+'-3.json')))
  const s=site(w).sim
  while(!find(s)&&s.time<500)run(w,1/30)
  assert.ok(find(s))
  const raw=snapshot(w,'life-'+plan+'-born',dir)
  const now=send(raw,plan,false),later=send(raw,plan,true)
  assert.equal(now.lifeAtBirth,later.lifeAtBirth)
  assert.equal(now.arrivalNumber,later.arrivalNumber)
  if(legacy){
    const read=name=>readFileSync(join(legacy,'legacy-'+plan+'-'+name+'.json'))
    const older=read('near'),before=restore(older)
    const t=before.trips.find(t=>t.kind==='move')
    assert.equal(t.party[0].career.life,undefined)
    const expected=site(restore(read('after')),'home').sim
    const worker=expected.ants.find(v=>!v.rival&&v.career.originNumber===7)
    const current=cross(older,false)
    assert.equal(current.life,worker.career.life)
    assert.deepEqual(current.clock,ageInfo(expected,worker))
    console.log('Old crossing still settles with',current.life,'seconds assigned')
  }
}
