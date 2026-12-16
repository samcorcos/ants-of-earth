import {reachedGate} from './lookout.js'
import { dist, exposed, point, route } from './terrain.js'

const sight = 380
const gap = 102

// Visibility is shared between sisters, but a shadow order needs personal sight.
// Only the last observed position is available, never the rival's route or goal.
function observed(s, a, id) {
  return s.ants.find(b => b.id === id && b.rival && b.visible &&
    !b.inside && dist(a, b) < sight)
}

function report(s, text) {
  s.message = text
  s.events.push({ time: s.time, text, kind: 'info' })
  if (s.events.length > 40) s.events.shift()
}

export function shadowTarget(s, a, rivalId) {
  const rival = observed(s, a, rivalId)
  if (a.inside || a.load || !rival) {
    report(s, a.inside ? 'Go outside to shadow a rival' :
      a.load ? 'Deliver your load before following a rival' : 'Move within sight of a rival')
    return
  }
  return rival
}

export function beginShadow(s, a, rival) {
  Object.assign(a, {
    task: 'shadow', shadowId: rival.id, reason: 'Shadowing a rival · keeping a safe distance',
    source: -1, auto: false, progress: 0, moving: false, path: [],
    target: point(rival), refresh: 0, sidestep: false, drive: null, wait: 0
  })
  report(s, 'Shadowing a rival · watch where she goes')
  return true
}

export function trackShadow(s, a, dt = 1 / 30) {
  const rival = observed(s, a, a.shadowId)
  if (!rival || a.auto) {
    const reason = a.auto ? 'Returning to colony duties' : reachedGate(s,a)
      ? 'Red entrance confirmed · nearby fights favor Red' : 'Lost sight · search nearby'
    Object.assign(a, { task: 'idle', shadowId: null, path: [], target: null, moving: false, reason })
    if (!a.auto) report(s, reason)
    return
  }

  // Replan from the current position, including any detour around a stone.
  // A short reaction delay lets quick rivals escape on hot, open ground.
  const lead = dist(a, rival)
  if (s.time >= a.refresh) {
    // If she doubles back, step out of her path. Infer heading from sightings.
    const dx = rival.x - a.target.x, dy = rival.y - a.target.y
    const length = Math.hypot(dx, dy)
    const x = a.x - rival.x, y = a.y - rival.y
    const lateral = length ? (y*dx - x*dy) / length : 0
    a.sidestep = lead < 170 && dx*x + dy*y > 0 && Math.abs(lateral) < gap
    a.target = point(rival)
    let waypoint = a.target
    if (a.sidestep) {
      const shift = ((lateral < 0 ? -gap : gap) - lateral) / length
      waypoint = { x: a.x - dy*shift, y: a.y + dx*shift }
    }
    a.path = route(s, a, waypoint)
    a.refresh = s.time + 0.2
  }
  const next = a.path[0]
  if (!next || (!a.sidestep && lead <= gap)) return
  const speed = 94 * (exposed(a.x, a.y) ? 1 - 0.65 * s.heat : 1)
  const d = dist(a, next)
  const stride = Math.min(speed * dt, d, a.sidestep ? d : lead - gap)
  if (d) {
    a.angle = Math.atan2(next.y - a.y, next.x - a.x)
    a.x += (next.x - a.x) * stride / d
    a.y += (next.y - a.y) * stride / d
    a.moving = stride > 0
    if (!a.crumbs.length || dist(a, a.crumbs.at(-1)) >= 24) {
      a.crumbs.push(point(a))
      if (a.crumbs.length > 120) a.crumbs.shift()
    }
  }
  if (stride === d) a.path.shift()
}
