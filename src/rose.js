// A tiny population model in accelerated game seconds. Aphids produce the
// droplets. Predators eat aphids. Discovery responds to colony size, a proxy
// for the cues an aphid aggregation leaves on a plant.
const capacity=6
export function roseCommunity(e){
  return e.rose??={aphids:4,growth:0,cues:0,lost:0,repelled:0,visits:0,rest:0}
}
export function roseStep(s,t,stem,report){
  const e=s.ecology,r=roseCommunity(e)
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
    r.beetle={distance:185,eaten:0,feeding:0,retreat:false}
    r.visits++
    report(s,'A ladybird found the aphids · send a worker to the rose stem','alarm')
    return
  }
  const b=r.beetle
  if(!b.retreat&&e.guarded&&b.distance<70){
    b.retreat=true
    r.repelled++
    report(s,'The tender chased off a ladybird · '+r.aphids+' aphids safe')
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
  if(++b.feeding>=6){
    b.feeding=0
    r.aphids--
    r.lost++
    b.eaten++
    // Holes in the feeding colony also expose existing droplets to drying.
    stem.amount=Math.min(Math.max(0,stem.amount-1),r.aphids)
    if(!r.aphids||b.eaten===6){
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
  if(b)state=b.retreat?'Ladybird retreating':b.distance?'Ladybird approaching · '+Math.ceil(b.distance/13)+'s':'Ladybird feeding'
  return state+' · '+r.aphids+' aphids · '+r.lost+' eaten · '+r.repelled+' driven off'
}
