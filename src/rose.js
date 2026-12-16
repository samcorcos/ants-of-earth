import {cacheCount,cacheSeen} from './cache-news.js'
// A tiny population model in accelerated game seconds. Aphids produce the
// droplets. Predators eat aphids. Discovery responds to colony size, a proxy
// for the cues an aphid aggregation leaves on a plant.
import {holdPair,repelPair} from './wood-path.js'
import {dist} from './terrain.js'
import {stepWeb,guardPost,avoidsSilk} from './webs.js'
import {traceSugar} from './rose-trace.js'
import {crowdedDew,dewNews} from './recruit.js'
const capacity=6
export function roseCommunity(e){
  return e.rose??={aphids:4,growth:0,cues:0,lost:0,repelled:0,visits:0,rest:0}
}

// One active rival occupies one defender. A passing carrier or retreat
// cannot tend aphids for either side. Only workers on the stem can report
// the balance, and only if the competing workers are in sight.
export function stemDefense(ants,stem){
  let defenders=0,rivals=0,visible=0,witness
  for(const a of ants){
    if(a.inside||a.load||a.task==='flee'||dist(a,stem)>=90)continue
    if(a.rival){
      rivals++
      if(a.visible)visible++
    }else{
      defenders++
      witness??=a
    }
  }
  return {guards:Math.max(0,defenders-rivals),defenders,rivals,
    witness:visible&&visible===rivals?witness:undefined}
}

function contest(s,defense,report){
  const {witness,defenders,rivals,guards}=defense
  if(!witness)return
  const extra=rivals-defenders+1
  const text='Worker '+String(witness.number).padStart(2,'0')+' saw '+rivals+' Red at the rose · '+
    (guards?guards+' of '+defenders+' free to tend':'send '+extra+' more with empty jaws')
  if(!s.events?.some(e=>e.time>s.time-15&&e.text===text))report(s,text,guards?'info':'alarm')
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
    if(b.pair)return 'Two ladybirds'+eta+'. '+(b.keeper?'Stem keeper on watch':r.guards>=2?'Both sides guarded':r.guards+'/2 defenders. Stand on the marked leaf. Keep jaws empty until they turn.')
    state='Ladybird'+eta
  }else if(b)state='Ladybird retreating'
  else if(r.sticky>=24)return 'Sticky stem · collect now or face two ladybirds.'
  return state+' · '+r.aphids+' aphids · '+r.lost+' eaten'
}

function garden(s,e,ants,delivered,t,{staff,report,phase,replenish,warn,achieve}){
  const stem=s.foods[3], fruit=s.foods[0]
  // Generic fruit falls can reuse a depleted sugar patch after 30 minutes.
  // A rose stem remains an aphid site, never a 20-load peach.
  if(stem.max!==6)Object.assign(stem,{amount:2,max:6})
  staff(s,ants,stem,'Protecting aphids')
  const r=roseCommunity(e)
  const defense=stemDefense(s.ants,stem)
  r.guards=defense.guards
  e.guarded=r.guards>0
  if(r.aphids)contest(s,defense,report)
  roseStep(s,t,stem,report)
  e.phase=phase(s,t)
  if(t===0){
    replenish(fruit,7)
    replenish(stem,Math.min(2,r.aphids))
    e.harvest=0
  }
  // Aphids feed on plant sap, with or without ants. Unattended dew
  // dries quickly here. A guard keeps more aphids alive and the ants
  // can gather a larger store. These collection rates are game rules.
  r.fresh=Math.min(stem.amount,r.fresh||0)
  if(!e.guarded&&r.aphids&&t<105&&!stem.amount){
    r.exposed=(r.exposed||0)+r.aphids
    if(r.exposed>=180){
      stem.amount=1
      r.exposed=0
    }
  }else r.exposed=0
  if(e.guarded&&r.aphids&&t<105){
    const adapted=!['seed','fungus'].includes(s.lineage?.species)
    if((e.dues+=r.aphids)>=(adapted?60:120)){
      e.dues=0
      if(stem.amount<6){
        e.dew=true
        r.fresh++
        stem.amount++
      }
    }
  }
  r.lastDrops=stem.amount
  if(r.beetle&&!r.beetle.retreat&&!e.guarded)warn(s,stem)
  if(t===105){
    if(s.focus===fruit.id)s.focus=-1
    report(s,'Rain washed away the peach. Honeydew can last until bloom.','alarm')
  }
  if(t>=105){fruit.amount=0;warn(s,fruit)}
  e.harvest+=delivered.filter(id=>id===fruit.id).length
  if(r.banked)achieve(s,'Fresh honeydew reached the nest from a guarded rose')
  if(e.harvest>=4&&t<105) achieve(s,'Four fruit loads secured before the rain')
}

