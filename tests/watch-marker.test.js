import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {activeMarker,markerGoal,markerHTML,markerOrder,washHTML,washLabel} from '../src/markers.js'

function incident(){
  const w=campaign(createGame(17))
  w.won=true
  const home=site(w),s=home.sim,coast=site(w,'coast')
  for(const id of ['house','creek','coast'])Object.assign(site(w,id),{owner:'us',sim:createGame(17)})
  coast.sim.sugar=0
  const a=s.ants.find(a=>a.id===s.player)
  Object.assign(a,{auto:true,errand:'marker',task:'idle'})
  const m={id:a.id,number:a.number,until:w.time+17}
  const p=s.pledge={to:'coast',kind:'sugar',state:'packing',packed:6,needed:6,markers:1,
    washout:{workers:[m],saved:0,start:w.time}}
  return {w,home,s,a,m,p,coast}
}

test('Atlas and recipient alert show the same real fork, timing and travel risk',()=>{
  const {w,home,a,m,p,coast}=incident()
  assert.equal(activeMarker(w,home,a.id),m)
  assert.match(markerGoal(w,a)[0],/17s left/)
  assert.match(washLabel(w,p),/75s/)
  assert.match(washHTML(w,home),/Review markers/)
  assert.equal(washHTML(w,home,true),'')
  assert.equal(washHTML(w,site(w,'creek')),'')
  const html=washHTML(w,coast,true)
  assert.match(html,/watchMarker:home:/)
  assert.match(html,/75s hold \+ 75s travel/)
  assert.match(html,/immediate departure may be late/)
  assert.doesNotMatch(html,/Review markers/)
  markerOrder(w,'home',0)
  assert.match(washHTML(w,coast),/watchMarker:home:/)
  assert.match(markerHTML(w,home),/more than 38s/)
  delete p.washout.start
  assert.match(washHTML(w,coast),/hold starts when full/)
  delete p.washout
  assert.equal(washHTML(w,home),'')
  assert.equal(washLabel(w,p),'')
})

test('an interrupted, returned or missing marker never presents a live link',()=>{
  for(const change of [
    ({s,a})=>command(s,{type:'switch',id:a.id}),
    ({a})=>a.number++,({a})=>a.errand='supply',({a})=>a.visiting=true,
    ({s})=>s.ants=[],({m})=>m.done=true,({m})=>m.back=true,
    ({home})=>home.owner='red',({coast})=>coast.sim.over=true
  ]){
    const state=incident(),{w,home,a,coast}=state
    change(state)
    assert.equal(activeMarker(w,home,a.id),undefined,String(change))
    assert.equal(markerGoal(w,a),undefined)
    assert.doesNotMatch(washHTML(w,coast),/watchMarker:/)
  }
})
