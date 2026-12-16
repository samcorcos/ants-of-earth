import {activeKey,archiveKey,version,dump,load,playable,loadArchive} from './save.js'
import { species } from './lineage.js'
import { lowSugarTime } from './economy.js'

// Keep one small, atomically replaced collection, separate from the active
// game. Local storage budgets vary, so retire continuations before stories.
const maxLength = 1500000, maxStories = 24, maxSaves = 6
const zero = n => Math.max(0, Math.floor(Number(n)||0))
const clock = t => Math.floor(zero(t)/60)+':'+String(zero(t)%60).padStart(2,'0')
const escape = t => String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const name = id => species.find(k=>k.id===id)?.name || 'Pavement ant'
const elapsed = d => d.realm?.time ?? d.s.time
const kind = d => d.realm?.species ?? d.s.lineage?.species ?? 'trail'
const seed = d => d.realm?.seed ?? d.s.seed
function read(){
  return loadArchive(localStorage.getItem(archiveKey)??'[]')
}

// Content IDs let a restart from the extinction screen keep the viable
// checkpoint recorded before the final autosave, even across a page reload.
function identity(data){
  const text=dump(data)
  let hash=2166136261
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)
  return (hash>>>0).toString(36)+'-'+text.length.toString(36)
}
// The last autosave may be one tick before starvation. Keep one earlier
// decision in memory without replacing the player's save or writing on pause.
let rescue
export function rememberShortage(s,snapshot){
  if(s.hungry<lowSugarTime||s.sugar||s.over||s.ants.some(a=>!a.rival&&a.id!==s.player)){
    rescue=undefined
    return
  }
  if(rescue?.nest===s&&rescue.id===s.player)return
  // A bad save must never halt live play. The normal save path reports errors.
  rescue={nest:s,id:s.player}
  try{rescue.raw=dump(snapshot())}catch{}
}
function previous(data){
  try{
    const old=load((rescue?.nest===data.s?rescue.raw:null)??localStorage.getItem(activeKey))
    if(playable(old) && kind(old)===kind(data) && seed(old)===seed(data) &&
       elapsed(old)<=elapsed(data))return old
  }catch{}
}
function story(data,id){
  const {s,realm:w}=data
  const plots=w?.nodes??[{id:'home',name:'Oak Hollow'}]
  const place=plots.find(n=>n.id===w?.active)??plots[0]
  const nests=plots.map(n=>n===place?s:n.sim).filter(Boolean)
  const line=nests.reduce((best,n)=>n.lineage?.generation>best.generation?n.lineage:best,{generation:0})
  const firsts=Object.values((nests[0]??s).history?.firsts??{})
  const flights=(w?.ledger??[]).map(l=>l.parent+' → '+l.name+(l.ended?' · fallen':''))
  const moments=[
    firsts[0]?.text, firsts.at(-1)?.text,
    ...flights.slice(-4),
    line.speciated?'In the model, this lineage now flies outside the ancestral mating season.':null,
    w?.won?'Campaign completed.':null,
    w?.won&&w.finale?.roadBook&&w.finale.record?'The living road · '+w.finale.record:null,
    s.over?s.events.findLast(e=>e.text?.startsWith('Colony lost'))?.text:
      w?.log.at(-1)?.text??s.events.at(-1)?.text
  ].filter(Boolean)
  return {
    version,id, date:Date.now(), time:elapsed(data), kind:kind(data), seed:seed(data),
    place:place.name, mode:nests[0]?.mode, lost:!!s.over, won:!!w?.won,
    peak:Math.max(...nests.map(n=>n.history?.peak??n.ants.filter(a=>!a.rival).length)),
    loads:nests.reduce((v,n)=>v+zero(n.stats?.delivered),0),
    generation:line.generation, flights:flights.length,
    memories:[...new Set(moments)].map(m=>String(m).slice(0,160)),
    save:s.over?previous(data):playable(data)?data:undefined
  }
}
function persist(data,requireSave=false,records=read()){
  const id=identity(data)
  const current=records.find(r=>r.id===id)??story(data,id)
  if(!current.save&&playable(data))current.save=data
  if(current.save)current.save={...current.save,version}
  if(requireSave&&!current.save)return false
  if(JSON.stringify(current).length>maxLength){
    if(requireSave)return false
    delete current.save
  }
  const next=[current,...records.filter(r=>r!==current)].slice(0,maxStories)
  let count=0
  for(const r of next)if(r.save&&++count>maxSaves)delete r.save
  while(next.length){
    const raw=JSON.stringify(next)
    if(raw.length<=maxLength){
      try{
        localStorage.setItem(archiveKey,raw)
        return true
      }catch(error){
        if(error.name!=='QuotaExceededError')throw error
      }
    }
    const oldest=next.findLast(r=>r.save)
    if(oldest && (oldest!==current||!requireSave))delete oldest.save
    else if(next.length>1)next.pop()
    else break
  }
  return false
}
export function archiveRun(data){
  try{return persist(data)}catch{return false}
}
export function restoreRun(id,current){
  try{
    const original=localStorage.getItem(archiveKey)
    const records=loadArchive(original??'[]')
    const save=records.find(r=>r.id===id)?.save
    if(!playable(save) || !current?.s)return false
    if(!current.s.over&&!playable(current))return false
    const next=dump(save)
    if(!persist(current,!current.s.over,records))return false
    // Fitting the current run can evict the selected continuation. If the
    // second write fails, restore the exact collection that fit before.
    try{localStorage.setItem(activeKey,next)}
    catch{
      localStorage.setItem(archiveKey,original)
      return false
    }
    return true
  }catch{return false}
}

