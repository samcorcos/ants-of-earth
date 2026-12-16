// A queen carries the current garden at departure. This is passed along
// independently of the male she mates with and the genes of their workers.
import {bedClimate,mismatch,plantingCost} from './culture.js'
import {period} from './fungus.js'
import {cuttingStock} from './fungus-path.js'
import {nurses,bedWorkers,awaitingCrop} from './garden-labor.js'

export const starterProgress=.75
const names={mixed:'Mixed',wet:'Wet',dry:'Dry'}
function variety(lineage){
  if(lineage?.species!=='fungus'||!lineage.economy)return
  if(lineage.economy.culture==null&&!Number.isFinite(lineage.economy.garden))return
  const line=lineage.economy.culture??'mixed'
  if(Object.hasOwn(names,line))return line
}
const economy=line=>({culture:line==='mixed'?undefined:line})
const staff=(s,line)=>line!=='mixed'&&mismatch(s,line)?2:1

// Growth assumes continuous work. Do not quote one harvest time if
// an announced weather change alters staffing or speed mid-crop.
export function firstCrop(s,destination,line=variety(s.lineage),weather){
  if(!line)return
  const forecast=event=>{
    const child={habitat:destination,climate:{event},lineage:{economy:economy(line)}}
    return {air:bedClimate(child),need:staff(child,line),seconds:Math.ceil((1-starterProgress)*period(child))}
  }
  const c={line,name:names[line],...forecast(weather?.event)}
  if(weather?.in){
    const next=forecast(weather.next)
    if(next.air!==c.air)c.change={...next,in:weather.in,starts:!!weather.next,event:weather.next||weather.event}
  }
  return c
}
const team=need=>need===2?'two Nurses':'one Nurse'
const shifting=c=>c.change&&c.change.in<=c.seconds&&(c.change.need!==c.need||c.change.seconds!==c.seconds)
function timing(c){
  if(!shifting(c))return c.seconds+'s with '+team(c.need)+' inside'
  const next=c.change.need!==c.need?team(c.change.need):c.change.seconds<c.seconds?'faster growth':'slower growth'
  return team(c.need)+' at landing, then '+next+' after '+c.change.in+'s'
}
function conditions(c,ready){
  const d=c.change
  if(!d)return 'Weather can change this.'
  const time=d.in<90?d.in+'s':Math.round(d.in/60)+' min'
  const when=ready?' about '+time+' after landing':' in about '+time
  return (d.event==='drought'?'Drought':'Rain')+(d.starts?' starts':' ends')+when+'. The chamber turns '+d.air+'.'+
    (ready?'':' Check again before takeoff.')
}
export function starterArrival(s,weather){
  const c=firstCrop(s,s.habitat,undefined,weather||s.climate)
  if(c&&shifting(c))return '. Starter garden · '+timing(c)+'.'
  return c?.need===2?'. Two Nurses needed here. The first tends moisture.':'. Assign a Nurse to finish the first crop.'
}
const leaves=n=>n===1?'1 leaf':n+' leaves'
const missing=n=>n===1?'1 more leaf':n+' more leaves'
export function cuttingNote(s,destination,weather){
  const c=firstCrop(s,destination,undefined,weather)
  if(!c)return ''
  return ' '+c.name+' fungus · '+team(c.need)+' to grow food in a '+c.air+' chamber.'+
    (c.change?' '+conditions(c,true):'')
}

function parentCrop(s,line,current=false){
  const e=s.lineage.economy
  const need=staff(s,line)
  const growers=Math.min(1+Math.floor(s.rooms/2),bedWorkers(s)+1-need)
  if(current&&e.deep)return 'A harvest from the deep bed counts.'
  if(growers<1&&bedWorkers(s)>nurses(s))return 'Assign a Nurse to help the General inside.'
  if(growers<1)return 'Growth needs '+team(need)+' inside here.'
  const t=period({...s,lineage:{economy:economy(line)}})*(current?1-e.progress:1)/growers
  return 'About '+Math.ceil(t-1e-8)+'s here at current staffing with a leaf.'
}

