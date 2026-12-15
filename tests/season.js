// node tests/season.js [seed ...]
// Repeat the summer challenge using only public simulation commands. The
// controller reads the colony, visible stores and previously discovered fruit.
import { createGame, step, command } from '../src/sim.js'
import { initHistory, recordHistory } from '../src/history.js'
import { dist } from '../src/terrain.js'

const clock = t => t == null ? '—' :
  [Math.floor(t / 60),Math.floor(t % 60)].map(x=>String(x).padStart(2,'0')).join(':')

const opening = new Map([
  [0,{type:'move',x:1460,y:1060}], // Follow the sweet scent on the east side.
  [8,{type:'food',id:0}],
  [30,{type:'move',x:740,y:920}], // Cross the stones toward the moth.
  [45,{type:'food',id:1}],
  [75,{type:'dig'}],
  [125,{type:'auto'}],
  [300,{type:'dig'}],
  [360,{type:'auto'}]
])

function run(seed,policy) {
  const s = createGame(seed)
  initHistory(s)
  let scoutId,knownAt16,low, firstEmpty, startWatch, lastWatch, minReserve, commands=0
  const order = action => { command(s,action);commands++ }
  function play(second) {
    if(opening.has(second)) order(opening.get(second))
    if(policy === 'scout') {
      if(second===540){
        scoutId=s.ants.find(a=>!a.rival&&a.id!==s.player)?.id
        if(scoutId!=null) order({type:'role',role:'scout',id:scoutId})
      }
      if(second===940&&scoutId!=null)order({type:'role',role:'general',id:scoutId})
    }
    if(policy === 'expand') {
      if(second===570||second===880) order({type:'dig'})
      if(second===630||second===940) order({type:'auto'})
    }
    if(second===960)knownAt16=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount).length
    if(policy === 'balance' || second<960 || second%30) return
    // Revisit every 30 seconds. Focus for a limited stockpile or concentrate
    // on one big haul, then return workers to their usual duties.
    const stockpile=policy==='hoard'||policy==='scout'
    const threshold=stockpile?45:17
    if(s.sugar>=threshold) {
      if(s.focus!==-1) order({type:'assign',id:-1})
      return
    }
    if(s.focus!==-1 || (s.sugar>10 && !stockpile))return
    const fruit=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount)
    const cost=f=>stockpile?-f.amount:
      dist(f,s.home)/100-Math.min(12,f.amount)+(f.alarm>s.time?20:0)
    fruit.sort((a,b)=>cost(a)-cost(b))
    if(fruit.length)order({type:'assign',id:fruit[0].id})
  }
  for(let t=0;t<30*1800&&!s.over;t++) {
    if(!(t%30)) play(t/30)
    step(s,1/30)
    const wasHot=s.history.wasHot
    recordHistory(s)
    if(!s.sugar) firstEmpty??=s.time
    if(!wasHot&&s.history.wasHot) {
      startWatch=s.time
      minReserve=s.sugar
      low=null
    }
    if(s.history.wasHot) {
      minReserve=Math.min(minReserve,s.sugar)
      if(s.sugar<3)low??=s.time
    }
    if(wasHot&&!s.history.wasHot) lastWatch=s.time
  }
  const m=s.history.firsts
  return {seed,policy,commands,rooms:s.rooms,knownAt16,eight:clock(m.eight?.time),
    hot:clock(startWatch),cool:clock(lastWatch),minReserve,below3:clock(low),
    won:clock(m.summer?.time),firstEmpty:clock(firstEmpty),firstLoss:clock(m.loss?.time),
    loss:s.stats.lost,workers:s.ants.filter(a=>!a.rival).length,sugar:s.sugar}
}

const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[42,73,1234]
console.table(seeds.flatMap(seed=>['balance','reserve','hoard','scout','expand'].map(policy=>run(seed,policy))))
