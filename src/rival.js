// Reports live on individual workers. A sister must reach the gate to share
// what she saw. No worker reads remote food amounts or a player's orders.
import {dist} from './terrain.js'
import {briefScout} from './exodus.js'
import {redReserveNote} from './red-reserve.js'

const home=(s,a)=>a.inside||dist(a,s.rival)<80
export function initRival(s){
  if(!s.rival.intel){
    const board={}
    // The starting pair knows two local patches. This also migrates old saves.
    for(const f of s.foods)if(f.known)board[f.id]={amount:s.tick<=1?f.amount:1,at:s.time}
    s.rival.intel={board,pairs:0}
  }
  return s.rival.intel
}

function exchange(s,a){
  const board=initRival(s).board
  if(!home(s,a))return
  briefScout(s,a)
  for(const id in a.reports){
    const update=a.reports[id],prior=board[id]
    if(!prior){board[id]=update;continue}
    if(prior===update)continue
    // Preserve warnings even when another scout reports a fresh count.
    const merged={...(prior.at<=update.at?update:prior)}
    for(const key of ['guarded','lone','avoid','defeat']){
      const latest=Math.max(prior[key]??-1,update[key]??-1)
      if(latest>=0)merged[key]=latest
    }
    board[id]=merged
  }
  // Entries are replaced, never mutated. A copy gives each departing worker
  // the information available at departure, including after a JSON reload.
  a.reports={...board}
}

function see(s,a,f,others){
  const old=a.reports[f.id]
  const update={...old,at:s.time,amount:f.amount}
  if(s.border?.food===f.id)update.foreign=!s.border.done&&s.border.marks>0
  if(others>1){
    update.guarded=s.time+100
    delete update.lone
    const report=s.redScout
    if(a.visible&&report?.scout===a.id&&report.patch===f.id&&report.time>s.time-20)
      report.defended=true
  }else if(others===1){
    update.lone=s.time+80
    // Teach the same observable rule to both sides. A player can only
    // identify the patch if a sister can see both it and the Red worker.
    if(a.visible&&f.seen&&!f.heavy&&f.amount>=2&&a.task!=='flee'&&
      (!s.redScout||s.time-s.redScout.time>=10)){
      s.redScout={time:s.time,name:f.name,patch:f.id,scout:a.id}
    }
  }
  a.reports[f.id]=update
}

export function rivalRepelled(s,a){
  const f=s.foods[a.source]
  if(!f||!(a.load||a.task==='forage'||a.task==='waiting'))return
  a.reports??={}
  const old=a.reports[f.id]
  if(!old)return
  // A single defeat against a lone worker can prompt a paired return.
  // Two quick defeats or a guarded pickup favor a different route instead.
  a.reports[f.id]={...old,defeat:s.time,
    avoid:s.time+(old.defeat>s.time-180||old.guarded>s.time?120:35)}
}

// A snag is a route hazard, not a fight. The carrier still has to reach
// the gate to stop new trips. Keep the last count and its original age.
export function rivalSnagged(s,a){
  const old=a.reports?.[a.source]
  if(!a.rival||a.visiting||!old)return
  a.reports[a.source]={...old,avoid:Math.max(old.avoid??0,s.time+35)}
}

function witness(s,a){
  if(!a.visible||a.visiting)return
  const pair=a.raidMate!=null&&a.task==='forage'&&s.ants.some(b=>b.id===a.raidMate&&
    b.rival&&b.visible&&b.raidMate===a.id&&b.task==='forage'&&dist(a,b)<125)
  const kind=pair?'pair':a.task==='flee'?'retreat':null
  if(!kind)return
  const old=s.redSight
  if(old?.kind===kind&&old.time>s.time-10)return
  s.redSight={kind,time:s.time,x:a.x,y:a.y}
  if(pair&&!s.sawRedPair){
    s.sawRedPair=true
    s.message=rivalNote(s)
    s.events.push({text:s.message,kind:'alarm',time:s.time})
    if(s.events.length>40)s.events.shift()
  }
}

export function rivalObserve(s){
  initRival(s)
  for(const a of s.ants){
    if(!a.rival||a.visiting)continue
    if(!a.reports) a.reports={}
    if(!a.inside){
      for(const f of s.foods){
        if(Math.abs(a.x-f.x)>=180||Math.abs(a.y-f.y)>=180||dist(a,f)>=180)continue
        let others=0
        for(const b of s.ants){
          if(!b.rival&&!b.inside&&b.task!=='flee'&&dist(b,f)<175&&dist(a,b)<235)others++
        }
        see(s,a,f,others)
      }
      witness(s,a)
    }
    if(!a.inside&&home(s,a))exchange(s,a)
  }
}

