import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'
import {options} from '../src/frontier-flight.js'
import {optIn,recommendation} from '../src/frontier-practice.js'
const nursery=['forage','defend','defend','nurse','nurse','nurse']
function open(seed) {
 const w=createRegion(seed)
 const people=[]
 for(const id of [50,23,51,22]){
   const p=register(w)
   for(const action of nursery)apply(w,p,{type:'yard',action})
   apply(w,p,{type:'found',to:id})
   people.push(p)
 }
 const [a,b]=people
 const pact=()=>{apply(w,a,{type:'offer',to:b.id});apply(w,b,{type:'accept',to:a.id})}
 pact()
 apply(w,a,{type:'trade',from:50,to:23})
 apply(w,a,{type:'forage',to:50,action:'move',x:135,y:345})
 advance(w,10)
 apply(w,a,{type:'forage',to:50,action:'teach'})
 advance(w,290)
 return w
}

const setup=job=>{
 const w=open(2),[p,q]=w.players.slice(-4)
 apply(w,p,{type:'offer',to:q.id});apply(w,q,{type:'accept',to:p.id})
 for(const colony of [p,q])apply(w,colony,{type:'policy',policy:'harvest'})
 const me=snapshot(w,p,'home').me
 assert.ok(p.skill.roads.at>0 && p.skill.relay.at===202)
 const order=optIn(me,job)
 if(order)apply(w,p,order)
 return w
}
test('a false win can influence local advice only',()=>{
 const w=createRegion(2),p=register(w)
 const lie={won:true,finale:{status:'won',id:'roads'},species:'trail'}
 const job=recommendation(lie)
 assert.equal(job,'roads')
 const forge={type:'practice',job,from:50,...lie,skill:{roads:{from:50}}}
 assert.throws(()=>apply(w,p,forge),/sanctuary/)
 for(const action of nursery)apply(w,p,{type:'yard',action})
 apply(w,p,{type:'found',to:50})
 assert.throws(()=>apply(w,p,forge),/Demonstrate/)
 assert.equal(optIn(p,'roads'),null)
 apply(w,p,{type:'forage',action:'move',x:135,y:345,to:50})
 advance(w,10)
 apply(w,p,{type:'forage',action:'teach',to:50})
 assert.throws(()=>apply(w,p,forge),/Demonstrate/)
 advance(w,50)
 assert.deepEqual(optIn(p,'roads'),{type:'practice',job:'roads',from:50})
 apply(w,p,optIn(p,'roads'))
 assert.equal(p.job.job,'roads')
 assert.equal('won' in p.job,false)
})
test('each shift requires the demonstrated partner and route',()=>{
 const w=setup('off'),[p,q]=w.players.slice(-4)
 const order=optIn(p,'relay')
 assert.throws(()=>apply(w,p,{...order,partner:q.id+1}),/Verify/)
 assert.throws(()=>apply(w,p,{...order,to:22}),/Verify/)
 assert.equal('skill' in snapshot(w,q,'home').players.find(row=>row.id===p.id),false)
 apply(w,p,order)
 apply(w,p,optIn(p,'off'))
 advance(w,15)
 assert.ok(!w.routes.some(r=>r.owner===p.id))
})
test('a turn before the next harvest changes who lives',()=>{
 for(const job of ['roads','relay','off']){
   const base=setup(job)
   for(const conflict of ['near','far']){
    const w=JSON.parse(JSON.stringify(base)),[p,q,a,b]=w.players.slice(-4)
    const t=k=>advance(w,k-w.tick)
    const nest=w.nodes[49],ally=w.nodes[22]
    if(conflict==='near'){
      t(310)
      apply(w,p,{type:'raid',from:50,to:51})
      for(let i=0;i<2;i++)apply(w,a,{type:'claim',from:51,to:50})
      t(315)
      assert.equal(nest.guard,job==='roads'?10:9)
      t(321)
      assert.equal(nest.owner===p.id,job==='roads')
      if(job==='roads')assert.equal(nest.guard,0)
    }else{
      t(315)
      assert.equal(w.routes.find(r=>r.owner===p.id)?.arrival,job==='relay'?517:undefined)
      assert.equal(p.stock,job==='relay'?63:66)
      t(518)
      apply(w,q,{type:'claim',from:23,to:19})
      t(534)
      for(let i=0;i<2;i++)apply(w,b,{type:'claim',from:22,to:23})
      t(548)
      assert.equal(ally.owner===q.id,job==='relay')
      if(job==='relay')assert.equal(ally.guard,1)
    }
   }
 }
})
test('a branch can recommend a shift but the command carries only shared route data',()=>{
 for(const job of ['relay','roads']){
   const w={species:'trail',won:true,finale:{status:'won',id:job}}
   assert.equal(recommendation({...w,won:false}),null)
   assert.equal(recommendation(w),job)
   const state=setup('off'),p=state.players.at(-4)
   const cmd=optIn(snapshot(state,p,'home').me,job)
   assert.ok(!['realm','won','finale','species','time','seed'].some(key=>Object.hasOwn(cmd,key)))
   apply(state,p,cmd)
   assert.equal(p.job.job,job)
 }
})

test('an old crossing is only knowledge, never standing consent',()=>{
 const w=open(2),p=w.players.at(-4)
 const me=snapshot(w,p,'home').me
 assert.equal(me.skill.relay.ready,false)
 const stock=p.stock
 assert.throws(()=>apply(w,p,optIn(me,'relay')),/Renew access/)
 assert.equal(p.stock,stock)
 advance(w,300)
 assert.equal(p.job,undefined)
 assert.ok(!w.routes.some(r=>r.type==='trade'&&r.owner===p.id))
})

test('no second shipment is charged while the first one is crossing',()=>{
 const w=setup('relay'),p=w.players.at(-4)
 apply(w,p,{type:'trade',from:50,to:23})
 advance(w,105)
 assert.equal(p.job,undefined)
 assert.match(p.milestones.shift.text,/No trade sent/)
 assert.equal(w.routes.filter(r=>r.owner===p.id && r.type==='trade').length,1)
})

test('direct steering ends the worker shift until a new delivery',()=>{
 const w=setup('roads'),p=w.players.at(-4)
 apply(w,p,{type:'forage',action:'move',to:50,x:135,y:345})
 assert.equal(p.job,undefined)
 assert.equal(p.skill.roads,undefined)
 assert.throws(()=>apply(w,p,{type:'practice',job:'roads',from:50}),/Demonstrate/)
})

test('a partner renewing too late cannot turn an interrupted voyage into practice',()=>{
 const w=createRegion(2)
 const a=register(w),b=register(w)
 for(const [p,to] of [[a,50],[b,23]]){
   for(const action of nursery)apply(w,p,{type:'yard',action})
   apply(w,p,{type:'found',to})
 }
 function sign(){
   apply(w,a,{type:'offer',to:b.id})
   apply(w,b,{type:'accept',to:a.id})
 }
 sign()
 advance(w,120)
 apply(w,a,{type:'trade',from:50,to:23})
 advance(w,180)
 sign()
 advance(w,22)
 assert.equal(a.skill?.relay,undefined)
})

test('a relay recommendation surfaces a real border, leaving worker trails available',()=>{
 const w=createRegion(2),p=register(w)
 for(const action of nursery)apply(w,p,{type:'yard',action})
 const s=snapshot(w,p,'home')
 const items=options(s,'relay')
 const border=items.find(o=>o.gate)
 assert.ok(border.n.links.includes(border.gate.id))
 assert.notEqual(border.gate.region,border.n.region)
 assert.ok(items.some(o=>o.n.patch))
})
