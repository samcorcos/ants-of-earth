// node tests/native-arrival.js DIR [sun|shade] after tests/clutch-cost.js DIR --rose
// Start with the very same fed pupa and invite workers before she emerges.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order,workers} from '../src/campaign.js'
import {inviteSisters,welcomeHTML} from '../src/welcome.js'
import {command} from '../src/sim.js'
import {inspectorHTML} from '../src/roles.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,family='shade']=process.argv
const raw=readFileSync(join(dir,'clutch-garden-'+family+'-dig.json'))
const at=s=>Math.round(s.time*10)/10

function play(count){
  const w=restore(raw),n=site(w),s=n.sim
  assert.equal(s.tick,140*30+1)
  assert.equal(n.id,'garden')
  const pupa=s.brood.find(b=>b.atLanding&&b.nurses?.length)
  assert.ok(pupa&&pupa.stage==='pupa')
  const report={family,count}
  if(count){
    assert.ok(welcomeHTML(w).includes('data-act="invite:'+count+':home"'))
    assert.match(inviteSisters(w,count,'home'),/Migration to Rose Garden/)
  }
  assert.match(order(w,'delegate',n.id),/care stays on/)
  command(s,{type:'auto'})
  assert.ok(s.ants[0].auto)
  const key='native-'+family+'-'+count
  while(s.tick<275*30+1){
    const issued=s.issued
    run(w,1/30)
    assert.ok(!s.over)
    if(count&&!s.incoming&&!report.arrived){
      report.arrived=at(s)
      assert.equal(s.ants.filter(a=>a.origin).length,count)
    }
    if(pupa.stage!=='born'||report.born)continue
    const a=s.ants.find(b=>!b.rival&&b.number===issued+1)
    assert.ok(a&&!a.origin&&a.career.brood==='founding')
    assert.equal(a.career.nurses,pupa.nurses)
    assert.ok(inspectorHTML(s,a,()=>'',()=>'').includes('Fed by Worker 01'))
    Object.assign(report,{born:at(s),number:a.number,nurse:a.career.nurses[0].number,
      frame:a.career.frame})
  }
  assert.ok(report.born)
  report.rose=[workers(s),s.sugar,s.protein]
  const replay=site(restore(snapshot(w,key,dir))).sim
  const sister=replay.ants.find(a=>!a.rival&&a.number===report.number)
  assert.deepEqual(sister.career.frame,report.frame)
  console.log(JSON.stringify(report))
  return report
}
const control=play(0)
for(const count of [3,1]){
  const invited=play(count)
  assert.ok(invited.arrived<invited.born)
  assert.equal(invited.born,control.born)
  assert.equal(invited.nurse,control.nurse)
  assert.equal(invited.number,control.number+count)
  assert.deepEqual(invited.frame,control.frame)
}
