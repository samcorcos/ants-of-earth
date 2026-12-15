// The opening has a fixed food budget. After that, fruit falls every two
// minutes. At two sugar per load, 20 loads cover 25 workers for one interval
// before travel, lost loads and excavation. Uncollected fruit stays put.
const firstFall = 1801
const interval = 120

function landmark(f) {
  if (f.x < 750) return 'the western stones'
  if (f.x < 1650) return f.y < 650 ? 'the north edge of the oak' :
    f.y > 1600 ? 'the south edge of the oak' : 'the oak'
  if (f.x > 2400) return 'the east side of the slab'
  return f.y < 750 ? 'the north end of the slab' :
    f.y > 1500 ? 'the south end of the slab' : 'the shaded crack'
}

export function windfall(s) {
  const second = Math.round(s.time)
  const index = (second - firstFall) / interval
  if (index < 0 || !Number.isInteger(index) || s.lastFall === second) return

  // Alternate sides, rotating through fall sites before reusing one.
  // Stable patch IDs let a saved game resume without changing map geometry.
  // An inbound carrier can still teach the old route on delivery.
  const empty = s.foods.filter(f => f.kind === 'sugar' && !f.amount &&
    !s.ants.some(a => a.source === f.id && (a.load || a.task === 'forage' || a.outbound?.job === 'forage')))
  const east = index % 2 === 1
  const local = empty.filter(f => (f.x > 1900) === east)
  const sites = local.length ? local : empty
  if (!sites.length) return
  sites.sort((a,b) => (a.fell || 0) - (b.fell || 0) || a.id - b.id)
  const f = sites[0]
  s.lastFall = second
  // A fallen fruit is a new source even if an older one landed here.
  Object.assign(f, { fell: s.time, amount: 20, max: 20, seen: false, known: false,
    taught: false, line: null, planned: null, fades: 0, alarm: 0, redAlarm: 0 })
  if (s.focus === f.id) s.focus = -1
  s.message = 'Fruit fell near ' + landmark(f) + ' · follow the sweet scent'
  s.events.push({ time: s.time, text: s.message, kind: 'info' })
  if (s.events.length > 40) s.events.shift()
}