export function cuttingHTML(s,destination,ready=true,weather){
  // The flight may be locked for a long time. Show what today's
  // chamber needs, with the regional warning on the current clock.
  const sky=weather&&!ready?{event:weather.event}:weather
  const c=firstCrop(s,destination,undefined,sky)
  if(!c)return ''
  const e=s.lineage.economy
  if(!ready&&!e.harvest&&!e.culture&&!awaitingCrop(s))return ''
  const lead=ready?'':'<p>Plan a cutting while you wait to fly. The site stays open to other queens.</p>'
  const risk=c.need===2?'<p class="alarm">The first Nurse tends moisture. A lone worker cannot finish in these conditions. Bring help or change the variety.</p>':''
  const cost=plantingCost(s),left=e.garden-cost
  const reserve=cuttingStock(s)==='pending'?2:0
  const gather=(have,need=4)=>have<need+reserve?' Gather '+missing(need+reserve-have)+
    (reserve?' for both plans.':need===3?' for the starter.':' for the crop and starter.'):''
  const note=reserve?'<p>Living cuttings can set aside two loose leaves after harvest. Keep three more for the flight.</p>':''
  const wait=awaitingCrop(s)?'<p class="alarm">'+(ready?'Regular flight available now. ':'')+'A starter needs one harvest here first. '+
    parentCrop(s,c.line,true)+gather(e.garden,e.deep?3:4)+'</p>':''
  const blocked=e.deep?'Finish the deep bed before replanting.':!e.harvest&&!e.culture&&!awaitingCrop(s)?'Harvest the first crop to unlock replanting.':''
  const why=blocked||(left<0?'Gather '+missing(-left)+' to replant.':
    'Replanting restarts growth here. '+leaves(left)+' left afterward.'+
    (gather(left)||(!nurses(s)?' Assign a Nurse here before sending a starter.':'')))
  const alternatives=Object.keys(names).filter(line=>line!==c.line).map(line=>{
    const option=firstCrop(s,destination,line,sky)
    return '<p><b>'+option.name+'</b> · Starter crop · '+timing(option)+'. '+parentCrop(s,line)+'</p>'+
      (blocked?'':'<button data-act="lineage:bed-line-'+line+'"'+(left<0?' disabled':'')+'>Replant parent with '+option.name+' · '+leaves(cost)+'</button>')
  }).join('')
  const when=weather?(ready?'Leaving now, expect ':'At present, expect '):'In usual conditions, expect '
  const outlook=sky===weather?c:firstCrop(s,destination,c.line,weather)
  return lead+'<p>Every queen takes <strong>'+c.name+' fungus</strong>, whatever her mate. '+
    when+team(c.need)+' for growth in a '+c.air+' chamber. '+conditions(outlook,ready)+'</p>'+risk+note+wait+
    '<details><summary>Compare garden varieties · '+leaves(e.garden)+' here</summary><p>Current starter · '+timing(c)+'. '+why+
    ' A new variety must produce one crop before packing a starter. '+
    (ready?'Regular queens can leave immediately.':'Regular queens can carry a cutting without waiting for that crop.')+
    ' A flight already underway keeps its cutting.</p>'+alternatives+'</details>'
}

export function starterHTML(s,destination,weather){
  const c=firstCrop(s,destination,undefined,weather)
  if(!c)return ''
  const bank=cuttingStock(s)==='banked'?' The starter saved for Living cuttings stays here.':''
  return '<p>A regular flight needs new leaves after landing. Spend three loose leaves here for a starter 75% grown.'+bank+' '+c.name+
    ' fungus · '+(shifting(c)?'':'first crop in about ')+timing(c)+'.</p>'
}

// Ledger records preserve the culture on landing. Some early histories
// have no surviving economy. A synthetic home record is written on loss,
// so its last variety cannot be treated as a founding cutting.
export function gardenTrace(row){
  if(row.lineage.species!=='fungus')return ''
  const founder=row.born>0&&variety(row.founded)
  const current=variety(row.lineage)
  const origin=founder?'Queen carried '+names[founder]+' fungus. ':row.parent&&row.id!=='home'?'Founding variety unknown. ':''
  const now=!row.archive&&current?(row.lost?'Last garden':'Current garden')+' · '+names[current]+'.':''
  return origin||now?'<p>'+origin+now+' Garden cuttings travel separately from ant genes.</p>':''
}
