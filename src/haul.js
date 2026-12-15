import {strong} from './descent.js'
// One named carrier, one known source. Keep the standing role for later.
// Colony priorities and the other carriers are deliberately untouched.
const busy=(s,a)=>a.rival||a.visiting||a.errand||a.afterDrop||
  s.group?.members.some(m=>m.id===a.id)||[s.satellite?.inner,s.satellite?.outer].includes(a.id)

export function repeatBlock(s,a,f){
  if(!f?.seen||!f.amount)return 'Patch empty'
  if(f.heavy&&!strong(a))return 'A beetle may need a partner'
  if(f.alarm>s.time||a.task==='flee')return 'Alarm on the trail'
  if(busy(s,a))return 'Another assignment needs her'
  if(a.health<.8)return 'Rest at the nest'
  if(a.load&&a.source!==f.id)return 'Return the current load first'
  return ''
}

// Only free haulers or workers already servicing this beetle can be
// delegated remotely. Leave chosen roles, protected tasks and cargo intact.
export function soloCarrier(s,f){
  if(!f?.heavy)return
  return s.ants.find(a=>a.id!==s.player&&a.auto&&!a.haul&&strong(a)&&
    ['general','carrier'].includes(a.role)&&
    (a.task==='idle'||a.source===f.id&&(a.task==='forage'||a.load))&&!repeatBlock(s,a,f))
}

export function releaseRoute(s,a,reason){
  if(!a?.haul)return
  const {source,loads}=a.haul
  s.lastHaul={worker:a.number,source,loads,time:s.time,reason}
  delete a.haul
}

export function startRoute(s,a,f,harvest,notify){
  if(a.haul&&a.haul.source===f?.id){
    releaseRoute(s,a,'Released')
    return notify(s,'Worker '+a.number+' · back to colony work after this trip')
  }
  const block=repeatBlock(s,a,f)
  if(block)return notify(s,block)
  if(['dig','shaft','feed','tunnel'].includes(a.task)&&!a.load)return notify(s,'Finish the current job first')
  releaseRoute(s,a,'New route')
  a.haul={source:f.id,loads:0}
  a.auto=true
  if(!a.load&&!(f.heavy&&a.task==='forage'&&a.source===f.id))harvest(s,a,f,'Repeating the '+f.name+' run')
  notify(s,'Worker '+a.number+' · repeating '+f.name+' alone')
}

export function haulStep(s,a,harvest,notify){
  const job=a.haul,f=s.foods[job.source]
  const block=repeatBlock(s,a,f)
  if(block){
    releaseRoute(s,a,block)
    notify(s,'Worker '+a.number+' · '+block+' · back to colony work')
    return false
  }
  harvest(s,a,f,'Repeating the '+f.name+' run')
  return true
}

function loadCount(n){return n+(n===1?' load':' loads')}
export function routeReport(s){
  const rows=s.ants.filter(a=>a.haul&&!a.rival).map(a=>{
    const f=s.foods[a.haul.source]
    return '<div class="list"><span>Worker '+String(a.number).padStart(2,'0')+' · '+f.name+' #'+(f.id+1)+
      '<span class="detail">'+loadCount(a.haul.loads)+' stored · '+f.amount+' left</span></span>'+
      '<button data-act="watch:'+a.id+'">Follow</button>'+
      '<button data-act="releaseHaul:'+a.id+'">Release</button></div>'
  })
  const last=s.lastHaul
  if(last&&s.time-last.time<90)rows.push('<p>Worker '+String(last.worker).padStart(2,'0')+' · '+loadCount(last.loads)+' · '+last.reason+'</p>')
  return rows.join('')
}
