// Play the opening using ordinary worker orders to earn a post-heat colony.
import { createGame, command, step } from './sim.js'
import { initHistory, recordHistory } from './history.js'

export function mature(seed=42) {
  const s = createGame(seed, 'oak')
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
    }
  }
  // Let the last laden workers get back underground before selecting founders.
  for (let tick = 0; tick < 20 * 30; tick++) {
    step(s, 1/30)
    recordHistory(s)
  }
  return { s, muted:true, scents:true }
}
