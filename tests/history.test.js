import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, command, step } from '../src/sim.js'
import { initHistory, recordHistory, journalHTML, lateObjective, returnSummary } from '../src/history.js'

test('return summary counts work while away and survives save in mid-trip', () => {
  let s = createGame()
  initHistory(s)
  assert.equal(lateObjective(s), null)
  s.stats.delivered = 4
  s.time = 71
  recordHistory(s)
  s = JSON.parse(JSON.stringify(s))
  initHistory(s)
  s.stats.fed = 2
  s.stats.lost = 1
  s.ants[0].inside = true
  recordHistory(s)
  assert.equal(returnSummary(s),'Away 01:11 · 4 delivered · 2 brood fed · 1 lost')
  recordHistory(s)
  assert.equal(returnSummary(s),'')
  assert.match(journalHTML(s),/Away 01:11/)
  s.ants[0].inside = false
  recordHistory(s)
  s.stats.delivered++
  s.ants[0].inside = true
  recordHistory(s)
  assert.match(returnSummary(s),/1 delivered · 0 brood fed · 0 lost/)
})

test('rival discoveries stay private and player memories are escaped, retained and dated', () => {
  const s = createGame()
  recordHistory(s)
  assert.doesNotMatch(journalHTML(s),/Peach|Rival nest|First rival|Two workers/)
  s.foods[0].name = '<img src=x>'
  s.foods[0].seen = true
  s.time = 61
  recordHistory(s)
  s.time++
  recordHistory(s)
  const html = journalHTML(s)
  assert.match(html,/&lt;img src=x&gt; discovered northeast of home/)
  assert.doesNotMatch(html,/<img/)
  assert.match(html,/01:01/)
  assert.equal(Object.keys(s.history.firsts).length,1)
})

test('no credit for partial cycles, hungry spells or missing workers', () => {
  const s = createGame()
  for (let i=0;i<7;i++) s.ants.push({...s.ants[0],id:s.next++})
  function update(heat) {
    s.heat = heat
    recordHistory(s)
    assert.equal(s.history.won,false)
  }
  update(.6) // A save initialized during the hot spell.
  update(.3)
  update(.4)
  assert.equal(s.history.holding,true)
  s.sugar = 2
  update(1)
  s.sugar = 4
  update(.3)
  update(.4)
  const eighth = s.ants.pop()
  update(.9)
  s.ants.push(eighth)
  update(.3)
})

test('a playable first season earns the heat challenge once with two chambers and a fruit reserve', () => {
  const s = createGame(42)
  initHistory(s)
  const plan = new Map([
    [0, {type:'move',x:1460,y:1060}], [6,{type:'food',id:0}],
    [26,{type:'move',x:740,y:920}], [37,{type:'food',id:1}],
    [68,{type:'dig'}], [120,{type:'auto'}], [296,{type:'dig'}], [350,{type:'auto'}]
  ])
  let wins = 0
  for(let t=0;t<1650;t++) {
    if(t===550||t===680){
      assert.ok(s.capacity>=8&&s.issued<8)
      const goal=lateObjective(s)[1]
      assert.ok(goal.length<=140)
      assert.doesNotMatch(goal,/expand|dig/i)
      if(t===550){
        assert.ok(s.heat>=.4)
        assert.match(goal,/second fruit trail/)
        assert.doesNotMatch(goal,/before the next hot spell/)
      }else{
        assert.ok(s.heat<.4)
        assert.match(goal,/Compare fruit trips in Orders/)
      }
    }
    if(plan.has(t)) command(s,plan.get(t))
    if([1080,1170,1260].includes(t)) {
      const fruit=s.foods.filter(f=>f.seen && f.kind==='sugar' && f.amount>0)
        .sort((a,b)=>b.amount-a.amount)[0]
      if(fruit) command(s,{type:'assign',id:fruit.id})
    }
    for(let i=0;i<30;i++) {
      step(s,1/30)
      if(recordHistory(s)) wins++
    }
  }
  assert.equal(wins,1)
  assert.equal(s.rooms,2)
  // The larger reserve covers this run. Also check the warning if
  // supplies subsequently fall, without erasing the earned achievement.
  assert.ok(s.sugar*75-s.energy >= 90*s.ants.filter(a=>!a.rival).length)
  assert.equal(lateObjective(s)[0],'Summer survivors!')
  const short={...s,sugar:1}
  assert.equal(lateObjective(short)[0],'Rebuild the pantry')
  assert.match(journalHTML(short),/Summer survivors/)
  assert.match(journalHTML(s),/Summer survivors/)
})

test('colony memories match worker records and survive a reload', () => {
  let s=createGame()
  initHistory(s)
  command(s,{type:'auto'})
  for(let i=0;i<30*550;i++){
    step(s)
    recordHistory(s)
    if(i===7200)s=JSON.parse(JSON.stringify(s))
  }
  const workers=s.ants.filter(a=>!a.rival)
  assert.ok(workers.length>1)
  assert.equal(s.stats.lost,0)
  for(const field of ['delivered','fed']){
    assert.equal(workers.reduce((n,a)=>n+a.career[field],0),s.stats[field])
    assert.ok(s.stats[field]>0)
  }
  assert.equal(s.history.series.length,19)
  assert.equal(s.history.series[0].workers,1)
  assert.ok(s.history.series.at(-1).workers>1)
  assert.ok(s.history.series.at(-1).heat>.4)
})

test('the next shortfall takes priority after the heat challenge',()=>{
  const s=createGame()
  initHistory(s)
  s.history.won=true
  s.sugar=1
  assert.match(lateObjective(s)[1],/01:15.*Scout/)
  s.foods[0].seen=true
  assert.match(lateObjective(s)[1],/Focus a fruit trail/)
  s.sugar=2
  assert.match(lateObjective(s)[0],/Summer survivors/)
  assert.equal(s.history.won,true)
})
