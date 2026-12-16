// node tests/grain-handoff.js DIR after tests/cohort-field.js DIR.
// Both release and exchange of stewardship leave the granary to kin.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,workers} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'
import {releaseAdvice} from '../src/caretaker.js'
import {expeditionHTML} from '../src/expedition.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const w=restore(readFileSync(join(dir,'close-local-612.json')))
const start=w.tick
run(w,22.9)
const raw=snapshot(w,'before-grain-check')
for(const mode of ['split','steward'])for(const choice of ['early','wait','mill']){
  const copy=restore(raw),n=site(copy,'desert'),s=n.sim
  assert.equal(copy.active,'creek')
  if(choice!=='early')run(copy,.4)
  const exchange=mode==='steward'
  if(exchange)assert.ok(visit(copy,n.id))
  const note=releaseAdvice(copy,n)
  assert.match(note,/lost in 1s/)
  assert.match(note,choice==='early'?/may mill 12/:/first check could be too late/)
  if(choice==='mill'){
    if(!exchange)assert.ok(visit(copy,n.id))
    assert.match(lineageOrder(s,'mill'),/Mill now/)
    assert.match(lineageOrder(s,'reserve'),/Weather reserve/)
    assert.equal(releaseAdvice(copy,n),'')
    if(!exchange)assert.ok(visit(copy,'creek'))
  }
  if(exchange){
    assert.match(expeditionHTML(copy,'garden',''),/backBranch:garden/)
    if(choice==='wait')snapshot(copy,'before-backing-rose')
    assert.match(order(copy,mode,'garden'),/Following/)
    assert.equal(copy.active,'garden')
  }else assert.match(order(copy,mode,n.id),/own lineage/)
  assert.equal(n.owner,'kin')
  const elapsed=(copy.tick-start)/30
  run(copy,choice==='early'?78/30:66/30)
  const lost=choice==='wait'
  assert.equal(copy.tick-start,765)
  assert.equal(s.stats.lost,Number(lost))
  assert.equal(workers(s),lost?9:10)
  assert.equal(s.lineage.economy.reserve,lost?16:4)
  assert.equal(s.care.history.filter(r=>r.text.startsWith('Milled')).length,Number(choice==='early'))
  console.log(mode,choice,elapsed,workers(s),'workers',s.sugar,'sugar')
}
