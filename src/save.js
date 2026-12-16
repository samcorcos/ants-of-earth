import {validGround} from './ground-state.js'
import {links} from './supply.js'
import {initHistory} from './history.js'
import {chamberTicks} from './founding.js'

// Keep storage keys stable. Schema versions belong to the contents, including
// archive continuations. Loading migrates parsed copies, never the raw original.
export const activeKey='ants-of-earth.1'
export const archiveKey='ants-of-earth.archive.1'
export const backupKey='ants-of-earth.backup'
export const version=12

// Index 0 upgrades v1 to v2. Append one step for each new version.
const migrations=[
  d=>{
    // Old campaigns may have a milestone record but no chart yet. Rebuild
    // the original defaults while keeping every actual milestone intact.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)]){
      const old=s?.history
      if(record(old)&&(!old.firsts||!old.series)){
        delete s.history
        initHistory(s)
        Object.assign(s.history,old)
      }
    }
    if(d.realm){
      d.realm.ledger??=[]
      d.realm.achieved??={}
    }
  },
  d=>{
    // v2 could split a beetle at the source but never held a shared load.
    // Do not disturb old pairedAt records on separate return trips.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)]){
      if(!record(s))continue
      for(const key of ['drag','scrap','fragment','lastDrag'])delete s[key]
      for(const a of s.ants??[])if(record(a))delete a.grip
    }
  },
  d=>{
    // A one-off protein shipment was never permission to keep sending.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)])
      if(record(s))delete s.nurseryAid
  },
  d=>{
    // Before v5 a scout following Red always returned to automatic duty.
    // The shared load recorder must start where the saved team actually is.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)]){
      if(record(s?.track?.mission))s.track.mission.direct=false
      if(record(s?.traceRuns))delete s.traceRuns.team
    }
  },
  d=>{
    // Only an active walk to the matching scent could have an outstanding
    // pickup. A retreat or a replacement order supersedes the old UI flag.
    const id=d.pendingFood,s=d.s
    delete d.pendingFood
    if(!Number.isSafeInteger(id)||!Array.isArray(s?.ants))return
    const a=s.ants.find(b=>b?.id===s.player&&!b.rival)
    const f=s.foods?.[id],to=a?.task==='move'?a.target:a?.outbound?.job==='move'?a.outbound.to:null
    if(f&&to&&to.x===f.x&&to.y===f.y&&!a.load)a.scentId=id
  },
  d=>{
    // A pre-v7 field party already at an entrance keeps its local deadline.
    // One defense is never consent to sending workers on every future raid.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)]){
      if(!record(s))continue
      delete s.gateWatch
      // Preserve a real shadow order and its observed trail. No worker
      // had chosen a lookout or counted departures before this version.
      if(record(s.track))delete s.track.lookout
      // The diner could wipe an older trail but never cap the dish.
      if(record(s.ecology?.kitchen))Object.assign(s.ecology.kitchen,{coveredJam:0,singleFile:false})
      // Earlier gardens were already eligible for a starter, including
      // partially grown replants. Only a new order should start the wait.
      if(record(s.lineage?.economy))delete s.lineage.economy.harvestAtPlanting
      // A pre-handoff Brood order was always a single trip.
      if(record(s.firstTrip))delete s.firstTrip.repeat
      // Older supply lines accepted loads from any returning worker.
      delete s.harvestPair
      if(record(s.pledge))delete s.pledge.emigrant
      if(record(s.group))delete s.group.wave
      for(const a of s.ants??[])if(record(a?.haul)){
        delete a.haul.sharedAt
        // Earlier repeats had no stop at the nursery.
        delete a.haul.feedOnce
        delete a.haul.digOnce
        delete a.haul.nurseTrip
      }
      // Pre-v7 saves can have an ordinary move after depositing. Never
      // turn it into a standing order during migration.
      for(const a of s.ants??[])if(a?.afterDrop?.type==='move'){
        delete a.afterDrop.queue
        delete a.afterDrop.repeat
      }
      // The old nurse records contain names, never an exact return.
      for(const b of [...(s.brood??[]),...(s.ants??[]).map(a=>a?.career)]){
        for(const nurse of b?.nurses??[])if(record(nurse))delete nurse.trip
      }
      // Keep the first witness, but don't invent her corroborator or a
      // sighting of Red from knowledge the older game never stored.
      if(record(s.recruit)){
        for(const report of Object.values(s.recruit.reports??{})){
          if(record(report)){delete report.redAt;delete report.peer;delete report.restUntil}
        }
        for(const visits of Object.values(s.recruit.memory??{}))
          if(record(visits))for(const note of Object.values(visits))if(record(note)){delete note.redAt;delete note.restUntil}
      }
    }
  },
  d=>{
    // A v7 lesson reserved a trail. It never promised a second worker
    // would perform a nursery stop, even if 01 had demonstrated one.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)]){
      if(!record(s))continue
      if(record(s.firstTrip))delete s.firstTrip.meals
      for(const a of s.ants??[])if(record(a?.haul))delete a.haul.meals
    }
    // Before v8 there was no record of the state of empty ground. Preserve
    // living plots exactly as saved. Never infer crops from an old ruin.
    if(record(d.s))delete d.s.groundAge
    for(const n of d.realm?.nodes??[])if(record(n)){
      delete n.vacantGround
      if(record(n.sim))delete n.sim.groundAge
      if(record(n.redNest))delete n.redNest.groundAge
    }
  },
  d=>{
    // A failed pre-v9 call never reserved a sister’s next trip.
    for(const s of [d.s,...(d.realm?.nodes??[]).map(n=>n.sim)])
      if(record(s))delete s.liftCall
    // Handovers before v9 never preserved departure times. Keep existing
    // independent plans without reviving a cancelled one.
    for(const n of d.realm?.nodes??[])if(record(n))delete n.kinHold
  },
  d=>{
    // A v9 cache ledger always reflected physical losses immediately.
    // Preserve those counts without adding phantom uncollected loads.
    const reset=s=>{if(record(s?.satellite))delete s.satellite.unseen}
    reset(d.s)
    for(const n of d.realm?.nodes??[]){
      reset(n?.sim)
      reset(n?.redNest)
    }
  },
  d=>{
    // Only a protein return or its nursery visit could hold a dig in v10.
    // A loaded fruit or outbound scent must never inherit a new order.
    for(const s of [d.s,...(d.realm?.nodes??[]).flatMap(n=>[n?.sim,n?.redNest])])
      for(const a of s?.ants??[])
        if(record(a?.haul)&&!mealDig(a)){
          delete a.haul.digOnce
          if(a.load==='sugar'||a.task==='dig'||a.task==='tunnel'&&a.job==='dig')delete a.haul.feedOnce
        }
  },
  d=>{
    // A v11 escort could walk past a relay, but no one had accepted a
    // watch there. Keep the worker, stack, journeys and previous orders.
    for(const s of [d.s,...(d.realm?.nodes??[]).flatMap(n=>[n?.sim,n?.redNest])]){
      if(record(s?.satellite))delete s.satellite.guard
      // v11 replaced the line at pickup. Keep that line as saved, without
      // guessing a previous walk or promising a second change on deposit.
      for(const a of s?.ants??[])if(record(a))delete a.revisit
    }
    // The v11 ledger could prove a win, but did not preserve the
    // particular returns. Keep scores and orders, even midway through.
    const w=d.realm
    if(record(w?.finale)){
      delete w.finale.roadBook
      delete w.finale.roadMiss
    }
    for(const n of w?.nodes??[])for(const m of n?.memories??[])
      if(record(m))delete m.roadReturn
  }
]
function check(ok){
  if(!ok)throw Error('Incomplete colony save')
}
function schema(d){
  check(d && typeof d==='object' && !Array.isArray(d))
  const v=d.version===undefined?1:d.version
  check(Number.isInteger(v)&&v>=1)
  if(v>version)throw RangeError('Newer save')
  return v
}
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
const list=xs=>Array.isArray(xs)&&xs.every(record)
const sites=[...new Set(links.flat())]