export default {
  id:'rose',habitat:'garden',second:garden,tend:tendRose,guardPost,
  applies:s=>s.habitat==='garden',
  afterSample(s,surface,notify){
    stepWeb(s)
    traceSugar(s,surface,notify)
  },
  pickup(s,a,f){
    // Take protected droplets first. Red can consume one too. A fresh
    // drop grown after this pickup can never qualify this load.
    if(f.id===3&&s.ecology?.rose?.fresh){
      s.ecology.rose.fresh--
      if(!a.rival){
        a.roseDrop=true
        return 'fresh honeydew'
      }
    }
  },
  deposit(s,a){
    if(!a.roseDrop)return
    if(a.source===3&&s.ecology?.rose)s.ecology.rose.banked=true
    delete a.roseDrop
  },
  discard(s,a){
    if(a.roseDrop)delete a.roseDrop
  },
  foodPriority(s,f,routes,carriers,clue,a){
    if(avoidsSilk(s,a,f))return 'avoid'
    if(s.focus<0&&s.ecology?.rose?.thin&&f.id===3&&crowdedDew(s,f,clue)&&
      !routes.get(f.id)&&!(f.alarm>s.time))return 'focus'
  },
  order(s,id,report){
    if(id!=='thin')return false
    const r=roseCommunity(s.ecology)
    r.thin=!r.thin
    report(s,r.thin?dewNews(s,s.foods[3])||'Free haulers will collect at four drops unless focused elsewhere':'Honeydew left to ordinary demand')
    return true
  },
  orders(s,actions,t){
    const e=s.ecology,relay=s.satellite
    actions.push({id:'thin',label:e.rose?.thin?'Stop extra harvesting':'Collect at 4 drops'})
    const traced=s.ants.some(a=>a.rival&&a.visible&&a.task==='trace')
    return (traced?'Red is following sugar. An escort can deter scouts next trip. ':'')+
      roseStatus(e)+' · '+s.foods[3].amount+'/6 drops. '+
      (e.success?'':'Bank 4 peach loads before 105s ('+e.harvest+'/4) or deliver fresh honeydew from the guarded stem. '+
        (s.ants.some(a=>a.roseDrop&&a.load)?'Fresh drop on the way. ':
          relay?.source===3&&cacheCount(relay)&&!cacheSeen(s,relay)?'Check the relay for fresh drops. ':
          relay?.loads.some(d=>d.roseDrop)?'Fresh drop at relay. ':
          e.rose?.fresh?'Fresh drop ready. Look for a white ring. ':
          s.foods[3].amount===6?'Take one to make room for fresh dew. ':
          t>=105?'Wait for bloom. ':'Guard the stem until a drop gains a ring. '))+
      (e.rose?.thin?dewNews(s,s.foods[3])||(s.focus>=0?'Food focus overrides extra collecting.':'Free haulers collect at 4 drops.'):
        e.rose?.beetle?.pair?'An extra hand can save the aphids.':'A full stem attracts more ladybirds.')
  }
}
