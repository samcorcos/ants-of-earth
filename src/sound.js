// Original Web Audio synthesis. Audio timing and noise stay independent of the simulation.
let ctx, master, air, soil, noise, depth
let muted = false, underground = false
const last = new Map()

function fade(param, value, seconds) {
  param.setTargetAtTime(value, ctx.currentTime, seconds)
}

function ambience(frequency, rate) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  source.playbackRate.value = rate
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = 0.7
  const level = ctx.createGain()
  level.gain.value = 0
  source.connect(filter).connect(level).connect(master)
  source.start()
  return level.gain
}

function scene() {
  fade(depth.gain, underground ? 0 : 0.028, 0.3)
  fade(air, underground ? 0.003 : 0.061, 0.3)
  fade(soil, underground ? 0.19 : 0.08, 0.3)
}

function init() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  ctx = new Audio()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.45
  master.connect(ctx.destination)

  noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  air = ambience(1450, 1)
  soil = ambience(125, 0.81)
  // Slow, overlapping gusts through grass.
  const sway = ctx.createOscillator()
  depth = ctx.createGain()
  sway.frequency.value = 0.11
  depth.gain.value = 0
  sway.connect(depth).connect(air)
  sway.start()
  scene()
}

function note(from, to, length, volume, delay = 0, grit = false) {
  const start = ctx.currentTime + delay
  const source = grit ? ctx.createBufferSource() : ctx.createOscillator()
  const gain = ctx.createGain()
  if (grit) {
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + length)
    source.connect(filter).connect(gain)
  } else {
    source.frequency.setValueAtTime(from, start)
    source.frequency.exponentialRampToValueAtTime(to, start + length)
    source.connect(gain)
  }
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  gain.connect(master)
  source.start(start)
  source.stop(start + length)
}

const cues = {
  click() { note(1180, 680, 0.05, 0.07) },
  order() { note(415, 575, 0.09, 0.09) },
  pickup() { note(610, 925, 0.17, 0.1) },
  delivery() {
    note(440, 440, 0.27, 0.11)
    note(660, 660, 0.33, 0.095, 0.09)
  },
  birth() {
    [440, 554, 660, 880].forEach((hz, i) => note(hz, hz, 0.65, 0.12, i * 0.14))
  },
  alarm() {
    note(390, 173, 0.28, 0.17)
    note(390, 173, 0.28, 0.15, 0.18)
  },
  dig() {
    note(1250, 220, 0.16, 0.42, 0, true)
    note(830, 180, 0.13, 0.31, 0.07, true)
  },
}

export function sound(event) {
  if (event === 'mute' || event === 'unmute') {
    muted = event === 'mute'
    if (ctx) fade(master.gain, muted ? 0 : 0.45, 0.015)
  }
  if (event === 'unlock' || event === 'unmute') {
    if (!ctx && !muted) init()
    if (ctx?.state === 'suspended' && !muted) ctx.resume().catch(() => {})
    return
  }
  if (event === 'nest' || event === 'surface') {
    underground = event === 'nest'
    if (ctx) scene()
    return
  }
  if (!ctx || muted || !Object.hasOwn(cues, event)) return
  // A burst of simultaneous arrivals should sound like one delivery.
  const gap = event === 'alarm' || event === 'birth' ? 1.2 : 0.095
  if (ctx.currentTime - (last.get(event) ?? -Infinity) < gap) return
  last.set(event, ctx.currentTime)
  cues[event]()
}
