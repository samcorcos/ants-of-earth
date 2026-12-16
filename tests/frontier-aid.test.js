import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,snapshot,register,migrate} from '../server/region.js'
import {neighboringLandings,offerHelp,supplyTerms} from '../src/frontier-aid.js'

const tools={
  distance:(a,b)=>4+Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4),
  owner:(s,id)=>s.players.find(p=>p.id===id).name,
  button:(action,label)=>action+' '+label,
  esc:String
}
const claim=(w,c,from,to)=>apply(w,c,{type:'claim',from,to})
function loss(){
  const w=createRegion(42)
  const [a,b,c]=[4,7,3].map(to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  // The victim issues nothing until returning at 150.
  advance(w,45)
  claim(w,c,3,4)
  claim(w,c,3,4)
  advance(w,45)
  claim(w,c,3,4)
  advance(w,60)
  assert.equal(a.milestones.defeat.tick,101)
  return JSON.stringify(w)
}

test('the returning player can find a real pact route without assuming supply or reading another pantry',()=>{
  const w=migrate(JSON.parse(loss()))
  const [a,b]=w.players.slice(-3)
  const s=snapshot(w,a,0)
  const choices=()=>neighboringLandings(s,0,null,tools)
  assert.match(choices(),/landing:8:0 Inspect East bank.*Grove 2.*Honeydew stand is 11s away/)
  assert.match(choices(),/landing:6:0 Inspect Fallen peach/)
  assert.match(choices(),/No aid is promised/)
  assert.equal(neighboringLandings(s,1,null,tools),'')
  assert.equal(s.players.find(p=>p.id===b.id).stock,undefined)
  const pact=s.deals[0]
  pact.accepted=false
  assert.equal(choices(),'')
  pact.accepted=true
  pact.expires=s.tick+11
  assert.doesNotMatch(choices(),/East bank/)
  pact.expires=s.tick+120
  s.nodes.find(n=>n.id===7).guard=5
  assert.equal(choices(),'')
})

test('a donated team costs five stock and five guards. An inbound team suppresses another prompt',()=>{
  const w=migrate(JSON.parse(loss()))
  const [a,b]=w.players.slice(-3)
  apply(w,a,{type:'found',to:8})
  const s=snapshot(w,b,0)
  const from=s.nodes.find(n=>n.id===7),to=s.nodes.find(n=>n.id===8)
  assert.match(offerHelp(s,from,tools),/leaves 7 here.*rescue:7:8/)
  assert.match(supplyTerms(s,from,to,11),/7 stay here/)
  const before=b.stock
  apply(w,b,{type:'supply',from:7,to:8})
  assert.equal(w.nodes[6].guard,7)
  assert.equal(b.stock,before-5)
  assert.equal(offerHelp(snapshot(w,b,0),from,tools),'')
  s.deals[0].expires=w.tick+11
  assert.equal(offerHelp(s,from,tools),'')
  assert.match(supplyTerms(s,from,to,11),/expires/)
  s.deals[0].expires=w.tick+100
  s.me.stock=4
  assert.equal(offerHelp(s,from,tools),'')
})

test('helping a modest landing can matter more than a full garrison. Helping the rich one can fail',()=>{
  const previous=loss()
  for(const [to,rally,help] of [[8,false,false],[8,true,false],[8,true,true],[8,false,true],[6,false,true]]){
    const w=migrate(JSON.parse(previous)),[a,b,c]=w.players.slice(-3)
    const site=w.nodes[to-1]
    apply(w,a,{type:'found',to,rally})
    if(help)apply(w,b,{type:'supply',from:7,to})
    advance(w,24)
    claim(w,c,4,8)
    claim(w,c,4,8)
    advance(w,16)
    if(to===8)assert.equal(site.owner===a.id,help||rally)
    advance(w,110)
    const held=to===8&&help&&!rally
    assert.equal(site.owner===a.id,held)
    if(held){
      advance(w,300)
      assert.equal(site.owner,a.id)
      assert.equal(a.stock,29)
      assert.notEqual(w.nodes[6].owner,b.id)
    }
  }
})

test('a return favor plus a worker can protect both colonies, but the same help can backfire',()=>{
  const start=migrate(JSON.parse(loss()))
  const [guest,host,rival]=start.players.slice(-3)
  apply(start,guest,{type:'found',to:8})
  apply(start,host,{type:'supply',from:7,to:8})
  advance(start,24)
  claim(start,rival,4,8)
  claim(start,rival,4,8)
  advance(start,6)
  function replay(path,nurses,help){
    const w=structuredClone(start),[a,b]=w.players.slice(-3)
    if(nurses)apply(w,b,{type:'duty',action:'start',to:7})
    for(const step of path)apply(w,b,{type:'scout',to:7,step})
    if(path.length)apply(w,b,{type:'teach',to:7})
    let lost=null
    const sent=[]
    for(let t=285;t<=600;t+=15){
      advance(w,t-w.tick)
      if(w.nodes[6].owner!==b.id)lost??=t
      if(t===315){
        apply(w,a,{type:'offer',to:b.id})
        apply(w,b,{type:'accept',to:a.id})
      }
      if(!help)continue
      const s=snapshot(w,a,0),from=s.nodes.find(n=>n.id===8)
      if(from.owner!==a.id||s.routes.some(r=>r.to===8&&['claim','raid'].includes(r.type)))continue
      if(offerHelp(s,from,tools).includes('rescue:8:7')){
        apply(w,a,{type:'supply',from:8,to:7})
        sent.push(t)
      }
    }
    assert.equal(w.nodes[7].owner,a.id)
    return {lost,sent}
  }
  const moss=[1,2,3,6],root=[4,5,6]
  assert.equal(replay([],false,true).lost,405)
  assert.equal(replay(root,false,false).lost,375)
  for(const path of [moss,root])assert.deepEqual(replay(path,false,true),{lost:null,sent:[285,405,420,435,480]})
  assert.equal(replay(moss,true,false).lost,585)
  assert.deepEqual(replay(moss,true,true),{lost:435,sent:[405]})
})

test('a team arriving with two earlier claims cannot defend the landing',()=>{
  const base=migrate(JSON.parse(loss())),[a,b,c]=base.players.slice(-3)
  apply(base,a,{type:'found',to:8})
  advance(base,24)
  claim(base,c,4,8)
  claim(base,c,4,8)
  for(const [wait,clock] of [[0,/1s before 2 claims/],[1,/tie 2 claims in 11s.*Earlier orders/],[2,/1s after 2 claims/]]){
    const w=migrate(structuredClone(base)),donor=w.players[b.id-1]
    advance(w,wait)
    const state=snapshot(w,donor,0)
    const from=state.nodes.find(n=>n.id===7),to=state.nodes.find(n=>n.id===8)
    const terms=(view={},origin={})=>supplyTerms({...state,...view},{...from,...origin},to,tools.distance(from,to))
    assert.match(terms(),clock)
    assert.doesNotMatch(terms({routes:[]}),/claims/)
    assert.doesNotMatch(terms({me:{...state.me,stock:4}}),/claims/)
    assert.doesNotMatch(terms({},{guard:5}),/claims/)
    assert.equal(terms({},{owner:a.id}),'')
    assert.equal(terms({},{links:[]}),'')
    assert.equal(terms({deals:[]}),'')
    assert.match(terms({deals:state.deals.map(d=>({...d,expires:w.tick+11}))}),/expires before aid/)
    apply(w,donor,{type:'supply',from:7,to:8})
    advance(w,197-w.tick)
    assert.equal(w.nodes[7].owner===a.id,wait===0)
  }
})
