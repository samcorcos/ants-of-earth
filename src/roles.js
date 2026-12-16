import {onCacheWatch} from './relay-duty.js'
import {cacheDuty} from './cache-watch.js'
import {cacheCount,cacheSeen} from './cache-news.js'
import {grainClock,grainTiming} from './grain-window.js'
import {biasOf} from './worker-traits.js'
import {harvestLink} from './harvest.js'
import {fedBy,batchHistory} from './brood.js'
import {cost} from './lineage.js'
import { frameHTML, frameLabel, returnedHome } from './descent.js'
import { explain, reservePause } from './reasons.js'
import {autoForager,onErrand,roseCost,onRelay} from './staffing.js'
import {patrolRest,patrolAdvice} from './wood.js'

const duties = [
  ['general', 'auto', 'Forage and feed hungry larvae'],
  ['carrier', 'food', 'Gather food and leave nursing to others'],
  ['nurse', 'brood', 'Wait for protein and feed larvae'],
  ['scout', 'inspect', 'Find new food for carriers to collect'],
  ['guard', 'workers', 'Escort a forager into contested ground']
]

const cap = word => word[0].toUpperCase() + word.slice(1)
const canGather = a => autoForager(a) || a.auto && a.haul && !a.visiting
const canFeed = (s,a) => !onRelay(s,a) && a.auto && !a.haul && !a.visiting && !onErrand(a) && ['nurse','general'].includes(a.role || 'general')
const team = s => s.ants.filter(a => !a.rival)
const duty = a => a.haul ? 'Repeat' : cap(a.role || 'general')
// A lost clash costs .35 strength. Report the worker's condition even
// when no rival is in view, without predicting where she will meet one.
const woundedScout = a => a?.auto && a.task==='scout' && a.health<=.35 &&
  !a.inside && !a.load && !a.haul && !a.visiting && !a.errand &&
  ['general','carrier','scout'].includes(a.role || 'general')
// Older saves may have no personal record. Never infer a worker's past
// from her current job or from colony totals.
function history(s,a,batch) {
  const c = a.career || {}
  const facts = [
    ['finds', 'found', 'patch', 'patches'],
    ['delivered', 'brought home', 'load', 'loads'],
    ['solo', 'delivered', 'heavy load alone', 'heavy loads alone'],
    ['fed', 'served', 'meal', 'meals'],
    ['dug', 'dug', 'chamber', 'chambers'],
    ['escapes', 'survived', 'scare', 'scares']
  ].filter(([key])=> c[key]>0)
  const born = Number.isFinite(c.born) ? Math.floor(c.born) : null
  const returned = returnedHome(s,a)
  const start = returned ? 'Returned to her birth nest'+(c.originNumber?' · originally Worker '+c.originNumber:'') :
    a.origin ? 'Migrated from '+a.origin : a.number===1 ? 'First worker' : c.brood==='founding' ? 'Emerged from founding brood' :
    c.brood==='local' ? batch||'Raised from an egg laid here' : born===null ? '' :
    'Emerged at '+Math.floor(born/60)+':'+String(born%60).padStart(2,'0')
  const count = ([key,,one,many]) => c[key]+' '+(c[key]===1 ? one : many)
  const verbs = facts.map(f => f[1]+' '+count(f))
  const last = verbs.pop()
  const sentence = last ? 'She '+(verbs.length ? verbs.join(', ')+' and ' : '')+last+'.' : ''
  const highlight = facts.reduce((best,f)=> !best || c[f[0]]>c[best[0]] ? f : best,null)
  return {
    returned,
    story: [start,sentence].filter(Boolean).join(' · '),
    short: highlight ? count(highlight) : start
  }
}

