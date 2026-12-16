// Continue the paid Heavy save from tests/sire-post.js DIR strong --prepare.
// node tests/release-queen.js DIR [--prepare]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order,workers,leavingBlock} from '../src/campaign.js'
import {unlocks} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {respond} from '../src/distress.js'
import {queenHTML,queenOrder} from '../src/queens.js'
import {releaseAdvice} from '../src/caretaker.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const at=w=>Math.round(w.tick/3)/10
const stock=s=>[workers(s),s.capacity,s.sugar,s.protein,s.brood.length,s.stats.fed,s.stats.delivered,s.stats.lost,s.lineage.generation]
const save=(w,key)=>snapshot(w,'queen-'+key,dir)
const atlas=(w,id)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))

function opening(){
  const w=restore(readFileSync(join(dir,'post-strong-alarm.json'))),n=site(w),s=n.sim
  assert.match(respond(w,'post','home'),/posted a defense/)
  run(w,(2200*30-w.tick)/30)
  assert.ok(!leavingBlock(w,n))
  assert.ok(unlocks(s,w).summer)
  assert.ok(queenHTML(w,n).includes('queen:frugal'))
  assert.ok(atlas(w,'house').includes('backBranch:house'))
  assert.ok(s.brood.length===2&&s.brood.every(b=>b.stage==='pupa'))
  console.log(JSON.stringify({clock:at(w),stock:stock(s),warning:releaseAdvice(w,n)}))
  return save(w,'choice')
}

function compare(raw,mode){
  const w=restore(raw),s=site(w).sim,before=stock(s)
  const r={mode,actions:[],births:[],returns:[],path:[]},track=new Map()
  const action=msg=>r.actions.push([at(w),msg])
  const back=id=>{
    assert.ok(atlas(w,id).includes('data-act="backBranch:'+id+'"'))
    const msg=order(w,'steward',id)
    assert.match(msg,/Following/)
    action(msg)
  }
  if(['frugal','paused','away'].includes(mode)){
    action(queenOrder(w,'frugal'))
    const warning=releaseAdvice(w,site(w))
    assert.match(warning,/Valley foragers/)
    assert.match(warning,/Canopy walkers/)
    r.warning=warning
  }
  if(['0','1','2'].includes(mode))action(queenOrder(w,mode))
  if(['paused','away','release'].includes(mode)){
    back('house')
    assert.deepEqual(stock(s),before)
  }
  if(mode==='paused')back('home')
  run(w,1)
  if(['away','release'].includes(mode))back('home')
  assert.equal(w.active,'home')
  r.chosen=[stock(s),s.lineage.successionLog?.at(-1)?.queen,s.queenPlan]
  assert.ok(atlas(w,'home').includes('data-act="planwork:home"'))
  action(order(w,'plan','home'))
  while(w.tick<3000*30){
    run(w,1/30)
    if(!r.beds&&s.capacity>before[1])r.beds=[at(w),stock(s)]
    if(!r.egg&&s.brood.some(b=>b.stage==='egg'))r.egg=[at(w),stock(s)]
    if(w.tick%3000===0)r.path.push([at(w),stock(s)])
    for(const a of s.ants){
      if(a.rival||a.visiting||a.career.born<2200)continue
      if(!track.has(a)){
        r.births.push([at(w),a.number,a.career.inherited?.generation??s.lineage.generation,
          a.career.frame,a.career.nurses])
        track.set(a,{})
      }
      const t=track.get(a)
      if(a.load&&!t.pick){
        t.pick=[at(w),a.load,s.foods[a.source].name,a.source+1]
        if(a.number===14&&['paused','away'].includes(mode))save(w,mode+'-load')
      }
      if(a.career.delivered&&!t.stored){
        t.stored=true
        r.returns.push([at(w),a.number,t.pick,stock(s)])
      }
    }
  }
  r.end=[stock(s),site(w,'house').owner,stock(site(w,'house').sim),
    site(w,'creek').owner,stock(site(w,'creek').sim)]
  console.log(JSON.stringify(r))
  return r
}

const raw=opening()
if(!process.argv.includes('--prepare')){
  const runs=Object.fromEntries(['keep','frugal','paused','away','release','0','1','2'].map(mode=>[mode,compare(raw,mode)]))
  // A manual decision for the same candidate is the control for each
  // result. The camera alone should never change this worker's receipts.
  for(const [mode,pick] of [['paused','1'],['frugal','1'],['away','2'],['release','2']]){
    const r=runs[mode],direct=runs[pick]
    assert.equal(r.chosen[1],direct.chosen[1])
    for(const key of ['beds','egg','births','returns','path'])assert.deepEqual(r[key],direct[key])
    assert.deepEqual(r.births.slice(0,2).map(b=>b[2]),[0,0])
  }
  const first=r=>r.returns.find(item=>item[1]===14)
  assert.deepEqual(first(runs.away)[2],first(runs.paused)[2])
  assert.ok(first(runs.away)[0]<first(runs.paused)[0])
  assert.ok(runs.away.end[0][2]<runs.paused.end[0][2])
}
