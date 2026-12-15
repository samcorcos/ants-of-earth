// Original Web Audio synthesis. Audio timing and noise stay independent of the simulation.
import {sceneMix} from './field-sound.js'
let surf,foam,waterPan,footPan,nextMix=0,nextStep=0,waterLevel=0,shore
let ctx, master, air, leaves, soil, noise, canopy, birds
let muted = false, underground = false, paused = false, unavailable = false
const last = new Map()
const audible = () => !muted && !paused && !document.hidden
const random = (lo, hi) => lo + Math.random() * (hi - lo)

function fade(param, value, seconds) {
  const now = ctx.currentTime
  const start = param.value
  param.cancelScheduledValues(now)
  param.setValueAtTime(start, now)
  if (seconds) param.linearRampToValueAtTime(value, now + seconds)
  else param.setValueAtTime(value, now)
}

// Interleaved bands of windy grass, higher rustling leaves, and muffled ground.
function ambience(frequency, rate, sway, depth, bus=master) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  source.playbackRate.value = rate
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = 0.7
  const gust = ctx.createOscillator()
  const pulse = ctx.createGain()
  const wind = ctx.createGain()
  gust.frequency.value = sway
  pulse.gain.value = depth
  gust.connect(pulse).connect(wind.gain)
  gust.start()
  const level = ctx.createGain()
  level.gain.value = 0
  source.connect(filter).connect(wind).connect(level).connect(bus)
  source.start()
  return level.gain
}

function scene() {
  fade(air, underground ? 0.003 : 0.042, 0.75)
  fade(leaves, underground ? 0 : 0.008, 0.55)
  fade(soil, underground ? 0.14 : 0.057, 0.8)
  fade(canopy.gain, underground ? 0 : 1, 0.3)
}

function init() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  ctx = new Audio()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  canopy = ctx.createGain()
  canopy.connect(master)
  noise = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  air = ambience(920, 1, 0.11, 0.44)
  leaves = ambience(3250, 0.93, 0.063, 0.71)
  soil = ambience(125, 0.81, 0.041, 0.19)
  if(ctx.createStereoPanner){
    waterPan=ctx.createStereoPanner()
    footPan=ctx.createStereoPanner()
    waterPan.connect(canopy)
    footPan.connect(canopy)
    surf=ambience(465,.73,.152,.45,waterPan)
    foam=ambience(2420,.85,.161,.53,waterPan)
  }
  scene()
  sync()
}

function note(from, to, length, volume, delay = 0, grit = false, output = master) {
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
  gain.gain.linearRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  gain.connect(output)
  source.start(start)
  source.stop(start + length)
}

// A little distant call in the oak. Don't let pausing queue up a chorus.
function scheduleBirds() {
  clearTimeout(birds)
  if (!audible() || underground) return
  birds = setTimeout(() => {
    if (!audible() || underground || ctx.state === 'closed') return
    if (ctx.state === 'running') {
      const f = random(1520, 2160)
      note(f, f*1.31, 0.18, 0.011, 0, false, canopy)
      note(f*1.42, f*1.06, 0.26, 0.008, 0.12, false, canopy)
      if (Math.random() > 0.5) note(f, f*1.32, 0.16, 0.006, 0.39, false, canopy)
    }
    scheduleBirds()
  }, random(13000, 36000))
}

function sync() {
  if (!ctx || ctx.state === 'closed') return
  fade(master.gain, audible() ? 0.42 : 0, muted || document.hidden ? 0 : 0.12)
  scheduleBirds()
}

function chime(frequencies, delay, length, level) {
  frequencies.forEach((hz, i) => {
    note(hz, hz, length, level, delay*i)
    note(hz*2, hz*2, length*0.56, level*0.12, delay*i)
  })
}

const cues = {
  click() { note(1180, 680, 0.05, 0.045) },
  order() { note(415, 554, 0.1, 0.063) },
  pickup() { chime([660, 880], 0.057, 0.14, 0.034) },
  delivery() { chime([440, 660], 0.092, 0.3, 0.046) },
  birth() { chime([440, 554, 660, 880], 0.14, 0.65, 0.12) },
  alarm() {
    note(390, 173, 0.28, 0.17)
    note(390, 173, 0.28, 0.15, 0.18)
  },
  dig() {
    note(1250, 220, 0.16, 0.42, 0, true)
    note(830, 180, 0.13, 0.31, 0.07, true)
  },
}

const gaps = {alarm: 1.2, birth: 1.2, pickup: 2, delivery: 2.5}

export function sound(event) {
  if (unavailable) return
  if (event === 'mute' || event === 'unmute') {
    muted = event === 'mute'
    sync()
  }
  if (event === 'pause' || event === 'resume') {
    paused = event === 'pause'
    sync()
  }
  if (event === 'unlock' || event === 'unmute' || event === 'resume') {
    if (muted || document.hidden) return
    try {
      if (!ctx && event !== 'resume') init()
      if (ctx?.state === 'suspended') ctx.resume().catch(() => {})
    } catch {
      // Some embedded browsers disallow even constructing a context.
      unavailable = true
      if (ctx) ctx.close().catch(() => {})
    }
    return
  }
  if (event === 'nest' || event === 'surface') {
    underground = event === 'nest'
    if (ctx) {
      scene()
      scheduleBirds()
    }
    return
  }
  if (!ctx || !audible() || ctx.state !== 'running' || !Object.hasOwn(cues, event)) return
  if (ctx.currentTime - (last.get(event) ?? -Infinity) < (gaps[event] ?? 0.095)) return
  last.set(event, ctx.currentTime)
  cues[event]()
}

globalThis.document?.addEventListener('visibilitychange', sync)


// Real-time sampling prevents eightfold playback from compressing a walk
// into a buzz. A silent clock never queues footsteps for when play resumes.
export function listen(s,ear,heading,active){
  if(!surf||unavailable||ctx.state!=='running')return
  const now=ctx.currentTime
  if(now<nextMix)return
  nextMix=now+.1
  const {water,step}=active&&audible()&&!underground?sceneMix(s,ear,heading):{}
  const level=water?.level||0
  if(Math.abs(level-waterLevel)>.001||shore!==water?.tide){
    fade(surf,level*(water?.tide ? .19 : .075),.16)
    fade(foam,level*(water?.tide ? .034 : .062),.16)
    waterLevel=level
    shore=water?.tide
  }
  if(water)fade(waterPan.pan,water.pan,.15)
  if(step&&now>=nextStep){
    nextStep=now+random(.54,.68)
    fade(footPan.pan,step.pan,.015)
    note(148,64,.29,.17*step.level,.018,false,footPan)
    note(410,155,.19,.36*step.level,.034,true,footPan)
    note(1010,490,.12,.11*step.level,.129,true,footPan)
  }
}
