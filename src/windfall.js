import {cacheCount} from './cache-news.js'
import {aphidHost,preyStep,settlePrey,surfaceAge} from './prey.js'
// The opening has a fixed food budget. After that, fruit falls every two
// minutes. At two sugar per load, 20 loads cover 25 workers for one interval
// before travel, lost loads and excavation. Uncollected fruit stays put.
const firstFall = 1801
const interval = 120
// An original source predates any fallen fruit, including a fall before settlement.
const oldest=(a,b)=>a.fell===b.fell?0:(a.fell??-Infinity)-(b.fell??-Infinity)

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
  const index = (surfaceAge(s,second) - firstFall) / interval
  if (index < 0 || !Number.isInteger(index) || s.lastFall === second) return

  // Alternate sides, rotating through fall sites before reusing one.
  // Stable patch IDs let a saved game resume without changing map geometry.
  // An inbound carrier can still teach the old route on delivery.
  // A covered jam dish still occupies its site.
  const empty = s.foods.filter(f => !(f.id===0&&s.ecology?.kitchen?.coveredJam) &&
    !f.perennial && f.name!=='Honeydew' && f.kind === 'sugar' && !f.amount &&
    !(s.satellite?.source===f.id&&cacheCount(s.satellite)) &&
    !s.ants.some(a => a.source === f.id && (a.load || a.task === 'forage' || a.outbound?.job === 'forage')))
  const east = index % 2 === 1
  const local = empty.filter(f => (f.x > 1900) === east)
  const sites = local.length ? local : empty
  if (!sites.length) return
  sites.sort((a,b) => oldest(a,b) || a.id - b.id)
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

// Decaying fruit attracts insects. Some become prey for both colonies.
// Restore a depleted prey site close to ripe fruit, never credit a pantry
// remotely. A scraped yard still gets occasional small wind-blown insects.
// This is a seasonal opportunity model, not a measured insect birth rate.
export function preyFall(s){
  const now=Math.round(s.time)
  preyStep(s,now)
  const age=surfaceAge(s,now)
  if(age<3600||age%600||s.lastPrey===now)return
  s.lastPrey=now
  const candidates=s.foods.filter(f=>f.kind==='protein'&&!f.hopper&&!f.heavy&&!f.amount&&
    !s.ants.some(a=>a.source===f.id&&(a.load||a.task==='forage'||a.outbound?.job==='forage')))
  if(!candidates.length)return
  const ripe=s.foods.filter(f=>f.kind==='sugar'&&(aphidHost(s,f)||f.amount>=4&&f.name!=='Honeydew'))
  const nearest=b=>Math.min(...ripe.map(p=>Math.hypot(b.x-p.x,b.y-p.y)))
  // Alternate sides to avoid permanently favoring one entrance.
  const east=age%1200===0
  const side=candidates.filter(p=>(p.x>=1900)===east)
  const f=(side.length?side:candidates).sort((a,b)=>nearest(a)-nearest(b)||oldest(a,b))[0]
  const count=settlePrey(s,f,ripe,now)
  Object.assign(f,{fell:s.time,amount:count,max:count,seen:false,known:false,taught:false,
    line:null,planned:null,fades:0,alarm:0,redAlarm:0})
  if(s.focus===f.id)s.focus=-1
  const cue=f.clutch?.rose?'Insects gathered by the aphids':count>1?'Insects gathered around ripe fruit':'An insect fell'
  s.message=cue+' near '+landmark(f)+' · scout for protein'
  s.events.push({time:s.time,text:s.message,kind:'info'})
  if(s.events.length>40)s.events.shift()
}

export default {
  id:'windfall',
  applies:s=>!s.climate?.closed,
  afterAging(s){
    windfall(s)
    preyFall(s)
  }
}