// A guided queen lands before her first worker emerges. Only a remote site
// can be in this state, including when the player has left the flight view.
function validChamber(s,n,w){
  const c=s.incubation,a=c?.first,pupa=s.brood[0]
  return n?.owner==='us'&&n.id!==w.active&&n.id===s.habitat&&!s.over&&
    Number.isInteger(c?.at)&&c.at>=0&&c.at<=w.tick&&w.tick-c.at<chamberTicks&&
    [0,3].includes(c.scout)&&s.foods[c.scout]?.id===c.scout&&
    s.issued===0&&s.ants.every(b=>b.rival&&b.id!==s.player)&&
    Number.isInteger(s.player)&&a?.id===s.player&&a.rival===false&&point(a)&&
    Number.isFinite(a.career?.born)&&a.task==='idle'&&list(a.path)&&list(a.crumbs)&&
    s.founding?.adults===0&&s.founding.emerged===0&&
    s.firstClutch?.sugar===false&&s.firstClutch.protein===false&&s.pupae>0&&
    pupa?.stage==='pupa'&&pupa.atLanding&&Number.isFinite(pupa.progress)&&pupa.progress>=.95&&pupa.progress<=1
}
function validCall(s){
  const c=s.liftCall
  if(c===undefined)return true
  // A casualty or new assignment can interrupt the call between ticks.
  // Recheck availability in the simulation before any worker is sent.
  const issued=id=>Number.isSafeInteger(id)&&id>=0&&id<s.next
  return record(c)&&issued(c.caller)&&issued(c.helper)&&c.caller!==c.helper&&
    Number.isSafeInteger(c.source)&&s.foods[c.source]?.heavy&&
    Number.isFinite(c.until)&&c.until>=0&&c.until<=s.time+60
}
function validHaul(s){
  const h=s.drag, loose=s.fragment, scrap=s.scrap
  const assigned=id=>Number.isSafeInteger(id)&&id>=0&&id<s.next
  if(s.lastDrag!=null&&(!record(s.lastDrag)||!Number.isFinite(s.lastDrag.at)||typeof s.lastDrag.text!=='string'))return false
  if(!h&&s.ants.some(a=>a.grip||a.task==='drag'))return false
  if(!h&&!loose&&!scrap)return true
  const item=h||loose||scrap
  if(!Number.isInteger(item.source)||!s.foods[item.source]?.heavy)return false
  if(scrap)return !loose&&!h&&Number.isFinite(scrap.until)&&
    (scrap.worker==null||assigned(scrap.worker))
  for(const piece of [h,loose].filter(Boolean)){
    if(!point(piece)||!Number.isFinite(piece.angle)||!Array.isArray(piece.path)||!piece.path.every(point))return false
  }
  if(loose&&(!Number.isFinite(loose.until)||h&&h.source!==loose.source))return false
  if(!h)return true
  // A rescue shares the grounded piece only while walking to its grips.
  if(h.recover!==undefined&&typeof h.recover!=='boolean')return false
  if(!!loose!==(h.step==='meet'&&h.recover===true))return false
  // Combat and old age run after dragStep. A lost sister can be absent
  // until the next tick releases the survivor. A living partner must grip.
  return Array.isArray(h.ids)&&h.ids.length===2&&h.ids.every(assigned)&&new Set(h.ids).size===2&&
    s.ants.every(a=>h.ids.includes(a.id)?a.grip===true&&!a.rival&&!a.visiting:!a.grip&&a.task!=='drag')&&
    Number.isFinite(h.start)&&
    (h.step==='cut'?Number.isFinite(h.at):h.step==='meet'||h.step==='pull'&&h.path.length>0)
}
function validSharedRoute(s){
  const r=s.harvestPair
  if(r==null)return s.pledge?.emigrant==null
  const line=a=>record(a)&&Number.isSafeInteger(a.id)&&a.id>=0&&a.id<s.next&&
    [a.number,a.loads,a.sugar,a.seeds].every(x=>Number.isSafeInteger(x)&&x>=0)&&
    (a.grain==null||['stored','wet','full','closed'].includes(a.grain))&&
    (!a.loads||Number.isFinite(a.seconds)&&a.seconds>=0&&Number.isFinite(a.at))
  return record(r)&&Number.isInteger(r.source)&&s.foods?.[r.source]?.kind==='sugar'&&
    sites.includes(r.from)&&[r.at,r.fall,r.seed].every(Number.isFinite)&&
    line(r.host)&&line(r.guest)&&r.host.id!==r.guest.id&&
    (r.independent==null||typeof r.independent==='boolean')&&
    (r.sentAt==null||Number.isFinite(r.sentAt))&&
    (r.delivered==null||[0,4,6].includes(r.delivered)&&r.sentAt!=null)&&
    (s.pledge?.emigrant==null||s.pledge.emigrant===r.guest.id&&s.pledge.to===r.from&&
      s.pledge.source===r.source&&s.pledge.kind==='sugar'&&s.pledge.needed===6&&
      Number.isInteger(s.pledge.packed)&&s.pledge.packed>=0&&s.pledge.packed<=6&&r.sentAt==null)
}
function validKitchen(s){
  const k=s.ecology?.kitchen
  if(k==null)return true
  if(!record(k))return false
  const n=k.coveredJam,t=s.ecology.age%150,jam=s.foods?.[0]
  return (k.singleFile===undefined||typeof k.singleFile==='boolean')&&
    (n===undefined||n===0||Number.isInteger(n)&&n>0&&n<=36&&
      jam?.name==='Jam'&&jam.kind==='sugar'&&jam.amount===0&&n<=jam.max&&t>=65&&t<115&&
      s.habitat==='house'&&!s.ecology.swept)
}
function validPlanting(s){
  const e=s.lineage?.economy
  if(e?.harvestAtPlanting===undefined)return true
  return s.lineage.species==='fungus'&&Number.isSafeInteger(e.planting)&&e.planting>0&&
    Number.isSafeInteger(e.harvestAtPlanting)&&e.harvestAtPlanting>=0&&
    Number.isSafeInteger(e.harvest)&&e.harvestAtPlanting<=e.harvest
}
const validMealTrip=t=>t==null||record(t)&&sites.includes(t.site)&&
  Number.isSafeInteger(t.seed)&&Number.isFinite(t.end)&&t.end>=0
