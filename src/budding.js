import {onRelay,relayRelease} from './relay-duty.js'
import {releaseShift} from './opening.js'
import {worker} from './sim.js'
import {starterHTML,starterProgress,starterArrival} from './cultivar.js'
import {nurses} from './culture.js'
import {founders} from './lineage.js'
import {awaitingCrop} from './garden-labor.js'

// The regular atlas rules still check the route, provisions and queen.
// Both additional options use the Valley foragers mating pool.
function sisters(s){
  // A generalist can forage and feed the brood even if the other worker is
  // a specialist. Never pull a worker off a loaded trip or a field party.
  return s.ants.filter(a=>!a.rival&&a.id!==s.player&&a.auto&&!a.haul&&!a.load&&!a.errand&&!onRelay(s,a)&&
    a.health>=.8&&a.cooldown<=s.time&&a.task==='idle'&&
    (a.inside||Math.hypot(a.x-s.home.x,a.y-s.home.y)<75)&&
    !s.group?.members.some(m=>m.id===a.id))
    .sort((a,b)=>Number(b.role==='general')-Number(a.role==='general'))
    .slice(0,2)
}

export function departureBlock(s){
  if(s.lineage?.species==='guard'){
    const team=sisters(s)
    if(team.length<2)return 'Need two healthy, idle sisters on Auto at home. Your selected worker stays.'
    if(team[0].role!=='general')return 'Set one idle sister to General so she can forage and feed brood.'
    return ''
  }
  if(s.lineage?.species==='fungus'){
    if(awaitingCrop(s))return 'Harvest once from this variety before packing a starter.'
    if(s.lineage.economy.garden<3)return 'Bring home fruit to collect three leaves.'
    if(!nurses(s))
      return 'Staff the garden with a Nurse underground.'
    return ''
  }
  return 'This species uses a regular founding flight.'
}

export function specialHTML(s,destination,seconds,weather){
  if(!['guard','fungus'].includes(s.lineage?.species))return ''
  const reason=departureBlock(s)
  const wood=s.lineage.species==='guard'
  const detail=
    'Regular flights simplify wood ant founding. In a bud the queen walks with two sisters · '+(seconds?seconds+15+'s':'15s longer')+'. '+
    (destination==='garden'?'One can protect aphids while the other forages. ':'')+
    'Both can return if beaten to the site. 4/4 places filled. Dig for the first egg.'
  const preview=wood&&!reason?'Workers '+sisters(s).map(a=>a.number).join(' and ')+' depart · '+
    (s.ants.filter(a=>!a.rival).length-2)+' stay':wood?'Send two sisters':'Spend three leaves'
  const duty=wood&&relayRelease(s)
  return '<hr><small>'+(wood?'COLONY BUDDING':'STARTER GARDEN')+'</small>'+
    (wood?'<p class="detail">'+detail+'</p>':starterHTML(s,destination,weather))+(duty?'<p class="detail">'+duty+'</p>':'')+
    '<button data-act="found:3" class="flight" '+(reason?'disabled':'')+'><b>'+preview+
    '</b><span>'+(reason||founders(s,destination)[2].name+' · same sugar and protein cost')+'</span></button>'
}

export function depart(s,name){
  if(departureBlock(s))return null
  if(s.lineage.species==='fungus'){
    s.lineage.economy.garden-=3
    return {kind:'garden',label:'Starter garden',delay:0}
  }
  const party=sisters(s)
  for(const a of party)releaseShift(s,a,'Joined a founding party')
  s.ants=s.ants.filter(a=>!party.includes(a))
  // Reserve the spaces for the return trip until the destination is secure.
  s.outgoing=(s.outgoing||0)+party.length
  const l=s.lineage
  const family={generation:l.generation,climate:l.genes.climate,search:l.search||'classic'}
  return {family,kind:'bud',label:'Colony bud',delay:15,party,origin:name,sourceSeed:s.seed,left:s.time}
}

export function arriveSpecial(a,t,s,weather){
  const b=t.special
  if(!b||b.settled)return ''
  b.settled=true
  if(b.kind==='garden'){
    if(!s)return ' The starter garden was lost.'
    Object.assign(s.lineage.economy,{garden:1,progress:starterProgress})
    return starterArrival(s,weather)
  }
  const home=a.sim?.seed===b.sourceSeed?a.sim:null
  if(home)home.outgoing=Math.max(0,(home.outgoing||0)-b.party.length)
  if(!s){
    if(!home||home.over||!['us','kin'].includes(a.owner))return ' The sisters lost their way home.'
    home.ants.push(...b.party)
    return ' Both sisters returned to '+a.name+'.'
  }
  // Use the normal first worker slot for one migrant. There is no free
  // third worker. IDs and display numbers are local to the receiving nest.
  const slots=[s.ants.find(v=>v.id===s.player),worker(s)]
  b.party.forEach((migrant,i)=>{
    const age=b.left-(migrant.career?.born??b.left)+t.duration
    Object.assign(slots[i],{
      auto:true,role:migrant.role,health:migrant.health,
      origin:migrant.origin||b.origin,originNumber:migrant.originNumber??migrant.number,
      career:{...slots[i].career,...migrant.career,born:s.time-age,frame:migrant.career?.frame,
        inherited:migrant.career?.inherited??b.family,
        homeSeed:migrant.career?.homeSeed??b.sourceSeed,
        originNumber:migrant.career?.originNumber??migrant.originNumber??migrant.number,
        originKey:migrant.career?.originKey??b.sourceSeed+'/'+migrant.id},reason:'Budded from '+b.origin
    })
  })
  return '. Full at 4/4 · dig to let the queen lay.'
}
