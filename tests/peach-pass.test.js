import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {firstForecast} from '../src/first-patch.js'
import {chooseTrip,handoffGoal} from '../src/first-trip.js'
import {command} from '../src/sim.js'
import {approach} from './shaft-window-run.js'
import {patchPlan} from '../src/patch-routes.js'
import {terrainView} from '../src/mechanics/view.js'
import {play} from './shoreline-run.js'
import {opened} from './east-peach-run.js'
import {begin,observe,restore} from './peach-pass-run.js'

const hint=(s,route)=>firstForecast(s,s.foods[0],patchPlan(s,s.player)[route],false,false).tip

test('an eight-second pause makes the rim miss a handoff at River north but leaves time at Canal',()=>{
  for(const name of ['north','canal']){
    const w=opened(name),s=site(w).sim
    assert.doesNotMatch(hint(s,'bridge'),/Brood/)
    play(w,8)
    const before=JSON.stringify(w)
    const north=name==='north'
    assert.equal(hint(s,'bridge').includes('Brood'),north)
    assert.doesNotMatch(hint(s,'direct'),/Brood/)
    if(north){
      assert.match(hint(s,'bridge'),/Worker 02 emerges in ~24s/)
      assert.doesNotMatch(hint({...s,firstTrip:{source:0}},'bridge'),/Brood/)
      assert.doesNotMatch(hint({...s,foods:[{...s.foods[0],amount:2}]},'bridge'),/Brood/)
      assert.doesNotMatch(hint({...s,brood:[]},'bridge'),/Brood/)
    }
    assert.equal(JSON.stringify(w),before)
    for(const path of ['east','direct','rim']){
      const result=begin(w,path,'pass')
      const expected=!(north&&path==='rim')
      assert.equal(result.canTeach,expected)
      assert.equal(result.passed,expected)
      assert.equal(result.chosen<180,expected)
    }
    play(w,15)
    assert.doesNotMatch(hint(s,'bridge'),/Brood/)
  }
})

test('after an east delivery the park yields to Brood, and the apprentice returns via the paid gate after reload',()=>{
  const original=opened('north'),trial=begin(original,'east','pass'),s=site(trial.w).sim
  const a=s.ants[0],pending={...s,firstTrip:null}
  assert.equal(s.stats.fed,0)
  assert.equal(terrainView(s).goal(s,a),undefined)
  assert.equal(handoffGoal(pending,a,a.inside)[2],'stores')
  assert.equal(handoffGoal(s,a,a.inside)[2],'stores')
  const passed=observe(restore(trial.w),315)
  const focus=observe(restore(begin(original,'east','focus').w),315)
  assert.equal(passed.takes,180)
  assert.ok(Math.abs(passed.gates[0][1]-s.home.x)<3)
  assert.equal(passed.gates[0][2],s.shaft.x)
  assert.deepEqual(passed.gates[1].slice(1),[s.shaft.x,s.shaft.x])
  assert.ok(passed.meals[0][0]<focus.meals[0][0])
  assert.equal(passed.meals[0][1],1)
  assert.ok(passed.stocks[270][0]<focus.stocks[270][0])
})

test('the second loaded return keeps the shaft warning and offers Brood only while it can accept Repeat',()=>{
  for(const policy of ['trunk','mesh']){
    const w=approach('north',policy),s=site(w).sim,a=s.ants[0]
    const card=()=>terrainView(s).goal(s,a)
    assert.equal(card()[2],'orders')
    assert.ok(play(w,80,()=>a.load&&a.x<1450&&s.stats.delivered===1))
    const [title,hint,action]=card()
    assert.equal(title,policy==='trunk'?'Shaft or another load?':'One more load?')
    assert.match(hint,policy==='trunk'?/View nest → East shaft.*empty the pantry/:/Upkeep may leave less/)
    assert.match(hint,/Open Brood to pass the run/)
    assert.ok(hint.length<=140)
    assert.equal(action,'stores')
    chooseTrip(s,0,true)
    assert.equal(s.firstTrip.repeat,true)
    assert.equal(card()[2],undefined)
    assert.doesNotMatch(card()[1],/Open Brood/)
    command(s,{type:'shaft'})
    assert.equal(card()[0],'East shaft queued')
    assert.equal(card()[2],undefined)
  }
})
