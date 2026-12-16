import {eggWindow} from './brood.js'
import {forecast,pantryTime} from './economy.js'
// A compact, serializable record of firsts. Never consume or alter simulation events.
const clock = t => [Math.floor(t / 60), Math.floor(t % 60)]
  .map(n => String(n).padStart(2, '0')).join(':')
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const workers = s => s.ants.reduce((n,a) => n + !a.rival, 0)
const hot = s => s.heat >= 0.4
const ready = (s,n) => n >= 8 && s.sugar >= 3
const challenge = 'Heat returns every 16 minutes. Once you have 8 workers, keep all eight and at least 3 sugar through any full hot spell. You can try again next time.'

function place(s,p) {
  const dx = p.x-s.home.x, dy = p.y-s.home.y
  if (Math.hypot(dx,dy)<125) return 'at the nest'
  const compass = ['east','southeast','south','southwest','west','northwest','north','northeast']
  return compass[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]+' of home'
}

function trip(s) {
  return {id:s.player, start:s.time, ...s.stats}
}

function sample(s) {
  const {time,heat,sugar,protein,stats:{delivered,lost}}=s
  return {time,heat,sugar,protein,delivered,lost,workers:workers(s)}
}

export function initHistory(s) {
  if (s.history) return
  const a = s.ants.find(a => a.id === s.player)
  s.history = {
    series:[sample(s)],firsts:{}, peak:workers(s), wasHot:hot(s), holding:false, won:false,
    away:a && !a.inside ? trip(s) : null, summary:''
  }
}

export function returnSummary(s) {
  return s.history?.summary || ''
}

export function recordHistory(s) {
  initHistory(s)
  const h = s.history
  let a,n=0
  for(const b of s.ants){
    if(!b.rival)n++
    if(!a&&b.id===s.player)a=b
  }
  h.series??=[sample(s)]
  if(s.tick%900===0&&s.time>h.series.at(-1).time){
    h.series.push(sample(s))
    if(h.series.length>120)h.series.shift()
  }
  h.peak = Math.max(n,h.peak)
  h.summary = ''
  if (a && !a.inside) {
    if (h.away?.id !== a.id) h.away = trip(s)
  } else {
    const t = h.away
    if (a && t?.id === a.id) {
      const {delivered,fed,lost} = s.stats
      h.summary = 'Away '+clock(s.time-t.start)+' · '+(delivered-t.delivered)+' delivered · '+
        (fed-t.fed)+' brood fed · '+(lost-t.lost)+' lost'
      h.lastTrip = h.summary
    }
    h.away = null
  }

  const m = h.firsts
  function remember(id,text) {
    if (!m[id]) m[id] = {time:s.time,text}
  }
  if (!m.find) {
    const patch = s.foods.find(f => f.seen && f.amount)
    if (patch) remember('find',patch.name+' discovered '+place(s,patch))
  }
  if (s.stats.delivered) remember('store','The first load reached the pantry')
  if (s.stats.fed) remember('feed','A larva took its last meal before pupation')
  if (s.rooms) remember('dig','Three new spaces beneath the oak')
  if (n>=2) remember('sister','Two workers shared the nest')
  if (!m.carry || !m.pair) {
    for (const b of s.ants) {
      if (b.rival || !b.load) continue
      const f = s.foods[b.source]
      if (!f) continue
      if (b.auto && !m.carry) remember('carry','An independent carrier collected '+f.name.toLowerCase()+' '+place(s,f))
      if (!m.pair && f.heavy && b.pairedAt!=null) remember('pair','Two workers lifted a beetle '+place(s,f))
      if (!m.soloLift && f.heavy && b.pairedAt==null && b.career?.frame?.size===1)
        remember('soloLift','Worker '+b.number+' lifted a beetle alone '+place(s,f))
    }
  }
  if (s.contact && !m.neighbor) {
    const rival = s.ants.find(b => b.rival && b.visible)
    remember('neighbor','First rival spotted'+(rival ? ' '+place(s,rival) : ''))
  }
  if (a?.task==='shadow' && !m.shadow) remember('shadow','Followed a rival '+place(s,a))
  if (s.rival.seen && !m.rival) remember('rival','Rival nest located '+place(s,s.rival))
  if (s.stats.lost) remember('loss','The colony lost its first worker')
  if (n>=8) remember('eight','The colony grew to eight workers')

  // Crossing both temperature thresholds prevents credit for partial cycles.
  const heating = hot(s)
  if (!h.wasHot && heating && !h.won) h.holding = ready(s,n)
  if (h.holding && !ready(s,n)) {
    remember('setback',n<8 ? 'The heat watch ended below eight workers' : 'The heat watch ended below three sugar')
    h.holding = false
  }
  h.wasHot = heating
  if (h.holding && !heating) {
    h.holding = false
    h.won = true
    remember('summer','Summer survivors! Eight workers and a pantry reserve through the heat.')
    return true
  }
  return false
}

