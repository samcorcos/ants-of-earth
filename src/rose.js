// A tiny population model in accelerated game seconds. Aphids produce the
// droplets. Predators eat aphids. Discovery responds to colony size, a proxy
// for the cues an aphid aggregation leaves on a plant.
import {holdPair,repelPair} from './wood-path.js'
const capacity=6
export function roseCommunity(e){
  return e.rose??={aphids:4,growth:0,cues:0,lost:0,repelled:0,visits:0,rest:0}
}
// Count crowding only when honeydew stays on an already productive shoot.
// An actual pickup clears the cue. Orders and approaching carriers do not.
// Rain suspends the count, so a player can use it to empty a crowded stem.
function watchDew(s,r,stem,t,report){
  r.sticky??=0
  if(stem.amount<r.lastDrops||stem.amount<5||r.aphids<5)r.sticky=0
  else if(r.repelled&&t<105)r.sticky=Math.min(48,r.sticky+1)
  if(r.sticky>=24&&t<105&&!r.beetle&&!r.warned){
    r.warned=true
    report(s,'Sticky rose · collect honeydew to avoid a second ladybird')
  }
}

export function tendRose(s,a,dt){
  // Visit successive aphids in short bouts, without drifting beyond the
  // guard radius or taking over a worker recalled by a player.
  const f=s.foods[3],r=s.ecology.rose
  if(!r?.aphids||a.inside||a.load)return
  const time=s.time+a.id,phase=Math.floor(time/2.4)
  const angle=r.beetle&&!r.beetle.retreat?-.83:phase*2.4
  const dx=f.x+Math.cos(angle)*14-a.x,dy=f.y+Math.sin(angle)*14-a.y
  const d=Math.hypot(dx,dy)
  if(d>18+14||d<.1)return
  const turn=Math.atan2(dy,dx)-a.angle
  a.angle+=Math.max(-5*dt,Math.min(5*dt,Math.atan2(Math.sin(turn),Math.cos(turn))))
  if(Math.cos(turn)>.68){
    const fraction=Math.min(1,23*dt/d)
    a.x+=dx*fraction
    a.y+=dy*fraction
    a.moving=true
  }
}

export function roseStep(s,t,stem,report,e=s.ecology){
  const r=roseCommunity(e)
  watchDew(s,r,stem,t,report)
  if(t===0&&!r.aphids){
    r.aphids=1
    report(s,'A winged aphid settled on the empty rose')
  }
  if(t>=105){
    r.cues=Math.max(0,r.cues-5)
    if(r.beetle)delete r.beetle
    return
  }
  if(r.aphids<capacity&&r.aphids>0){
    r.growth+=e.guarded?2:1
    if(r.growth>=28){
      r.growth-=28
      r.aphids++
    }
  }
  if(!r.beetle){
    if(r.rest>e.age)return
    r.cues+=r.aphids
    if(r.cues<210)return
    r.cues=0
    const pair=r.sticky>=48
    r.beetle={distance:185,eaten:0,feeding:0,retreat:false,pair}
    r.sticky=0
    r.warned=false
    r.visits++
    if(pair&&r.guards===1&&holdPair(s,stem)){
      r.beetle.keeper=true
      report(s,'Two ladybirds approaching · stem keeper on watch')
    }
    else if(pair)report(s,'Two ladybirds · stand another worker beside the rose','alarm')
    else report(s,'A ladybird found the aphids · send a worker to the rose stem','alarm')
    return
  }
  const b=r.beetle
  const solo=b.pair&&r.guards===1&&holdPair(s,stem)
  if(solo)b.keeper=true
  else if(b.keeper)delete b.keeper
  const enough=e.guarded&&(!b.pair||r.guards>=2||solo)
  if(!b.retreat&&enough&&b.distance<70){
    b.retreat=true
    r.repelled+=b.pair?2:1
    if(b.pair)repelPair(s,stem)
    report(s,(solo?'A stem keeper drove off the pair':b.pair?'Two workers drove off the pair':'The tender chased off a ladybird')+' · '+r.aphids+' aphids safe')
  }
  if(b.retreat){
    b.distance+=17
    if(b.distance>=205){
      delete r.beetle
      r.rest=e.age+35
    }
    return
  }
  b.distance=Math.max(0,b.distance-13)
  if(b.distance>0)return
  // One defender can occupy one hunter. A second hunter can still
  // feed until help arrives. Both exposed hunters eat faster together.
  b.feeding+=b.pair&&!e.guarded?2:1
  if(b.feeding>=6){
    b.feeding=0
    r.aphids--
    r.lost++
    b.eaten++
    // Holes in the feeding colony also expose existing droplets to drying.
    stem.amount=Math.min(Math.max(0,stem.amount-1),r.aphids)
    if(!r.aphids||b.eaten>=(b.pair&&e.guarded?3:6)){
      b.retreat=true
      report(s,r.aphids?'Ladybird leaving · '+r.aphids+' aphids survived':'The rose is bare until another aphid settles','alarm')
    }
  }
}
export function roseStatus(e){
  const r=e.rose
  if(!r)return 'Four aphids feed on the stem.'
  const b=r.beetle
  let state=!r.aphids?'Stem empty':e.guarded?'Tended':'Exposed'
  if(b&&!b.retreat){
    const eta=b.distance?' · '+Math.ceil(b.distance/13)+'s':' feeding'
    if(b.pair)return 'Two ladybirds'+eta+'. '+(b.keeper?'Stem keeper on watch':r.guards>=2?'Both sides guarded':r.guards+'/2 defenders. Stand on the marked leaf')
    state='Ladybird'+eta
  }else if(b)state='Ladybird retreating'
  else if(r.sticky>=24)return 'Sticky stem · collect now or face two ladybirds.'
  return state+' · '+r.aphids+' aphids · '+r.lost+' eaten'
}
