import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,snapshot} from '../server/region.js'

function arrive(seed,site,outpost=false) {
  const w=createRegion(seed),h=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,h,{type:'yard',action})
  apply(w,h,{type:'found',to:site})
  if(outpost) apply(w,h,{type:'outpost',enabled:true})
  return w
}
const rain=w=>w.players.find(p=>p.name==='Rain')
const human=w=>w.players.at(-1)
const trips=w=>w.routes.filter(r=>r.owner===rain(w).id)
const restore=w=>JSON.parse(JSON.stringify(w))

test('Rain pays for a real watch after a failed attack. A restart preserves both sides of the decision.',()=>{
  const w=arrive(42,58)
  advance(w,809)
  assert.ok(rain(w).evidence.some(e=>e.site==='Vancouver Gully' && e.kind==='repelled claim'))
  assert.equal(w.nodes[53].guard,10)
  assert.equal(rain(w).stock,80)
  advance(w,1) // ordinary harvest would raise guard to 12
  assert.equal(w.nodes[53].guard,11)
  assert.equal(rain(w).stock,79)
  assert.ok(trips(w).some(r=>r.type==='watch' && r.from===54 && r.to===58 && r.arrival===822))
  const later=restore(w)
  advance(w,11)
  assert.ok(!w.watches.some(a=>a.owner===rain(w).id))
  advance(w,1)
  const s=snapshot(w,human(w),4)
  assert.equal(s.nodes.find(n=>n.id===58).watched,true)
  assert.match(s.me.chronicle[0],/scout is checking for support/)
  const protectedWorld=restore(w),defender=human(protectedWorld)
  apply(protectedWorld,defender,{type:'sweep',to:58})
  assert.equal(defender.stock,human(w).stock-1)
  assert.equal(protectedWorld.nodes[57].guard,w.nodes[57].guard-1)
  advance(protectedWorld,48)
  advance(w,48)
  assert.equal(rain(protectedWorld).recon.phase,'avoid')
  assert.equal(rain(w).recon.phase,'press')
  assert.equal(trips(w).filter(r=>r.to===58 && r.type==='claim').length,2)
  assert.equal(rain(w).stock,70)
  assert.equal(w.nodes[53].guard,2)
  advance(protectedWorld,12)
  advance(w,12)
  assert.equal(w.nodes[57].owner,rain(w).id)
  assert.equal(protectedWorld.nodes[57].owner,defender.id)
  advance(later,72)
  assert.deepEqual(restore(w),later)
})

function bank() {
  const w=arrive(20,59,true)
  advance(w,629)
  apply(w,human(w),{type:'outpost',enabled:false})
  assert.equal(w.nodes[57].owner,human(w).id)
  assert.equal(w.nodes[57].guard,12)
  assert.equal(rain(w).recon.to,59)
  return w
}
function decide(template,response,sweep=false) {
  const w=restore(template),h=human(w)
  if(sweep) apply(w,h,{type:'sweep',to:59})
  if(response!=='reserve') {
    apply(w,h,{type:'claim',from:58,to:57})
    apply(w,h,response==='relief'?{type:'supply',from:58,to:59}:{type:'claim',from:58,to:54})
  }
  advance(w,1)
  return w
}

test('an observed reserve or approaching relief redirects Rain. Spending both waves elsewhere invites a raid.',()=>{
  const w=bank()
  const reserve=decide(w,'reserve'), raid=decide(w,'expand'), relief=decide(w,'relief')
  assert.equal(human(raid).stock,human(relief).stock)
  assert.equal(raid.nodes[57].guard,4)
  assert.equal(relief.nodes[57].guard,4)
  assert.match(human(raid).chronicle[0],/found no support/)
  assert.match(human(reserve).chronicle[0],/staffed reserve/)
  assert.match(human(relief).chronicle[0],/saw relief/)
  assert.ok(trips(raid).some(r=>r.to===59 && r.type==='raid'))
  for(const v of [reserve,relief]) {
    assert.deepEqual(trips(v).map(r=>r.to),[56,56])
    assert.equal(rain(v).recon.until,750)
  }
  advance(raid,26)
  advance(relief,26)
  assert.equal(raid.nodes[58].guard,10)
  assert.equal(relief.nodes[58].guard,12)
})

test('a swept watch cannot read neighboring strength, incoming relief or private plans',()=>{
  const w=bank()
  const plain=decide(w,'reserve'), swept=decide(w,'reserve',true)
  // Clearing a scout who could already see a reserve wastes a guard.
  assert.deepEqual(trips(plain),trips(swept))
  for(const action of ['reserve','expand','relief']) {
    const v=decide(w,action,true)
    assert.match(human(v).chronicle[0],/lost its scout/)
    assert.deepEqual(trips(v),trips(swept))
    assert.deepEqual(rain(v).recon,rain(swept).recon)
    const stranger=register(v)
    const view=snapshot(v,stranger,4)
    assert.ok(!JSON.stringify(view).includes('recon'))
    assert.ok(!view.log.some(line=>/scout|support|reserve/.test(line)))
    assert.equal(snapshot(v,rain(v),4).nodes.find(n=>n.id===58).guard,undefined)
  }
})

test('a different occupant during the watch cancels the old plan',()=>{
  const w=arrive(15,55,true)
  advance(w,509)
  assert.equal(rain(w).recon.to,54)
  assert.notEqual(w.nodes[53].owner,rain(w).recon.owner)
  advance(w,1)
  assert.equal(rain(w).recon,undefined)
})