const validNurses=b=>b?.nurses==null||list(b.nurses)&&b.nurses.every(n=>record(n)&&validMealTrip(n.trip))
function validLookout(s){
  const t=s.track,w=t?.lookout
  if(w===undefined)return true
  const assigned=id=>Number.isSafeInteger(id)&&id>=0&&id<s.next
  const radius=p=>Math.hypot(p.x-w.gate.x,p.y-w.gate.y)
  if(!record(w)||!record(t.offer)||t.done||t.mission||s.habitat!=='home'||
     !assigned(w.id)||!point(w.gate)||!point(w.post)||radius(w.post)<=195||radius(w.post)>=290||
     !point(t.offer.mark)||!Number.isFinite(t.offer.born)||!assigned(t.offer.worker))return false
  // A save can land between a switch, retreat or death and the next
  // perception tick. Observations survive without a live target.
  if(w.exits===undefined)return w.near===undefined
  if(!list(w.exits)||w.exits.length>2)return false
  const seen=new Set([w.id])
  let time=t.offer.born
  for(const x of w.exits){
    if(!assigned(x.id)||seen.has(x.id)||!point(x.mark)||radius(x.mark)<90||radius(x.mark)>=140||
       !Number.isFinite(x.time)||x.time<time||x.time>s.time)return false
    seen.add(x.id)
    time=x.time
  }
  return w.near===undefined||record(w.near)&&Object.keys(w.near).every(id=>
    assigned(+id)&&String(+id)===id&&!seen.has(+id)&&w.near[id]===true)
}
function validBreedingReports(s){
  if(!s.recruit)return true
  const valid=notes=>Object.entries(notes??{}).every(([id,n])=>n?.restUntil===undefined||
    s.foods?.[id]?.kind==='protein'&&n.amount===1&&Number.isFinite(n.time)&&
    n.time>=0&&n.time<=s.time&&Number.isSafeInteger(n.restUntil)&&
    n.restUntil>n.time&&n.restUntil<=n.time+211)
  return valid(s.recruit.reports)&&Object.values(s.recruit.memory??{}).every(valid)
}
// Missing loads are already absent from the stack. Only the colony’s
// latest observation can lag. The two slots are a physical upper bound.
function validCacheNews(r){
  return r?.unseen===undefined||record(r)&&Number.isSafeInteger(r.unseen)&&
    r.unseen>=1&&r.unseen<=2&&Number.isSafeInteger(r.stolen)&&r.unseen<=r.stolen&&
    list(r.loads)&&r.loads.length+r.unseen<=2
}
function validWatch(s){
  const r=s.satellite,id=r?.guard
  if(id===undefined)return true
  if(!record(r)||s.lineage?.species!=='guard'||!Number.isSafeInteger(id)||id<0||
    !Number.isSafeInteger(s.next)||id>=s.next||id===r.outer||id===r.inner)return false
  const matches=s.ants.filter(a=>a.id===id)
  const a=matches[0]
  return matches.length===1&&a.role==='guard'&&a.auto===true&&!a.rival&&!a.visiting&&
    !a.load&&Number.isFinite(a.health)&&a.health>0
}
const mealDig=a=>a.load==='protein'&&a.haul.source===a.source||a.task==='feed'||a.task==='tunnel'&&a.job==='feed'
function validDig(s,a){
  if(a.haul?.digOnce===undefined)return true
  if(a.haul.digOnce!==true||a.rival||!a.auto)return false
  if(mealDig(a))return true
  const id=a.haul.source
  if(s.habitat!=='home'||s.mode!=='oak'||a.number!==1||!Number.isSafeInteger(id)||!s.foods[id])return false
  if(a.load)return a.load==='sugar'&&a.source===id&&
    (a.task==='deposit'||a.job==='deposit'&&['home','tunnel'].includes(a.task))
  const task=a.task==='tunnel'&&a.job==='exit'?a.outbound?.job:a.task
  return task==='move'&&a.scentId===id||task==='forage'&&a.source===id||a.task==='idle'&&s.foods[id].seen
}
function validRevisit(s,a){
  const r=a.revisit
  if(r===undefined)return true
  if(!record(r)||s.habitat!=='home'||a.rival||a.number!==1||!a.load||
     !Number.isSafeInteger(r.source)||r.source!==a.source||!Number.isFinite(r.fell))return false
  const f=s.foods[r.source]
  // Up to 120 footprints plus one approach and one finish. Each routed
  // section can use the eight visibility vertices of each rock once.
  return f?.id===r.source&&!f.heavy&&!f.planned&&a.load===f.kind&&(f.fell??0)===r.fell&&
    Array.isArray(r.line)&&r.line.length>=2&&r.line.length<=122+16*s.obstacles.length&&
    r.line.every(p=>point(p)&&p.x>=0&&p.x<=3200&&p.y>=0&&p.y<=2200)&&
    Math.hypot(r.line.at(-1).x-f.x,r.line.at(-1).y-f.y)<1
}
function validBody(s){
  return s && point(s.home) && point(s.rival) && record(s.stats) && validCacheNews(s.satellite) &&
    (s.groundAge===undefined||Number.isSafeInteger(s.groundAge)&&s.groundAge>=0)&&
    validSharedRoute(s)&&validKitchen(s)&&validPlanting(s)&&validLookout(s)&&validBreedingReports(s)&&
    (s.gateWatch==null||record(s.gateWatch)&&[0,1,2,4].includes(s.gateWatch.size)&&typeof s.gateWatch.last==='string')&&
    (s.group?.wave==null||s.group.mode==='gate'&&typeof s.group.wave==='string'&&s.group.wave===s.gateWatch?.last)&&
    [s.tick,s.time,s.sugar,s.protein,s.seed,s.rooms].every(Number.isFinite) &&
    [s.ants,s.brood,s.events,s.trails,s.foods,s.obstacles,s.rival.brood].every(list) &&
    (s.firstTrip?.repeat===undefined||s.firstTrip.repeat===true&&Number.isInteger(s.firstTrip.source)&&
      s.firstTrip.source>=0&&s.firstTrip.source<s.foods.length&&typeof s.firstTrip.name==='string')&&
    (s.firstTrip?.meals===undefined||s.firstTrip.meals===true&&s.firstTrip.repeat===true&&
      s.foods[s.firstTrip.source]?.kind==='protein')&&
    s.brood.every(validNurses)&&
    s.ants.every(a=>point(a)&&list(a.path)&&validNurses(a.career)&&validMealTrip(a.haul?.nurseTrip)&&
      (a.haul?.meals===undefined||typeof a.haul.meals==='boolean'&&!a.rival&&a.auto&&
        Number.isSafeInteger(a.haul.source)&&s.foods[a.haul.source]?.kind==='protein')&&
      validDig(s,a)&&validRevisit(s,a)&&
      (a.afterDrop?.type!=='move'||!a.afterDrop.queue||a.afterDrop.queue===true&&
        a.load&&!a.rival&&typeof a.afterDrop.repeat==='boolean'&&Number.isSafeInteger(a.afterDrop.scentId)&&
        a.afterDrop.scentId>=0&&a.afterDrop.scentId<s.foods.length&&point(a.afterDrop)&&
        s.foods[a.afterDrop.scentId]?.x===a.afterDrop.x&&s.foods[a.afterDrop.scentId]?.y===a.afterDrop.y)&&
      (a.scentId==null||Number.isSafeInteger(a.scentId)&&a.scentId>=0&&a.scentId<s.foods.length&&!a.rival)&&
      (a.resumeWork==null||a.resumeWork===true&&!a.rival)) && s.foods.length>0 && s.foods.every((f,i)=>
      point(f)&&(!f.heavy||f.id===i&&Number.isFinite(f.amount))) && validHaul(s) && validCall(s) && validWatch(s)
}
function validNest(s,n,w){
  return validBody(s) &&
    (s.nurseryAid==null||sites.includes(s.nurseryAid.from)&&Number.isInteger(s.nurseryAid.seed)) &&
    (s.incubation===undefined
      ? s.over||s.ants.some(a=>a.id===s.player&&!a.rival)
      : validChamber(s,n,w)) &&
    (!s.history||record(s.history.firsts)&&list(s.history.series)&&s.history.series.length>0)
}
function validJourney(w){
  const j=w.journey
  if(j==null)return true
  const target=w.nodes.find(n=>n.id===j.to)
  return j.from===w.active&&target&&[0,3].includes(j.scout)&&
    Number.isFinite(j.start)&&Number.isFinite(j.duration)&&j.duration>0&&
    (target.sim?.incubation&&target.sim.seed===j.seed||
      w.trips.some(t=>t.guided&&t.from===j.from&&t.to===j.to&&t.seed===j.seed))
}
function validKinHold(w,n,s){
  const h=n.kinHold
  if(h===undefined)return true
  return record(h)&&Object.keys(h).length===2&&n.owner==='us'&&!n.intent&&s&&!s.over&&
    Number.isFinite(h.at)&&h.at>w.time+1e-5&&h.at<=w.time+45+1e-5&&
    h.to!=='home'&&h.to!==n.id&&links.some(pair=>pair.includes(n.id)&&pair.includes(h.to))&&
    w.nodes.some(b=>b.id===h.to&&b.owner==='wild')&&
    !w.trips.some(t=>t.to===h.to&&['found','kin','red'].includes(t.kind))
}
// Only references to an actual recorded return can enter the Atlas.
// A finished road can survive the loss or resettlement of its yard.
function validRoadBook(w){
  const f=w.finale
  if(f?.roadBook!==undefined&&(f.roadBook!==true||f.id!=='roads'||
    !Number.isSafeInteger(f.start)||!Number.isSafeInteger(f.attempt)||
    f.road!==f.start+'-'+f.attempt))return false
  const miss=f?.roadMiss
  if(miss!==undefined&&(!f.roadBook||!record(miss)||!w.nodes.some(n=>n.id===miss.site)||
     !['gate','late','diverted'].includes(miss.phase)||!Number.isSafeInteger(miss.worker)||miss.worker<1))return false
  for(const n of w.nodes){
    if(n.memories==null)continue
    if(!list(n.memories))return false
    for(const m of n.memories){
      const tag=m.roadReturn
      if(tag===undefined)continue
      if(!f?.roadBook||!record(tag)||tag.run!==f.road||
        !['first','next','diverted'].includes(tag.role)||
        !Number.isSafeInteger(tag.source)||tag.source<0||!Number.isFinite(tag.placed)||
        !Number.isSafeInteger(m.worker)||m.worker<1||typeof m.name!=='string'||m.fate!=='Delivered'||
        !Number.isFinite(m.start)||!Number.isFinite(m.end)||m.end<m.start||
        !Array.isArray(m.path)||!m.path.length||!m.path.every(point))return false
    }
  }
  return true
}
function valid(d){
  if(!validNest(d?.s))return false
  const w=d.realm
  if(!w)return true // pre-campaign save
  return list(w.trips)&&list(w.log)&&list(w.ledger)&&record(w.achieved)&&list(w.nodes)&&
    (w.lessons==null||record(w.lessons))&&
    sites.every(id=>w.nodes.some(n=>n.id===id))&&
    Number.isFinite(w.tick)&&Number.isFinite(w.time)&&
    w.nodes.some(n=>n.id===w.active)&&validJourney(w)&&validRoadBook(w)&&
    new Set(w.nodes.map(n=>n.id)).size===w.nodes.length&&
    w.nodes.every(n=>validKinHold(w,n,n.id===w.active?d.s:n.sim))&&
    w.nodes.every(n=>validGround(w,n)&&[n.sim,n.redNest,n.id===w.active?d.s:null]
      .every(s=>s?.groundAge===undefined||s.groundAge<=Math.floor(w.tick/30)))&&
    w.nodes.every(n=>!n.redNest||validBody(n.redNest))&&
    w.nodes.every(n=>n.id===w.active||(!n.sim?n.owner!=='us':validNest(n.sim,n,w)))
}
export function playable(d){
  return !!(d?.s&&!d.s.over&&valid(d))
}
function migrate(d){
  for(let v=schema(d);v<version;v++)migrations[v-1](d)
  d.version=version
  d.scents??=true
  d.muted??=false
  check(valid(d))
  return d
}
export function load(raw){
  return migrate(JSON.parse(raw))
}
export function dump(d){
  schema(d)
  return JSON.stringify({...d,version})
}

