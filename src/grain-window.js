// Simulated daily collection rhythm. A dry family keeps collecting farther
// into the morning heat but takes just as long to resume in the evening.
// Shift the existing curve, without changing pavement speed or the time
// for which a worker can glean grain in a full day.
import {heat} from './terrain.js'
import {biasOf} from './worker-traits.js'

const shift=bias=>Math.round(90*bias)
const offset=(s,a)=>shift(biasOf(s,a))
const closes=240+480*Math.asin(.4)/Math.PI
const opens=960-closes

export function grainReady(s,a,after=0){
  const delay=offset(s,a)
  return !delay&&!after?s.heat<.4:heat(s.time+after-delay)<.4
}

function nextChange(s,a,after){
  const t=((s.time+after-offset(s,a))%960+960)%960
  return t<closes?closes-t:t<opens?opens-t:960-t+closes
}

export function grainClock(s,a,after=0){
  const seconds=Math.ceil(nextChange(s,a,after))
  return grainReady(s,a,after)?'Gather seeds · '+seconds+'s left':'Gather seeds in '+seconds+'s'
}

export function grainTiming(bias){
  const n=shift(bias)
  if(!n)return 'Seed collection follows pavement heat'
  const shiftText=Math.abs(n)+'s '+(n>0?'after':'before')
  return 'Seed gathering stops '+shiftText+' heat begins and resumes '+shiftText+' cooling'
}

const residents=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
export function grainCrew(s){
  const workers=residents(s)
  return workers.filter(a=>grainReady(s,a)).length+'/'+workers.length+' can gather seeds now'
}

// In a 120s rescue there can be at most one change per worker. Count the
// next whole seconds during which a deposit can earn a seed, not trips.
export function grainOutlook(s){
  const crew=residents(s)
  if(!crew.length)return 'No workers'
  const times=crew.map(a=>{
    const first=Math.min(120,Math.floor(nextChange(s,a,0)))
    return grainReady(s,a)?first:120-first
  })
  const lo=Math.min(...times),hi=Math.max(...times)
  return (lo===hi?lo:lo+'–'+hi)+'s to gather per worker'
}

// Add the cause to the usual delivery notice. With coincident deliveries
// the old event format cannot identify which worker made which trip.
export function grainReceipt(s,a,count,damp){
  if(a.id!==s.player)return
  const event=s.events?.at(-1)
  if(event?.kind!=='delivery'||event.time!==s.time)return
  for(let i=s.events.length-2;i>=0&&s.events[i].time===s.time;i--)
    if(s.events[i].kind==='delivery')return
  const detail=count===2?'+2 seeds · spent 1 sugar':count?'+1 seed':
    damp?'No seed · wet patch':grainReady(s,a)?'Granary full':grainClock(s,a)
  event.text+=' · '+detail
  s.message=event.text
}
