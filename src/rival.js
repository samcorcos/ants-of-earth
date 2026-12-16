// Reports live on individual workers. A sister must reach the gate to share
// what she saw. No worker reads remote food amounts or a player's orders.
import {dist,route} from './terrain.js'
import {cacheSeen} from './cache-news.js'
import {helpResponder} from './staffing.js'
import {gateRadius} from './red-gate.js'
import {briefScout} from './exodus.js'
import {redReserveNote} from './red-reserve.js'

const home=(s,a)=>a.inside||dist(a,s.rival)<gateRadius
export function initRival(s){
  if(!s.rival.intel){
    const board={}
    // The starting pair knows two local patches. This also migrates old saves.
    // A replacement colony knows the two landmarks. Only an inspection
    // can reveal how much a previous colony left there.
    const opening=s.tick<=1&&s.groundAge===undefined
    for(const f of s.foods)if(f.known)board[f.id]={amount:opening?f.amount:1,at:s.time}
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

const loneTime=80

// A fresh encounter on a later visit can change the outcome of an
// approach. Never read a rival worker's job, species or intended target.
function heldAgain(s,a,f,post){
  if(!post||a.task!=='forage'||a.source!==f.id||a.raidMate!=null||a.load||
    f.kind!=='sugar'||!f.amount||dist(a,post)<110)return false
  const old=a.reports[f.id]
  // Encounters happen just after sightings. Require a lone sighting on
  // the exact defeat tick, then a fresh approach after the retreat cooled.
  if(!(old?.lone>s.time)||old.lone!==old.defeat+loneTime||old.guarded>s.time||
    !(old.at<old.avoid&&old.avoid<=s.time)||old.amount!==f.amount)return false
  // A fight already within reach, or backup visibly holding the patch,
  // changes the odds. Do not abandon a companion under attack.
  if(dist(post,s.rival)<180||s.ants.some(b=>b!==a&&!b.inside&&b.task!=='flee'&&
    (b.rival?dist(a,b)<235&&dist(b,post)<110:dist(a,b)<45)))return false
  // With nowhere else to find fruit, risk the crossing as usual.
  return Object.entries(a.reports).some(([id,r])=>+id!==f.id&&s.foods[id]?.kind==='sugar'&&
    r.amount>0&&s.time-r.at<120&&!(r.guarded>s.time||r.avoid>s.time))
}

function see(s,a,f,others,recheck){
  const old=a.reports[f.id]
  const update={...old,at:s.time,amount:f.amount}
  if(s.border?.food===f.id)update.foreign=!s.border.done&&s.border.marks>0
  if(recheck||others>1){
    update.guarded=s.time+100
    delete update.lone
    const report=s.redScout
    if(others>1&&a.visible&&report?.scout===a.id&&report.patch===f.id&&report.time>s.time-20)
      report.defended=true
  }else if(others===1&&!(a.task==='move'&&old?.guarded>s.time)){
    update.lone=s.time+loneTime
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

// A web or flood causes a brief detour. The carrier still has to reach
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

// A free scout can turn toward loose fruit in the same small clearing.
// A passing worker can still stumble across a cache during a fight.
// This choice only starts a walk. Actual pickup still needs an empty
// mouth and a physical load within reach on a later sample.
function inspectCache(s,a,surface,notify){
  if(a.task!=='scout'||!a.auto||a.load||a.emigrating||a.raidMate!=null||a.cooldown>s.time)return
  const r=s.satellite,d=dist(a,r.cache)
  if(d>=110||d<40||!r.loads.length||a.target&&dist(a.target,r.cache)<1)return
  // Anyone within 110 of the same point is within the scout's own
  // 235-unit view of workers. No report or knowledge of future shifts.
  if(s.ants.some(b=>!b.rival&&!b.inside&&dist(b,r.cache)<110&&b.task!=='flee'))return
  const path=route(s,a,r.cache)
  if(path.length!==1||dist(path[0],r.cache)>=1)return
  a.source=-1
  surface(s,a,r.cache,'scout','Checking a fruit cache',path)
  if(a.visible&&cacheSeen(s,r,a))notify?.(s,'Red turned toward the fruit cache','alarm')
}

export function rivalObserve(s,surface,notify){
  initRival(s)
  for(const a of s.ants){
    if(!a.rival||a.visiting)continue
    if(!a.reports) a.reports={}
    if(!a.inside){
      for(const f of s.foods){
        if(Math.abs(a.x-f.x)>=180||Math.abs(a.y-f.y)>=180||dist(a,f)>=180)continue
        let others=0,post
        for(const b of s.ants){
          if(b.rival||b.inside||b.task==='flee'||dist(b,f)>=175||dist(a,b)>=235)continue
          others++
          if(!b.load&&!b.moving&&dist(b,f)<80)post=b
        }
        const recheck=surface&&heldAgain(s,a,f,post)
        see(s,a,f,others,recheck)
        if(recheck){
          a.source=-1
          surface(s,a,s.rival,'move','Returning to report a defended fruit')
          if(a.visible&&f.seen)notify?.(s,'Red checked '+f.name+' '+(f.id+1)+' again and turned back empty. Hold it or move on.','alarm')
        }
      }
      if(s.satellite&&surface)inspectCache(s,a,surface,notify)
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

// The same visible scout can still see a backup worker at this patch.
// Never read her private race report, destination or future recruitment.
export function watchingScout(s,patch){
  const r=s.redScout
  return !!(r&&patch&&r.patch===patch.id&&s.time-r.time<20&&
    s.ants.some(a=>a.id===r.scout&&a.visible&&!a.inside&&dist(a,patch)<180))
}

export function rivalNote(s){
  const seen=s.redSight
  if(s.redScout&&s.time-s.redScout.time<20&&(!seen||seen.time<s.redScout.time-10)){
    if(s.redScout.defended)return 'Red saw backup at '+s.redScout.name+'. Watch nearby food for a detour.'
    const patch=s.foods[s.redScout.patch]
    const here=patch&&s.ants.find(a=>a.id===s.player&&!a.inside&&dist(a,patch)<175)
    const responder=here&&watchingScout(s,patch)&&helpResponder(s,here)
    const warning='Red spotted a lone sister at '+s.redScout.name+'. '
    if(!responder)return warning+'Watch for a pair on the return trip.'
    const name='Worker '+(responder.number??responder.id+1)
    if(responder.task==='assist'||responder.outbound?.job==='assist')
      return warning+name+' is answering a call. Watch for a pair if she arrives late.'
    if(responder.inside)return warning+name+' is underground. Watch for a pair or switch patches.'
    return warning+'Call help (C) to bring '+name+'. Watch for a pair if she arrives late.'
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
