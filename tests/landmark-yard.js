import {writeFileSync} from 'node:fs'
import {campaign,advance,workers} from '../src/campaign.js'
import {replayList} from '../src/tracememory.js'
import {departure} from '../src/frontier-flight.js'
import {unlocks} from '../src/unlocks.js'
import {placeStart} from '../src/place.js'
// Play the opening using ordinary worker orders to earn a post-heat colony.
import { createGame, command, step } from '../src/sim.js'
import { initHistory, recordHistory } from '../src/history.js'

function play({seed,mode}) {
  const s = createGame(seed, mode), w=campaign(s,'trail')
  initHistory(s)
  const orders = new Map([
    [0, {type:'move', x:1460, y:1060}], [8, {type:'food', id:0}],
    [30, {type:'move', x:740, y:920}], [45, {type:'food', id:1}],
    [75, {type:'dig'}], [125, {type:'auto'}],
    [300, {type:'dig'}], [360, {type:'auto'}],
  ])
  let scout
  for (let second = 0; second < 1800 && !s.over && !s.history.won; second++) {
    if (orders.has(second)) command(s, orders.get(second))
    if (second === 540) {
      scout = s.ants.find(a => !a.rival && a.id !== s.player).id
      command(s, {type:'role', id:scout, role:'scout'})
    }
    if (second === 940) command(s, {type:'role', id:scout, role:'general'})
    if (second >= 960 && second % 30 === 0) {
      if (s.sugar >= 45 && s.focus !== -1) command(s, {type:'assign', id:-1})
      if (s.sugar < 45 && s.focus === -1) {
        const fruit = s.foods.filter(f => f.seen && f.kind === 'sugar' && f.amount)
          .sort((a,b) => b.amount - a.amount)[0]
        if (fruit) command(s, {type:'assign', id:fruit.id})
      }
    }
    for (let i = 0; i < 30; i++) {
      step(s, 1/30)
      recordHistory(s)
      advance(w,1/30)
      if(unlocks(s,w).frontier)break
    }
  }
  console.log('yard',JSON.stringify({seed,mode,over:s.over,winner:s.history.won,issued:s.issued,time:s.time,workers:workers(s),sugar:s.sugar,first:s.history.firsts.store,unlocked:unlocks(s,w).frontier,sites:w.nodes.filter(n=>n.sim).map(n=>n.id),role:departure(w)}))
  const trips=replayList(w.nodes[0])
  if(!s.history.won||!unlocks(s,w).frontier||!trips.some(r=>r.worker===1&&r.name==="Peach"))throw new Error("An earned public flight and a first trail are required")
  console.log('Private replays',trips.length)
  writeFileSync(process.argv[2],JSON.stringify({s,realm:{...w,nodes:w.nodes.map(n=>n.id==='home'?{...n,sim:undefined}:n)},muted:true}))
}
if(!process.argv[2])throw new Error('Pass an output path for the solo save')
play(placeStart('bend'))
