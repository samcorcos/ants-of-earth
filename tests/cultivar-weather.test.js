import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,workers} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {landingWeather} from '../src/seasons-long.js'
import {arriveSpecial} from '../src/budding.js'
import {expeditionHTML} from '../src/expedition.js'
import {firstCrop,starterHTML} from '../src/cultivar.js'

// Controlled timing cases. The full campaign comparison starts from an
// earned Pantry Lane, turns on the early weather cycle and plays the flight.
function pantry(){
  const w=campaign(createGame(42),'fungus'),n=site(w,'house'),s=createGame(43)
  Object.assign(n,{owner:'us',sim:s,parent:'home'})
  Object.assign(w,{time:4455,climateStart:4500,active:n.id,unlocked:true})
  while(workers(s)<6)worker(s)
  const nurse=s.ants.find(a=>!a.rival&&a.id!==s.player)
  Object.assign(nurse,{role:'nurse',inside:true,auto:true})
  Object.assign(s,{habitat:n.id,lineage:createLineage('fungus',43),rooms:1,capacity:7,sugar:20,protein:4})
  Object.assign(s.lineage.economy,{garden:8,harvest:1,culture:'wet'})
  return {w,s}
}

test('the preflight comparison and arrival agree when drought starts in flight',()=>{
  const {w,s}=pantry(),before=structuredClone(w)
  const html=expeditionHTML(w,'creek','')
  assert.match(html,/Wet fungus.*Leaving now, expect two Nurses for growth in a dry chamber/)
  assert.match(html,/Drought ends about 18 min after landing. The chamber turns wet/)
  assert.match(html,/Dry<\/b> · Starter crop · 8s with one Nurse inside/)
  assert.match(html,/Wet fungus · first crop in about 15s with two Nurses inside/)
  assert.deepEqual(w,before)
  const landing=landingWeather({...w,time:w.time+50},'creek')
  assert.deepEqual(landing,landingWeather(w,'creek',50))
  for(const culture of ['wet','dry']){
    const child={habitat:'creek',lineage:createLineage('fungus',90)}
    child.lineage.economy.culture=culture
    const note=arriveSpecial({sim:s},{special:{kind:'garden'}},child,landing)
    assert.match(note,culture==='wet'?/Two Nurses/:/Assign a Nurse/)
    assert.equal(child.lineage.economy.progress,.75)
  }
})

test('a weather change during the first crop replaces an unreliable single time',()=>{
  const {w,s}=pantry()
  function preview(time){
    const weather=landingWeather({...w,time},'creek',50)
    return starterHTML(s,'creek',weather)
  }
  assert.match(preview(4446),/one Nurse at landing, then two Nurses after 4s/)
  assert.doesNotMatch(preview(4446),/crop in about/)
  assert.match(preview(5526),/two Nurses at landing, then one Nurse after 4s/)
  assert.match(preview(5530),/8s with one Nurse inside/)
  assert.match(preview(4450),/15s with two Nurses inside/)
  s.lineage.economy.culture='dry'
  const sky=landingWeather({...w,time:4461},'garden',35)
  assert.match(starterHTML(s,'garden',sky),/one Nurse at landing, then faster growth after 4s/)
  delete s.lineage.economy.culture
  assert.match(preview(4446),/15s with one Nurse inside/)
})

test('locked plans show the current clock and missing public forecasts use usual conditions',()=>{
  const {w,s}=pantry()
  assert.equal(landingWeather({...w,climateStart:undefined},'creek',50),undefined)
  assert.equal(landingWeather({...w,time:3800},'creek',50),undefined)
  assert.equal(landingWeather(w,'house',35),undefined)
  const rain=landingWeather({...w,time:6540},'creek',50)
  assert.equal(rain.event,'rain')
  assert.equal(firstCrop(s,'creek','wet',rain).change,undefined)
  const hidden=expeditionHTML(w,'creek','',null,false,{network:false})
  assert.match(hidden,/In usual conditions, expect one Nurse/)
  assert.doesNotMatch(hidden,/Drought ends/)
  s.sugar=2
  const locked=expeditionHTML(w,'creek','')
  assert.match(locked,/Plan a cutting/)
  assert.match(locked,/At present, expect one Nurse/)
  assert.match(locked,/Drought starts in about 45s. The chamber turns dry. Check again before takeoff/)
  assert.doesNotMatch(locked,/Leaving now/)
  w.time=4600
  assert.match(expeditionHTML(w,'creek',''),/At present, expect two Nurses for growth in a dry chamber/)
})
