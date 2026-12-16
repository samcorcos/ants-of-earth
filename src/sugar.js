import {relayPicker} from './relay-duty.js'
import {pantryTime,heatPlan,sugarPerLoad,lowSugarTime} from './economy.js'
import {shaftCost} from './entrances.js'

// A receipt for observed expenses, never a balance inferred from stock.
// A shipment, theft or simultaneous pickup can hide a charge in the net change.
const recent=new WeakMap()
const costs={upkeep:1,chamber:1,shaft:shaftCost,egg:1}

export function spentSugar(s,kind){
  let entries=recent.get(s)
  if(!entries)recent.set(s,entries=[])
  while(entries.length&&entries[0].at<=s.time-60)entries.shift()
  entries.push({at:s.time,kind})
}

function receipt(s,seconds){
  const entries=recent.get(s)
  if(!entries||entries.at(-1).at<=s.time-seconds)return
  const total={upkeep:0,chamber:0,shaft:0,egg:0}
  for(const {at,kind} of entries)if(at>s.time-seconds)total[kind]+=costs[kind]
  return total
}

export function sugarLabel(s){
  if(s.history?.holding){
    const n=s.ants.filter(a=>!a.rival&&!a.visiting).length
    if(heatPlan(s,n).canSave)return 'SUGAR<span class="sugar-cost" title="Digging risks your reserve. Check the pantry.">Keep 3 for heat</span>'
  }
  const bill=receipt(s,12)
  // Avoid a permanent stream of routine charges after the colony grows.
  if(!bill||(!bill.chamber&&!bill.shaft&&!bill.egg&&s.issued>3))return 'SUGAR'
  const work=bill.chamber+bill.shaft
  // Keep a mixed receipt within one HUD line. The pantry itemizes it.
  const egg=bill.egg===1?'Egg':'Eggs'
  const other=bill.upkeep&&work?'more':bill.upkeep?'food':work?'dig':''
  const text=bill.egg?egg+(other?' + '+other:'')+' −'+(bill.egg+bill.upkeep+work):
    [bill.upkeep&&'Food −'+bill.upkeep,work&&'Dig −'+work].filter(Boolean).join(' · ')
  return 'SUGAR<span class="sugar-cost">'+text+'</span>'
}

function workCost(s,crew){
  const planned=kind=>crew.some(a=>a.task===kind||a.job===kind&&['home','tunnel'].includes(a.task)||
    a.afterDrop?.type===kind||a.nextJob===kind)
  return Number(s.rooms<4&&planned('dig'))+(!s.shaft&&planned('shaft')?shaftCost:0)
}

function outlook(s,crew){
  const n=crew.length
  const cost=workCost(s,crew)
  const free={...s,sugar:s.sugar-cost}
  const delivery=crew.some(a=>a.load==='sugar'&&!relayPicker(s,a))
    ?'Bring the sugar load home.':'Bring home fruit for '+sugarPerLoad+' sugar.'
  const sprouts=s.lineage?.economy.tray?.ripe
  if(!s.sugar&&!sprouts)return 'The pantry is empty. '+delivery
  const next=pantryTime({...s,sugar:1},n)
  const meal=sprouts?'Ripe sprouts feed workers first. ':'Workers use 1 sugar '+(next?'in about '+next+'s':'now')+'. '
  const build=cost?'Digging will need '+cost+' on completion. ':''
  if(s.history?.holding){
    const {loads,canSave}=heatPlan(s,n)
    const action=canSave?' Esc then Z stops your dig.':loads?
      ' Aim for '+loads+' fruit '+(loads===1?'load':'loads')+' by cooling.':''
    return meal+build+'Keep 3 through the heat.'+action
  }
  if(sprouts)return meal+build
  if(free.sugar<=0)return meal+build+'Workers need that sugar. '+delivery
  if(pantryTime(free,n)<=lowSugarTime||free.sugar===1)return meal+build+delivery
  return meal+build
}

export function sugarHTML(s){
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  if(!crew.length)return ''
  const bill=receipt(s,60)
  const lines=bill&&[bill.upkeep&&'worker meals −'+bill.upkeep,bill.chamber&&'digging −'+bill.chamber,
    bill.shaft&&'shaft −'+bill.shaft,
    bill.egg&&(bill.egg===1?'extra egg':'extra eggs')+' −'+bill.egg].filter(Boolean).join(' · ')
  return '<div class="sugar-outlook">'+(lines?'<strong>Recent sugar use · '+lines+'</strong>':'')+
    outlook(s,crew).trim()+'</div>'
}
