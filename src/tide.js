import {beach} from './locality.js'
import {pacificWatch} from './pacific-pace.js'

function second(s,e,ants,delivered,t,{warn,report,replenish,achieve}){
  if(t===0){
    e.harvest=0
    replenish(s.foods[2],8)
    e.secured=false
  }
  pacificWatch(s,e,t)
  if(t>=60&&e.policy&&!e.secured)for(const f of s.foods)if(beach(f))warn(s,f)
  if(t>=90&&!e.secured){
    for(const a of ants)if(!a.inside&&a.load&&beach(a)){
      a.load=null
      a.job='enter'
      a.reason='Returning empty after high tide'
      e.loss++
      report(s,'A wave swept a load off the wrack line','alarm')
    }
  }else{
    const loads=delivered.filter(id=>beach(s.foods[id])).length
    if(loads){
      s.sugar+=loads
      e.harvest+=loads
      if(e.harvest>=2)achieve(s,'Beach harvest secured · one extra sugar per dry load')
    }
  }
}

export default {
  id:'tide',habitat:'coast',applies:s=>s.habitat==='coast',
  title:'Monterey Bay',policies:['Recall at high tide','Forage through tide'],
  phase:(s,t)=>t<60?'Low tide':t<90?'Tide rising':'High tide',
  prepare(s,e){
    e.policy=true
    s.foods[2].name='Stranded beetle'
  },
  second,
  order(s,id,report){
    const e=s.ecology
    if(id!=='wall'||e.secured||s.sugar<3||e.phase==='High tide')return false
    e.secured=true
    s.sugar-=3
    report(s,'Shell breakwater up for one tide · beach loads protected')
    return true
  },
  orders(s,actions,t){
    const e=s.ecology
    actions.push({id:'wall',label:'Breakwater · 3 sugar',disabled:s.sugar<3||e.secured||t>=90})
    return (e.secured?'Shells protect this tide. ':'Carry loads above the seaweed before high tide at 90s. ')+
      'Bank 2 beach loads ('+e.harvest+'/2) for 1 extra sugar each.'+
      (e.secured?'':' Recall diverts new trips inland at 60s.')
  }
}
