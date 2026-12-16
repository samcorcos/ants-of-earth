import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,cost} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {kinWarning} from '../src/kin-flight.js'
import {kinHTML} from '../src/kin-trade.js'

test('an independent flight accounts for the notice period and travel, using only the public season',()=>{
  const w=campaign(createGame(42),'fungus'),a=site(w,'house'),n=site(w,'creek')
  const s=createGame(43)
  s.lineage=createLineage('fungus')
  s.lineage.economy.culture='wet'
  Object.assign(a,{owner:'kin',sim:s,intent:{to:'creek',at:4485}})
  Object.assign(w,{time:4440,climateStart:4500,showEverything:true})
  const check=pattern=>{
    const before=structuredClone(w)
    assert.match(kinWarning(w,n).detail,pattern)
    assert.match(kinHTML(w,site(w),a,()=>'',cost),pattern)
    assert.deepEqual(w,before)
  }
  // Drought starts 60s from now, after the 50s crossing alone but
  // before a 45s notice and crossing together.
  check(/Wet fungus · two Nurses to grow food in a dry chamber. Drought ends/)
  w.showEverything=false
  check(/Wet fungus · one Nurse to grow food in a wet chamber/)
  w.showEverything=true
  w.time=5500
  a.intent.at=5545
  check(/Wet fungus · one Nurse to grow food in a wet chamber/)
})