function entry(r){
  const label=r.lost?'Colony lost':r.won?'Campaign won':'Set aside'
  const when=new Date(r.date).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  const opening=({lean:'A lean summer',crossing:'At the crossing'})[r.mode]??'Beneath the oak'
  const stats=[r.peak+(r.peak===1?' worker':' workers')+' at peak',r.loads+(r.loads===1?' load':' loads')+' stored']
  if(r.flights)stats.push(r.flights+(r.flights===1?' daughter nest':' daughter nests'))
  if(r.generation)stats.push('Generation '+r.generation+' in model')
  const action=playable(r.save)
    ? '<button data-act="restore:'+r.id+'">'+(r.lost?'Return before loss':'Resume')+' · '+clock(elapsed(r.save))+'</button>'
    : '<span class="detail">Story only</span>'
  return `<article>
    <div class="a-heading"><small>${label} · ${clock(r.time)}</small><time>${escape(when)}</time></div>
    <h2>${name(r.kind)} · ${escape(r.place)}</h2>
    <span class="detail">${escape(stats.join(' · '))}</span>
    <p>${escape(r.memories.at(-1)??'The colony set out under the oak.')}</p>
    ${r.memories.length>1?'<details><summary>Earlier memories</summary><ul>'+r.memories.slice(0,-1).map(m=>'<li>'+escape(m)+'</li>').join('')+'</ul></details>':''}
    <div class="a-heading"><span class="detail">${escape(opening)} · Seed ${zero(r.seed)}</span>${action}</div>
  </article>`
}
export function archiveHTML(){
  try{
    const records=read()
    return '<div class="archives"><p>Restarting or losing your last nest leaves a story here. Resuming a colony first archives your current run.</p>'+
      (records.length?'':'<h2>Your first story is still unfolding.</h2>')+
      '<p class="detail">This browser keeps up to 24 stories and 6 playable saves as space allows. Return to a living save. If your last worker goes hungry, the archive can rewind up to a minute of that shortage.</p>'+
      records.map(entry).join('')+'</div>'
  }catch{return '<p>Lineage archives are unavailable in this browser. Your current colony is unchanged.</p>'}
}