export function lateObjective(s) {
  const h = s.history
  const n = workers(s)
  if (h?.won) {
    const remaining=pantryTime(s,n)
    if (remaining<90) {
      const tip=s.foods.some(f=>f.seen&&f.amount&&f.kind==='sugar')
        ? 'Focus a fruit trail with Send colony in Orders.' : 'Scout for a sweet scent.'
      return ['Rebuild the pantry',clock(remaining)+' of sugar left at this size. '+tip]
    }
    return ['Summer survivors!', 'The slab cooled with the nest supplied. How far can your trails reach?']
  }
  if (n < 2) return null
  if (h?.holding) return ['Hold through the heat','Keep 8 workers and 3 sugar. '+forecast(s,n)]
  if (n >= 8) {
    if (hot(s)) return ['Prepare for the next heat','Stock the pantry and find a backup fruit trail before the next hot spell.']
    return ['Summer challenge',challenge]
  }
  if (s.capacity < 8) {
    const room=eggWindow(s)
    if(room.full)return [room.working?'Making room':'Room for eight',room.tip]
  }
  if (n < 4 && !h?.firsts.pair && !h?.firsts.soloLift && s.foods.some(f => f.seen && f.heavy && f.amount))
    return ['Two sets of jaws','Try calling a helper at a beetle, or keep a carrier on fruit and seek smaller prey.']
  if (n < 4 && !s.contact)
    return ['Beyond the stones',s.habitat==='home'&&hot(s)?
      'Scout east through the shaded crack. Hot pavement slows you. Or hunt for protein near home.':
      'Leave the trail to your sisters. Scout east across the slab or search nearby for protein.']
  const title='Grow the colony · '+n+'/8'
  const fruit=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.amount)
  if(!fruit.length)return [title,'Scout for a sweet scent. Your workers need another supply of sugar.']
  if(pantryTime(s,n)<90)return [title,'Bring home fruit. The pantry holds less than 90 seconds of sugar at this size.']
  if(s.larvae&&!s.protein)return [title,'Find a savory scent. Your larvae need protein to become workers.']
  if(s.capacity<8){
    const room=eggWindow(s)
    if(room.working)return ['Making room','Digging opens three more places for workers and brood.']
    if(!room.caution)return [title,'Dig another chamber. The nest needs room for eight workers to face the heat.']
  }
  if(fruit.length===1)return [title,'Scout for a second fruit trail before your only known source runs out.']
  if(hot(s))return [title,'Look for a shaded fruit route. Hot pavement slows your carriers until the slab cools.']
  return [title,s.rooms?'Compare fruit trips in Orders. A short route can build a reserve before the next hot spell.':
    'Bring fruit home to build a reserve before the next hot spell.']
}

export function journalHTML(s) {
  const h = s.history
  if (!h) return ''
  const memories = Object.values(h.firsts).reverse()
  const title = h.won ? 'Summer survivors!' : h.holding ? 'Heat watch in progress' : 'Summer challenge'
  return '<h2>'+title+'</h2><p>'+(h.won ? 'The nest held through a full hot spell. Continue exploring the yard.' : challenge)+'</p>'+
    '<p><strong>'+escape(h.peak)+'</strong> workers at peak · <strong>'+escape(s.stats.delivered)+'</strong> loads stored · <strong>'+
    escape(s.stats.fed)+'</strong> larvae fed</p>'+
    (h.lastTrip ? '<p class="detail">Last trip · '+escape(h.lastTrip)+'</p>' : '')+
    (memories.length ? '<h2>Colony memories</h2>' : '')+
    memories.map(m => '<div class="list"><span>'+escape(m.text)+'</span><small>'+clock(m.time)+'</small></div>').join('')
}
