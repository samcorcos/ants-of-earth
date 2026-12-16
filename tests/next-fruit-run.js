// One ordinary click, no further orders. Preserve three opportunities
// around the first replacement fruit in the same played world.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {command,createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {initHistory} from '../src/history.js'
import {tick,pack} from './relay-yard.js'

const s=createGame(42,'oak'),w=campaign(s),first=s.foods[0]
initHistory(s)
for(let i=0;i<30*350;i++){
  if(i===60)command(s,{type:'move',x:first.x,y:first.y,scentId:first.id,repeat:true})
  if([300,327,349].includes(i/30)){
    const team=s.ants.filter(a=>!a.rival)
    assert.equal(team.length,2)
    if(i===9000)assert.ok(team.every(a=>a.task==='scout'))
    else{
      const plum=s.foods[3]
      assert.ok(plum.seen&&plum.name==='Plum')
      if(i===9810){
        assert.ok(!plum.taught)
        assert.ok(team.some(a=>a.number===2&&a.load==='sugar'&&a.source===plum.id))
      }else assert.ok(plum.taught&&team.every(a=>a.task==='idle'))
    }
    writeFileSync(resolve(process.argv[2],i/30+'.json'),pack(w))
  }
  tick(w)
}