export function loadArchive(raw){
  const records=JSON.parse(raw)
  check(Array.isArray(records))
  for(const r of records){
    schema(r)
    check(/^[a-z0-9-]+$/.test(r.id)&&Array.isArray(r.memories))
    r.version=version
    if(r.save)migrate(r.save)
  }
  return records
}

// Copy once per distinct failing save. If the quota prevents a backup the
// original must remain in place until the player explicitly starts over.
export function readActive(storage){
  let raw
  try{
    storage??=localStorage
    raw=storage.getItem(activeKey)
  }catch{return {unreadable:true}}
  if(raw===null)return {}
  try{return {data:load(raw),raw}}catch(error){
    let backup
    try{
      for(let i=0;i<=storage.length;i++){
        const key=i?backupKey+'.'+i:backupKey
        const previous=storage.getItem(key)
        if(previous!==null&&previous!==raw)continue
        if(previous===null)storage.setItem(key,raw)
        backup=key
        break
      }
    }catch{}
    return {problem:{raw,backup,newer:error instanceof RangeError}}
  }
}

export function recoveryDialog({raw,backup,newer},begin){
  const dialog=document.createElement('dialog')
  dialog.id='recover'
  dialog.setAttribute('aria-labelledby','recover-title')
  dialog.innerHTML='<h2 id="recover-title">'+(newer?'This save needs a newer game':'Could not open this colony')+'</h2>'+
    '<p>'+(backup?'A copy is safe in this browser.':'There was no room for a backup. Download a copy before starting again.')+
    ' Starting a new colony replaces the active save.</p>'+
    '<button>Download the old save</button><button>Start a new colony</button>'
  dialog.oncancel=e=>e.preventDefault()
  dialog.onkeydown=e=>e.stopPropagation()
  const [download,start]=dialog.querySelectorAll('button')
  download.onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
    a.download='Ants-of-Earth-backup.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  start.onclick=()=>{
    dialog.close()
    dialog.remove()
    begin()
  }
  document.body.append(dialog)
  dialog.showModal()
}

export function staleDialog(){
  const dialog=document.createElement('dialog')
  dialog.id='recover'
  dialog.setAttribute('aria-labelledby','recover-title')
  dialog.innerHTML='<h2 id="recover-title">This save changed in another tab</h2>'+
    '<p>Saving here has stopped to protect the other colony. Reloading replaces your progress in this tab with the latest save.</p>'+
    '<button>Reload saved colony</button><button>Continue without saving</button>'
  dialog.onkeydown=e=>e.stopPropagation()
  dialog.onclose=()=>dialog.remove()
  const [reload,stay]=dialog.querySelectorAll('button')
  reload.onclick=()=>location.reload()
  stay.onclick=()=>dialog.close()
  document.body.append(dialog)
  dialog.showModal()
}
