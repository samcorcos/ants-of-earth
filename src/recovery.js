// An abandoned site retains the last settlement's report. Readiness belongs
// to its neighbors, even when the player is visiting the far end of the map.
import {site,adjacent,blocked,cost,workers,convoyMin,packing} from './campaign.js'
import {readiness,freeSpaces,travelRisk} from './migration.js'
import {migrationTime} from './shoreline.js'
import {supplyRoute} from './supply.js'
import {scentBarrier} from './scent.js'
import {chamberStatus} from './staffing.js'

const lossReasons=['sugar exhausted','old age','overwhelmed by rivals','taken by a spider','caught in a web']
const detail=text=>'<p class="detail">'+text+'</p>'
const button=(id,text)=>'<button data-act="'+id+'">'+text+'</button>'

function support(w,a,b){
  const route=supplyRoute(w,a.id,b.id)
  if(!route||a.sim.sugar<convoyMin||w.trips.some(t=>t.kind==='supply'&&t.to===b.id&&t.cargo!=='protein'))return ''
  const {time,cost}=packing(a.sim,route)
  const amount=scentBarrier(w,route)?4:6
  return button('supply:'+b.id,'Send '+amount+' sugar to '+b.name+' · '+time+'s · '+(a.sim.sugar-cost)+' left here')
}

function staging(w,n,b){
  const s=b.sim,a=site(w),count=workers(s),c=cost(n)
  const reason=blocked({...w,active:b.id},n)
  const ready=!reason
  const canSend=a!==b&&adjacent(a.id,b.id)
  let text='<b>'+b.name+'</b> · '+(ready?'Ready to launch':reason)
  text+=detail(count+'/6 workers · '+s.sugar+'/'+c.sugar+' sugar · '+s.protein+' protein ('+c.protein+' needed)')
  if(count<6){
    const hatches=s.brood.filter(x=>x.stage==='pupa').map(x=>Math.ceil((1-x.progress)*240)).sort((x,y)=>x-y)
    if(hatches.length)text+=detail('Pupae due in '+hatches.slice(0,6-count).join('s, ')+'s.')
    if(s.incoming)text+=detail('Migrants on the way · '+s.incoming+'.')
    if(!s.rooms||freeSpaces(s)<1){
      if(canSend&&s.rooms<4&&count+(s.incoming||0)<6)
        text+=detail('No free rooms. After digging, a sister from '+a.name+' can walk here in '+migrationTime(a,b)+'s.')
      if(s.buildTo>s.rooms)text+=detail(chamberStatus(s))
      else if(s.rooms<4&&count+(s.incoming||0)<6)text+=button('prepareRoom:'+b.id,'Plan chamber at '+b.name+' · 1 sugar')
    }else if(canSend&&count+(s.incoming||0)<6){
      const why=readiness(a,b,1),seconds=migrationTime(a,b)
      const risk=!why&&travelRisk(a.sim,1,seconds)
      text+=why?detail(why):button('move1:'+b.id,'Move 1 sister to '+b.name+' · 1 sugar · '+seconds+'s · '+(workers(a.sim)-1)+' left here'+(risk?'<br>'+risk:''))
    }
  }
  if(a!==b){
    if(s.sugar<c.sugar+6)text+=support(w,a,b)
    text+=button('prepareFlight:'+b.id,'Command '+b.name+(ready?' · choose a queen':' · prepare here'))
  }
  return text
}

export function recoveryHTML(w,n){
  if(n.owner!=='wild'||!n.sim?.over)return ''
  const row=w.ledger?.findLast(r=>r.id===n.id&&r.seed===n.sim.seed&&r.fall)
  if(!row)return ''
  const {reason,sugar,protein}=row.fall
  const summary='<small>RETURN TO '+n.name.toUpperCase()+'</small>'+
    detail((lossReasons.includes(reason)?'Last worker · '+reason+'. ':'')+Number(sugar)+' sugar and '+Number(protein)+' protein remained.')
  if(w.trips.some(t=>['found','kin'].includes(t.kind)&&t.to===n.id))
    return summary+detail('Queen in flight. Check her stores on landing before sending supplies.')
  const bases=w.nodes.filter(b=>b.owner==='us'&&adjacent(b.id,n.id))
  const local=bases.find(b=>b===site(w))
  if(local&&!blocked(w,n))return summary
  if(!bases.length)return summary+detail('Recover a neighboring nest first.')
  const options=local?[local,...bases.filter(b=>b!==local)]:bases
  return summary+options.map(b=>staging(w,n,b)).join('<hr>')
}
