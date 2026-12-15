import {links} from './supply.js'
import {initHistory} from './history.js'
import {chamberTicks} from './founding.js'

// Keep storage keys stable. Schema versions belong to the contents, including
// archive continuations. Loading migrates parsed copies, never the raw original.
export const activeKey='ants-of-earth.1'
export const archiveKey='ants-of-earth.archive.1'
export const backupKey='ants-of-earth.backup'
export const version=6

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
function validBody(s){
  return s && point(s.home) && point(s.rival) && record(s.stats) &&
    [s.tick,s.time,s.sugar,s.protein,s.seed,s.rooms].every(Number.isFinite) &&
    [s.ants,s.brood,s.events,s.trails,s.foods,s.obstacles,s.rival.brood].every(list) &&
    s.ants.every(a=>point(a)&&list(a.path)&&
      (a.scentId==null||Number.isSafeInteger(a.scentId)&&a.scentId>=0&&a.scentId<s.foods.length&&!a.rival)&&
      (a.resumeWork==null||a.resumeWork===true&&!a.rival)) && s.foods.length>0 && s.foods.every((f,i)=>
      point(f)&&(!f.heavy||f.id===i&&Number.isFinite(f.amount))) && validHaul(s)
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
function valid(d){
  if(!validNest(d?.s))return false
  const w=d.realm
  if(!w)return true // pre-campaign save
  return list(w.trips)&&list(w.log)&&list(w.ledger)&&record(w.achieved)&&list(w.nodes)&&
    (w.lessons==null||record(w.lessons))&&
    sites.every(id=>w.nodes.some(n=>n.id===id))&&
    Number.isFinite(w.tick)&&Number.isFinite(w.time)&&
    w.nodes.some(n=>n.id===w.active)&&validJourney(w)&&
    new Set(w.nodes.map(n=>n.id)).size===w.nodes.length&&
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
