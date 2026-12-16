// node tests/grain-kin-run.js DIR after tests/cohort-field.js DIR
// An earned empty pantry, then a tighter fork paid for with ordinary orders.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,workers} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'
import {expeditionHTML} from '../src/expedition.js'
import {pantryHTML,pantryOrder} from '../src/pantry.js'
import {sugarCarriers} from '../src/economy.js'
import {caretakerHTML} from '../src/caretaker.js'
import {restore,run,snapshot} from './cultivar-run.js'


function mill(s){
  assert.match(lineageOrder(s,'mill'),/Mill now/)
  assert.match(lineageOrder(s,'reserve'),/Weather reserve/)
}
function narrow(w,n,action){
  const s=n.sim,e=s.lineage.economy,from=site(w)
  assert.ok(visit(w,n.id))
  mill(s)
  // One canceled batch, one active batch, one shipment and a guard.
  assert.match(lineageOrder(s,'shelf-3'),/moved/)
  assert.match(lineageOrder(s,'shelf-return'),/returned/)
  assert.match(lineageOrder(s,'shelf-3'),/moved/)
  assert.match(order(w,'supply',from.id),/traveling/)
  assert.match(order(w,'defend',n.id),/posted/)
  assert.deepEqual([s.sugar,e.reserve,e.tray.n],[0,1,3])
  if(action==='return')assert.match(lineageOrder(s,'shelf-return'),/returned/)
  if(action==='return'||action==='last')mill(s)
  assert.ok(visit(w,from.id))
}
function trial(action){
  const rejoin=action==='reunite'||action==='timely'
  const keyName=action==='timely'?'reverse':'local'
  const raw=readFileSync(join(process.argv[2],'close-'+keyName+'-612.json'))
  const w=restore(raw),n=site(w,'desert'),s=n.sim,e=s.lineage.economy,source=site(w)
  assert.deepEqual([source.id,s.sugar,e.reserve,s.stats.lost],['creek',0,16,0])
  const regular=action==='kin'||rejoin
  const emergency=regular&&action!=='timely'
  if(!regular)narrow(w,n,action)
  if(rejoin)mill(source.sim)
  const key=pantryHTML(w,'',n.id).match(/data-act="(pantries:mill:desert:[^"]+)"/)?.[1]
  const atlas=expeditionHTML(w,n.id,'')
  if(regular)assert.match(atlas,/Independent kin may mill 12 dry seeds/)
  if(action==='damp')assert.match(atlas,/Return seeds then Mill now/)
  if(action==='kin'||action==='damp')snapshot(w,'before-'+action)
  const before=e.bonus
  assert.match(order(w,'split',n.id),/own lineage/)
  if(key){
    const independent=structuredClone(w)
    pantryOrder(w,key)
    assert.deepEqual(w,independent)
  }
  if(rejoin){
    assert.equal(source.sim.sugar,12)
    assert.match(order(w,'reunite',n.id),/25s until arrival/)
    assert.match(order(w,'reunite',n.id),/already|on the trail/)
    assert.equal(source.sim.sugar,0)
  }
  run(w,10)
  const inbound=sugarCarriers(s).map(a=>a.number)
  if(action==='kin'){
    assert.ok(inbound.length)
    assert.equal(e.reserve,16)
  }
  run(w,10)
  const decisions=s.care.history.filter(h=>h.text.startsWith('Milled'))
  assert.equal(decisions.length,emergency?1:0)
  assert.equal(e.bonus-before,emergency?12:0)
  if(action==='timely')assert.equal(e.reserve,16)
  if(emergency){
    assert.equal(e.reserve,4)
    assert.match(caretakerHTML(w,n),/Milled 12 dry seeds/)
  }
  if(action==='damp')assert.deepEqual([e.reserve,e.tray.n],[1,3])

  // Return through the normal save reader before the revival convoy lands.
  const resumed=restore(snapshot(w,'care-'+action))
  const after=site(resumed,n.id),t=after.sim
  run(resumed,5.5)
  if(key)pantryOrder(resumed,key)
  assert.equal(after.owner,rejoin?'us':'kin')
  assert.equal(t.care.active,!rejoin)
  if(rejoin){
    const receipts=resumed.log.filter(entry=>entry.id===n.id&&entry.text.includes('rejoined'))
    assert.equal(receipts.length,1)
    assert.match(receipts[0].text,/rejoined · 6 sugar/)
    assert.equal(resumed.active,'creek')
  }
  assert.equal(t.lineage.economy.bonus,e.bonus)
  assert.equal(t.lineage.economy.policy,'reserve')
  if(action==='timely')assert.equal(t.lineage.economy.reserve,16)
  const lost=action==='damp'||action==='last'
  assert.equal(t.stats.lost,Number(lost))
  assert.equal(workers(t),10-Number(lost))
  console.log(action,JSON.stringify({workers:workers(t),sugar:t.sugar,owner:after.owner,inbound,decisions}))
}

for(const action of ['kin','reunite','timely','damp','last','return'])trial(action)
