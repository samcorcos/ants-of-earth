import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {pullHTML,teamReady} from '../src/drag.js'

// Earn two peach loads and scout the southern beetle before Worker 02 emerges.
// Remain under direct control through the first arrival and return for a retry.
function meet(first=false){
  const s=createGame(42),w=campaign(s)
  function at(t,c){
    while(s.tick<t*30){step(s);recordHistory(s);advance(w,1/30)}
    if(c)command(s,c)
  }
  at(0,{type:'move',x:1460,y:1060})
  at(8,{type:'food',id:0})
  at(26,{type:'food',id:0})
  at(49,{type:'dig'})
  at(95,{type:'move',x:1300,y:1550})
  at(102,{type:'food',id:2})
  at(112,{type:'move',x:1150,y:1200})
  at(161,{type:'food',id:2})
  if(first)chooseTrip(s,0)
  at(182)
  const lead=s.ants.find(a=>a.id===s.player)
  assert.equal(lead.task,'waiting')
  assert.equal(lead.auto,false)
  const options=pullHTML(s,k=>k)
  assert.match(options,/id="beetle" open/)
  assert.equal(teamReady(s,lead),!first)
  return {s,at,lead,options}
}

for(const mode of ['wait','cut','pull'])test('direct worker at the beetle · '+mode,()=>{
  const {s,at,lead,options}=meet()
  const start=s.foods[2].amount,loads=s.stats.delivered
  assert.match(options,/You \+ #2 · Pull returns both to Auto/)
  assert.match(options,/drag:cut-2/)
  assert.match(options,/drag:2/)
  if(mode!=='wait')at(182,{type:'drag',key:mode==='cut'?'cut-2':'2'})
  const pull=mode==='pull'
  assert.equal(!!lead.grip,pull)
  at(199)
  assert.equal(s.stats.delivered-loads,pull?0:2)
  at(218)
  assert.equal(start-s.foods[2].amount,pull?3:2)
  assert.equal(s.stats.delivered-loads,pull?3:2)
  assert.equal(lead.auto,pull)
})

test('neither beetle order interrupts a promised first trip',()=>{
  const {s,at,options}=meet(true)
  const helper=s.ants.find(a=>!a.rival&&a.number===2)
  assert.match(options,/Worker 02 is on her first trip/)
  assert.doesNotMatch(options,/drag:/)
  for(const key of ['cut-2','2'])assert.equal(command(s,{type:'drag',key}),false)
  at(199)
  assert.equal(helper.career.firstTrip.source,0)
  assert.equal(s.foods[2].amount,10)
})
