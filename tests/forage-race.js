// node tests/policies.js --standing --race
// Challenge the repeated harvest in a campaign with hungry brood, before
// six workers are available. All choices see the same first 180 seconds.
import assert from 'node:assert/strict'
import {start,play} from './border-run.js'
import {blocked,launch,site,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {ordersHTML} from '../src/orders.js'

function opening(seed,controller){
  const w=start(seed),s=site(w).sim,decide=controller(s,'auto')
  for(let t=0;t<180;t++){
    decide(t)
    play(w,1)
  }
  assert.equal(workers(s),2)
  assert.ok(s.larvae>0)
  return w
}

function branch(w,policy,controller,nearest){
  const s=site(w).sim,house=site(w,'house'),decide=controller(s,'auto')
  const result={seed:s.seed,policy,rushes:0}
  for(let t=180;t<1650&&!s.over;t++){
    decide(t)
    if(policy!=='auto'&&s.focus<0&&(policy!=='once'||!result.rushes)){
      const f=nearest(s)
      if(f){
        command(s,{type:'assign',id:f.id})
        assert.equal(s.focus,f.id)
        result.rushes++
      }
    }
    if(policy==='one meal'&&t===180){
      const clue=ordersHTML(s,(_,label)=>label,undefined,w)
      assert.equal(s.larvae,1)
      assert.equal(s.protein,0)
      assert.match(clue,/A larva needs protein.*Send me at Moth #2\b/)
      command(s,{type:'food',id:1})
      const a=s.ants.find(a=>a.id===s.player)
      assert.equal(a.source,1)
      assert.equal(a.auto,false)
    }
    if(workers(s)>=6)result.six??=t
    if(!result.launch&&!blocked(w,house)){
      result.ready??=t
      // Compare checking the Atlas with the ten-second chamber checks
      // against an immediate response to the first opportunity.
      if(policy==='instant'||t%10===0){
        assert.match(launch(w,house.id,0),/Queen in flight/)
        result.launch=t
      }
    }
    const red=w.trips.find(x=>x.kind==='red'&&x.to===house.id)
    if(red)result.redETA??=Math.round(red.start+red.duration)
    play(w,1)
    if(house.owner!=='wild'&&!result.first){
      result.first=house.owner
      result.arrival=Math.round(house.born??w.log.find(e=>e.text.startsWith('Red settled Pantry Lane'))?.time)
    }
  }
  return {...result,meal:Math.round(s.history.firsts.feed?.time),adults:workers(s),
    sugar:s.sugar,heat:s.history.won,owner:house.owner}
}

export function forageRace(controller,nearest){
  for(const seed of [42,12,1234]){
    const w=opening(seed,controller)
    if(process.argv.includes('--fixture')){
      const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
      process.stdout.write(JSON.stringify({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}))
      return
    }
    const policies=['auto','once','renew']
    if(seed===42)policies.push('one meal')
    if(seed===12)policies.push('instant')
    const outcomes=policies.map(p=>branch(structuredClone(w),p,controller,nearest))
    console.table(outcomes)
    if(process.argv.includes('--details'))console.log(JSON.stringify(outcomes))
  }
}
