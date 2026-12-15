import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {createLineage,inherit} from '../src/lineage.js'
import {frameHTML,familyHTML,strong,frameCost} from '../src/descent.js'
import {fedBy,nurseryHTML} from '../src/brood.js'

function colony(species='fungus'){
  const s=createGame(42)
  s.lineage=createLineage(species)
  s.protein=2
  return s
}
const plan=(s,choice='large')=>command(s,{type:'nutrition',plan:choice})
function until(s,done,seconds=20){
  for(let i=0;i<30*seconds&&!done();i++)step(s)
  assert.ok(done(),String(done)+' at '+s.time)
}
function feed(s){
  const before=s.protein
  command(s,{type:'feed'})
  until(s,()=>s.protein<before)
}
const html=s=>nurseryHTML(s,(label,action)=>label+' '+action)

test('ordinary brood remembers real nursing, without inventing a past for the starting pupa',()=>{
  for(const species of ['trail','guard','seed','fungus']){
    const s=colony(species)
    assert.equal(fedBy(s.brood[0]),'')
    if(species!=='fungus'){
      plan(s)
      assert.doesNotMatch(html(s),/nutrition:large/)
    }
    feed(s)
    assert.equal(s.pupae,2)
    assert.equal(s.larvae,0)
    assert.equal(s.stats.fed,1)
    assert.equal(s.protein,1)
    assert.match(html(s),/Fed by Worker 01/)
    until(s,()=>s.issued===3,241)
    assert.equal(fedBy(s.ants.find(a=>!a.rival&&a.number===2).career),'')
    const grown=s.ants.find(a=>!a.rival&&a.number===3)
    assert.equal(fedBy(grown.career),'Fed by Worker 01')
    assert.equal(strong(grown),false)
  }
})

test('reverse course before or after the first feed, even on a restored save',()=>{
  let s=colony()
  plan(s)
  plan(s,'ordinary')
  assert.equal(s.larvae,1)
  assert.equal(s.protein,2)
  plan(s)
  feed(s)
  assert.equal(s.stats.fed,0)
  assert.equal(s.larvae,1)
  s=JSON.parse(JSON.stringify(s))
  plan(s,'ordinary')
  plan(s,'ordinary')
  assert.equal(s.protein,1)
  assert.equal(s.stats.fed,1)
  assert.equal(s.larvae,0)
  assert.equal(s.pupae,2)
  assert.equal(s.brood[1].progress,0)
  assert.ok(!s.brood[1].major)
  assert.equal(s.ants[0].career.fed,1)
})

test('two different nurses serve one larva, then growth, full pupation and real upkeep',()=>{
  const s=colony()
  plan(s)
  plan(s)
  feed(s)
  const sister=worker(s)
  command(s,{type:'role',id:sister.id,role:'nurse'})
  until(s,()=>!s.protein)
  const b=s.brood[1],time=s.time
  assert.equal(b.stage,'growing')
  assert.equal(s.stats.fed,1)
  assert.deepEqual(b.nurses,[{number:1,hand:true},{number:2,hand:false}])
  assert.equal(s.larvae,0)
  assert.equal(s.pupae,1)
  plan(s,'ordinary')
  until(s,()=>b.stage==='pupa',46)
  assert.ok(Math.abs(s.time-time-45)<.034)
  until(s,()=>s.issued===4,241)
  assert.ok(Math.abs(s.time-time-285)<.034)
  const a=s.ants.find(a=>!a.rival&&a.number===4)
  assert.ok(strong(a))
  assert.equal(frameCost([a]),.22)
  assert.equal(fedBy(a.career),'Fed by Workers 01 & 02')
  assert.match(frameHTML(a),/Raised on two meals/)
  assert.doesNotMatch(frameHTML(a),/Maternal/)
  // A migrant with no genotype should also render in the family record.
  s.lineage=inherit(s.lineage,'garden','mixed',1)
  assert.doesNotMatch(familyHTML(s),/undefined/)
})

test('the second meal changes size without changing either inherited copy',()=>{
  const s=colony()
  s.lineage=inherit(s.lineage,'garden','mixed',4)
  const control=structuredClone(s)
  plan(s)
  feed(s)
  feed(s)
  feed(control)
  const daughter=world=>{
    until(world,()=>world.issued===3,300)
    return world.ants.find(a=>!a.rival&&a.number===3).career.frame
  }
  const ordinary=daughter(control),large=daughter(s)
  assert.equal(large.size,1)
  assert.ok(large.raised)
  assert.ok(large.genes?.length===2)
  assert.deepEqual(large.genes,ordinary.genes)
})