export function rivalSense(s,a){
  initRival(s)
  a.reports??={}
  exchange(s,a)
  const clues=new Map()
  a.raidMate=null
  for(const id in a.reports){
    const r=a.reports[id]
    if(r.avoid>s.time)continue
    const guarded=r.guarded>s.time
    const contested=r.foreign&&s.time-r.at<120
    const race=!guarded&&(r.lone>s.time||contested)&&r.amount>=2&&s.rival.sugar>=3
    const revisit=!r.amount&&s.time-r.at>240&&s.time>1800
    if(!r.amount&&!revisit)continue
    const stale=s.time-r.at>120
    let score=stale?-3:0
    let why=stale?'Checking an old scent':'Following a returned scout'
    if(revisit){
      score=-14
      why='Rechecking a depleted patch'
    }else if(guarded){
      score=-12
      why='Risking a defended route'
    }else if(race){
      score=contested?18:6
      why=contested?'Challenging rival scent':'Racing a lone forager'
    }
    clues.set(Number(id),{amount:revisit?1:r.amount,score,why,race,guarded})
  }
  return clues
}

export function rivalPartner(s,a,f,clue){
  if(!clue?.race||f.heavy||!home(s,a))return
  const team=s.ants.filter(b=>b.rival&&!b.visiting)
  if(team.length<3||team.some(b=>b!==a&&b.source===f.id&&
    (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage')))return
  const b=team.find(v=>v!==a&&v.auto&&!v.load&&v.task==='idle'&&v.inside===a.inside&&home(s,v))
  if(!b)return
  exchange(s,b)
  a.raidMate=b.id
  b.raidMate=a.id
  initRival(s).pairs++
  return b
}

export function rivalNote(s){
  const seen=s.redSight
  if(s.redScout&&s.time-s.redScout.time<20&&(!seen||seen.time<s.redScout.time-10)){
    if(s.redScout.defended)return 'Red saw backup at '+s.redScout.name+'. Watch nearby food for a detour.'
    const patch=s.foods[s.redScout.patch]
    const here=patch&&s.ants.some(a=>a.id===s.player&&!a.inside&&dist(a,patch)<175)
    const watching=patch&&s.ants.some(a=>a.id===s.redScout.scout&&a.visible&&!a.inside&&dist(a,patch)<180)
    const team=s.ants.some(a=>!a.rival&&a.id!==s.player&&a.auto&&!a.load&&!['feed','dig','shaft'].includes(a.task))
    return 'Red spotted a lone sister at '+s.redScout.name+'. '+
      (team&&here&&watching?'Call help (C) before the scout leaves.':'Watch for a pair on the return trip.')
  }
  if(!seen||s.time-seen.time>45)return redReserveNote(s)
  return seen.kind==='pair'?'Red is racing in pairs. Escort a carrier or switch patches.':
    'Red retreated. A second loss can turn them away for two minutes.'
}

export function drawRivals(ctx,s,zoom){
  if(!s.redSight||s.redSight.kind!=='pair')return
  for(const a of s.ants){
    if(!a.rival||!a.visible||a.inside||a.task!=='forage'||!(a.raidMate>a.id))continue
    const b=s.ants.find(v=>v.id===a.raidMate)
    if(!b?.visible||b.raidMate!==a.id||b.inside||b.task!=='forage'||dist(a,b)>125)continue
    ctx.save()
    ctx.translate((a.x+b.x)/2,(a.y+b.y)/2+33+14/zoom)
    ctx.scale(1/zoom,1/zoom)
    ctx.fillStyle='#351c14ee'
    ctx.fillRect(-37,-10,74,20)
    ctx.fillStyle='#ffac8d'
    ctx.textAlign='center'
    ctx.font='bold 12px sans-serif'
    ctx.fillText('Red pair',0,4)
    ctx.restore()
  }
}

// Leave one body length between partners at departure. Both still reach
// the patch under their own power and stay close enough to offer support.
export function rivalPace(s,a){
  if(a.emigrating)return .49
  if(a.task!=='forage'||a.raidMate==null||a.raidMate>=a.id)return 1
  const leader=s.ants.find(b=>b.id===a.raidMate)
  return leader?.raidMate===a.id&&leader.task==='forage'&&dist(a,leader)<41 ? .45 : 1
}