function activity(s,a,pause) {
  if(onCacheWatch(s,a))return 'Cache watch · '+cacheDuty(s,a)
  if(onRelay(s,a))return s.satellite.outer===a.id?'Relay picker':'Relay porter'
  if(pause)return pause.label
  const rest=patrolRest(s,a)
  if(rest)return rest
  if(a.errand==='marker'&&a.auto)return a.reason==='Trail renewed · returning'?'Trail renewed · returning':a.task==='idle'?'Renewing trail':'Walking to dry fork'
  if(onErrand(a))return a.errand
  if (a.auto && a.task === 'idle') {
    if (a.role === 'guard') return 'Awaiting a forager'
    if (a.role === 'nurse') return 'On nursery duty'
  }
  return ({
    tunnel: 'In transit', scout: 'Scouting', feed: 'Feeding brood',
    guard: 'On standby', forage: 'Foraging', visit: 'Visiting queen',
    home: 'Returning', assist: 'Helping', escort: 'Escorting', dig: 'Digging',
    move: 'Walking', shadow: 'Tracking', drive: 'Walking', deposit: 'Unloading',
    flee: 'Retreating'
  })[a.task] || cap(a.task)
}

function advice(s, worker) {
  const colony = team(s)
  if(worker&&onCacheWatch(s,worker))
    return 'Taking over or changing her job releases the Guard. The picker and porter keep working.'
  if(worker&&onRelay(s,worker)){
    if(s.satellite.closing&&worker.id===s.satellite.outer)
      return 'Taking the last load to the cache. Wait for the handoff before choosing Repeat.'
    const n=cacheCount(s.satellite)
    return 'On the fruit relay. Taking over or changing her job ends it.'+
      (n?' That leaves '+n+(cacheSeen(s,s.satellite)?' cached ':' last reported ')+(n===1?'load':'loads')+' behind.':'')
  }
  const cost=s.ecology?.policy&&roseCost(s)
  if(cost)return cost
  const othersGather = colony.some(a => a !== worker && canGather(a))
  if (!othersGather && (!worker || !canGather(worker))) {
    if (!worker && colony.every(a => !a.auto)) {
      return 'Inspect a worker to assign a job. Follow her to watch without interrupting.'
    }
    return 'Choose General or Carrier to keep food coming in automatically.'
  }
  if (worker && !othersGather) {
    return 'Your only automatic forager. Switching to Nurse, Scout or Guard stops automatic food trips.'
  }
  if (s.larvae && !colony.some(a=>canFeed(s,a))) {
    return 'No one is feeding larvae automatically. Assign a Nurse or General.'
  }
  if (woundedScout(worker) && othersGather && !s.scrap && !s.searchNest &&
      !(s.opening?.active && s.opening.id===worker.id) &&
      !s.group?.members.some(m=>m.id===worker.id)) {
    return 'Another lost clash could kill her. Take control and press R to retreat, then rest near home. A Nurse walks home to recover and stops searching until reassigned.'
  }
  return ''
}

function tip(s, worker) {
  const text = advice(s, worker)
  return text ? '<div class="labor-tip">'+text+'</div>' : ''
}

