// Play the opening from a new Leafcutter queen. Give only general orders.
import assert from 'node:assert/strict'
import {campaign,advance,order} from '../src/campaign.js'
import {createGame,step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {fungalMeals,helping} from '../src/tips.js'
for(const seed of [42,17,73]){
  const s=createGame(seed)
  const w=campaign(s,'fungus')
  const economy=s.lineage.economy
  command(s,{type:'auto'})
  let blocked=0,temporary=0,firstCrop,firstFlight
  for(let t=0;t<1400&&!s.over;t++){
    const crew=s.ants.filter(a=>!a.rival)
    if(t%20===0&&s.sugar>3&&crew.length>=2&&!s.buildTo)order(w,'plan','home')
    for(let k=0;k<30;k++){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    if(s.larvae&&!fungalMeals(s))blocked++
    if(s.ants.some(helping))temporary++
    if(economy.harvest)firstCrop??=t+1
    if(w.unlocked)firstFlight??=t+1
  }
  console.log({seed,firstFlight,firstCrop,temporary,blocked,fed:s.stats.fed,crops:economy.harvest,workers:s.ants.filter(a=>!a.rival).length})
  assert.ok(!s.over&&temporary&&economy.harvest&&s.stats.fed>4)
}
