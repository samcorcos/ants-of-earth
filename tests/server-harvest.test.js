import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,register,createRegion,snapshot} from '../server/region.js'
import {workerField} from '../src/shared-field.js'

const at=(w,id)=>w.nodes[id-1]
const player=(w,id)=>w.players[at(w,id).owner-1]
const issue=(w,id,type,args)=>apply(w,player(w,id),{type,from:id,...args})
const view=(w,id)=>snapshot(w,player(w,id),'home')
const resume=w=>JSON.parse(JSON.stringify(w))
const until=(w,t)=>advance(w,t-w.tick)
const sites=[17,18,19]
function ground(w,id,action){
  const f=workerField(view(w,id),id)
  const {x,y}=f.crops[1+f.sites.indexOf(id)%2]
  issue(w,id,'forage',{to:id,ground:f.id,action,x,y})
}
function invite(w,[left,center,right]){
  issue(w,center,'harvestWatch',{action:'offer',from:left,via:center,to:right,
    left:at(w,left).owner,right:at(w,right).owner})
}
function watch(w,id,action='join'){
  issue(w,id,'harvestWatch',{action,id:1})
}
function open(group=sites,all=false){
  const w=createRegion(42)
  const founders=all?w.nodes.filter(n=>!n.owner).map(n=>n.id):[...sites,13,14,15,20,21,22,23]
  for(const to of founders){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  const [a,b,c]=group
  for(const site of group)ground(w,site,'move')
  until(w,12)
  for(const site of group)ground(w,site,'teach')
  for(const site of [a,c]){
    issue(w,b,'offer',{to:at(w,site).owner})
    issue(w,site,'accept',{to:at(w,b).owner})
  }
  invite(w,group)
  watch(w,a)
  return w
}
function launch(){
  const w=open()
  watch(w,19)
  return w
}

test('no compulsory signing, invented lesson, inspection by outsiders or stale consent',()=>{
  const w=open()
  assert.equal(view(w,13).watches,undefined)
  assert.equal(view(w,13).me.harvest,undefined)
  assert.throws(()=>watch(w,13),/no longer open/)
  assert.throws(()=>watch(w,17),/already been signed/)
  ground(w,17,'home')
  assert.throws(()=>watch(w,19),/resume a taught trail/)
  assert.equal(w.harvests[0].approved[2],false)
  ground(w,17,'teach')
  ground(w,19,'home')
  assert.throws(()=>issue(w,19,'harvestWatch',{id:1,action:'join',auto:true}),/Teach a food trail/)
  until(w,192)
  assert.equal(w.harvests.length,0)
  assert.equal(player(w,19).harvestReady,undefined)
  assert.throws(()=>watch(w,19),/no longer open/)
  assert.throws(()=>invite(w,sites),/Wait before offering/)
})

test('each side pays actual crop and two guards, must reach the center and can leave before assembly',()=>{
  const a=launch(), b=resume(a)
  watch(b,17,'leave')
  until(a,54)
  until(b,54)
  for(const id of sites){
    assert.equal(at(b,id).guard-at(a,id).guard,2)
    assert.equal(player(b,id).stock-player(a,id).stock,1)
    assert.equal(player(b,id).harvestReady,86412)
  }
  assert.throws(()=>invite(b,sites),/already committed/)
  assert.equal(a.routes.filter(r=>r.type==='muster').length,2)
  assert.throws(()=>watch(a,18,'keep'),/assembled/)
  const outside=view(a,13)
  assert.deepEqual(Object.keys(outside.watches.active[0]).sort(),['id','people','sites','until'])
  assert.equal(outside.routes.some(r=>r.harvest),false)
  watch(a,19,'leave')
  assert.equal(a.routes.filter(r=>r.type==='muster').length,0)
  until(a,90)
  assert.throws(()=>watch(a,18,'keep'),/no longer open/)
})

function campaign(w,to,seize){
  for(const id of [18,19])issue(w,id,'policy',{policy:'harvest'})
  // The hub gambles on a sortie just as the rival attacks.
  issue(w,18,'raid',{to:14})
  issue(w,18,'claim',{to:14})
  if(seize)watch(w,18,'keep')
  const from=to===19?15:14
  issue(w,from,'claim',{to})
  issue(w,from,'claim',{to})
  until(w,157)
  if(to===19)issue(w,23,'claim',{to})
  return resume(w)
}

test('the same six guards save a distant wing or the exposed keeper, never both',()=>{
  const entry=launch()
  issue(entry,17,'charter',{species:'fungus'})
  until(entry,142)
  for(const target of [18,19])for(const keep of [false,true]){
    const w=campaign(resume(entry),target,keep)
    if(target===19&&!keep){
      assert.deepEqual(w.harvests[0].dispatch,{to:19,arrival:165})
      until(w,164)
      assert.equal(at(w,19).guard,2)
      until(w,165)
      assert.equal(at(w,19).guard,8)
      assert.equal(player(w,17).records.fungus.earnedAt,165)
    }
    until(w,172)
    const held=at(w,target).owner===at(entry,target).owner
    assert.equal(held,target===18?keep:!keep)
    if(held)assert.equal(at(w,target).guard,target===18?1:3)
    if(keep){
      assert.equal(w.deals.length,0)
      assert.equal(w.harvests.length,0)
      assert.equal(player(w,18).seized.tick,142)
      assert.match(view(w,13).watches.news[0].text,/broke faith/)
      assert.throws(()=>watch(w,18,'keep'),/no longer open/)
    }else if(target===18){
      assert.equal(w.harvests.length,0)
      assert.match(view(w,13).watches.news[0].text,/Lost Boulder/)
    }
  }
})

test('full pantry still finances real relief after pacts lapse, then stops on the third call',()=>{
  const w=launch()
  for(const t of [142,500,900,1300]){
    until(w,t)
    if(t===500){
      assert.equal(player(w,17).stock,80)
      assert.equal(w.deals.length,0)
      assert.throws(()=>issue(w,17,'claim',{to:18}),/Stand down/)
    }
    issue(w,13,'claim',{to:17})
  }
  until(w,1800)
  assert.equal(w.harvests[0].calls,3)
  assert.deepEqual(w.harvests[0].teams,[0,0,0])
  assert.equal(view(w,13).watches.news.filter(e=>e.text.startsWith('Relief reached')).length,3)
})

test('a full initial continent with 32 AI founders defends and expires unattended after one world day',()=>{
  const w=open([21,22,23],true)
  watch(w,23)
  // Shale can return while all three watch members are still rearming.
  // The first relief call reaches Ridge, but the next two claims take it.
  const alone=resume(w)
  until(alone,1900)
  assert.equal(alone.harvests[0].calls,1)
  assert.equal(at(alone,23).guard,9)
  assert.equal(alone.routes.filter(r=>r.to===23&&r.type==='claim'&&r.arrival===1901).length,2)
  until(alone,1901)
  assert.equal(at(alone,23).owner,at(w,24).owner)
  assert.equal(alone.harvests.length,0)
  assert.match(view(alone,22).watches.news[0].text,/Lost Ridge/)

  // The former Moss defense still reassembles after the first call.
  // With more field competition Cedar eventually takes Dam on that branch.
  const moss=resume(w)
  for(const step of [1,2,3,6])issue(moss,23,'scout',{to:23,step})
  issue(moss,23,'teach',{to:23})
  until(moss,3500)
  assert.ok(at(moss,23).detour.uses>0)
  assert.equal(moss.harvests[0].calls,1)
  assert.deepEqual(moss.harvests[0].teams,[2,2,2])

  // Teach Root instead. No further orders for a full day.
  for(const step of [4,5,6])issue(w,23,'scout',{to:23,step})
  issue(w,23,'teach',{to:23})
  until(w,3500)
  assert.ok(at(w,23).detour.uses>0)
  assert.equal(w.harvests[0].calls,1)
  assert.deepEqual(w.harvests[0].teams,[2,2,2])
  const later=resume(w)
  until(later,86412)
  assert.equal(later.harvests.length,0)
  assert.equal(at(later,22).owner,at(w,22).owner)
  assert.ok(view(later,22).watches.news.some(e=>e.text.startsWith('Day ended.')))
  assert.ok(player(later,22).milestones.watchResult.tick>12)
  assert.ok(!later.routes.some(r=>r.harvest))
  for(const id of [21,23])assert.equal(at(later,id).owner,at(w,id).owner)
  assert.ok(at(later,23).detour.uses>at(w,23).detour.uses)
  assert.equal(view(later,22).watches.news.filter(e=>e.text.startsWith('Relief reached')).length,3)
})