export function inspectorHTML(s, a, button, row, mealButton='') {
  const pause=reservePause(s,a)
  const buttons = duties.map(([role, icon, desc]) => {
    const chosen = a.auto && (a.role || 'general') === role
    return button('role:'+a.id+':'+role,
      '<b>'+cap(role)+'</b><span>'+desc+'</span>', icon, chosen ? 'active' : '')
  }).join('')
  const l=s.lineage
  const inherited=a.career?.inherited??(l?.generation?{generation:l.generation,climate:l.genes.climate,search:l.search}:null)
  const climate=inherited?cost(inherited.climate,s.habitat):0
  const total=climate+22*(a.career?.frame?.size||0)
  const signed=x=>(x>0?'+':'')+x+'%'
  const historyNote=inherited?'<div class="worker-history">'+(inherited.generation>=250?'Climate model · generation ':'Raised in generation ')+inherited.generation+
    ' · '+({fan:'Fan out',return:'Retrace',classic:'Roam'}[inherited.search]||'Roam')+
    '<br>Local climate '+signed(climate)+' · sugar use with body size '+signed(total)+
    (s.searchPolicy?' · scouting order overrides her preference':'')+'</div>':''
  const strength = Math.round(a.health*100)
  const {story,returned} = history(s,a,batchHistory(s,a))
  return `<section class="labor">
    <div class="worker-log">
      <b>${a.auto ? duty(a) : 'Manual'} · ${activity(s,a,pause)}</b>
      <span>${a.inside ? 'Nest' : 'Surface'} · ${a.load || 'unloaded'}</span>
      <span style="color:var(--${strength<50?'gold':'leaf'})">${strength}% strength</span>
    </div>
    ${story ? '<div class="worker-history">'+story+'</div>' : ''}
    ${!returned&&a.origin&&a.career?.originNumber?'<div class="worker-history">Arrived from '+a.origin+' · originally Worker '+a.career.originNumber+'</div>':''}
    ${frameHTML(a)}${historyNote}${harvestLink(s,a)}
    ${l?.species==='seed'?'<div class="worker-history">'+grainClock(s,a)+' · '+grainTiming(biasOf(s,a))+'. Finish unloading a dry harvest in time to store a seed.</div>':''}
    ${a.career?.nurses?'<div class="worker-history">'+fedBy(a.career)+' in her birth nest.</div>':''}
    ${mealButton}
    <p><strong>${pause?.why||a.reason}.</strong> ${explain(s,a)}</p>
    <div class="row">
      ${a.errand==='marker'&&a.auto&&a.reason!=='Trail renewed · returning'?'<span>Taking control interrupts this fork.</span>':''}
      ${button('take:'+a.id,'Take control','ant','primary')}
      ${button('watch:'+a.id,'Follow','eye')}
      ${button('workers','All workers','workers')}
    </div>
    <h2>Assign a job</h2>
    <div class="detail">${a.haul ? 'A new job ends Repeat. Release her in Orders to resume '+cap(a.role || 'general')+' duties.' :
      a.load ? 'She’ll deliver her load before taking up her new job.' :
      a.task==='dig' ? 'She’ll finish digging before changing jobs.' :
      'Choose a job to let her work independently.'}</div>
    ${tip(s,a)}
    <div class="job-options">${buttons}</div>
  </section>`
}

export function colonyHTML(s, button, row) {
  const colony = team(s)
  const n = colony.filter(a=>a.auto).length
  const patrol = s.wood&&colony.find(a=>a.id===s.wood.id)
  const care = patrol&&patrolAdvice(s,patrol)
  const list = colony.map(a=>{
    const name = 'Worker '+String(a.number ?? a.id+1).padStart(2,'0')
    const role = a.auto ? duty(a) : 'Manual'
    const risk = woundedScout(a)?' · <strong>'+Math.round(a.health*100)+'% strength</strong>':''
    const label = '<b>'+name+'</b> · '+role+frameLabel(a)+risk+
      '<span class="detail">'+activity(s,a,reservePause(s,a))+(a.load?' · '+a.load:'')+
        (s.lineage?.species==='seed'?' · '+grainClock(s,a):'')+'</span>'+
      '<span class="career-high">'+history(s,a).short+'</span>'
    return row(label, button('watch:'+a.id,'Follow')+button('inspect:'+a.id,'Inspect','inspect'))
  }).join('')
  return `<section class="labor">
    <div class="worker-log">
      <b>${n} of ${colony.length} on auto</b>
      <span>${colony.filter(canGather).length} can forage</span>
      <span>${colony.filter(a=>canFeed(s,a)).length} can nurse</span>
    </div>
    ${tip(s)}
    ${s.lineage?.species==='guard'?button('lineages','Wood ant patrol · '+(s.wood?s.wood.relief?'Answering calls':'Holding trail':'Roaming'),'workers'):''}
    ${care?'<p>Worker '+String(patrol.number).padStart(2,'0')+' · '+Math.round(patrol.health*100)+'% · '+care+'</p>'+
      (s.wood.relief?'':button('lineage:wood-relief','Delegate relief','workers')):''}
    ${list}
  </section>`
}
