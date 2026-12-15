import {site,ours,workers,blocked,adjacent,cost} from './campaign.js'
import {branches,emergence} from './adaptation.js'
import {species} from './lineage.js'
import {portStep} from './pacific.js'
import {icon} from './icons.js'

// Missions can be banked in any order. Lines show the connections between
// habitats and the work they support. Only an explicit visit changes the active nest.
function network(w){
  const a=site(w),own=ours(w)
  const flight=w.nodes.find(n=>!blocked(w,n))||w.nodes.find(n=>n.owner==='wild'&&adjacent(a.id,n.id))||site(w,'garden')
  const far=w.nodes.filter(n=>n.index>=4)
  const settled=n=>n.owner==='us'&&n.sim?.ecology?.success
  const region=far.find(n=>n.owner==='us'&&!settled(n))||far.find(n=>!settled(n))||far[0]
  const climate=branches(w)
  const wet=climate.some(b=>b.side==='wet'&&b.ready)
  const dry=climate.some(b=>b.side==='dry'&&b.ready)
  const raised=climate.some(b=>b.ready&&b.family)
  // Favor a branch that can act now. Kin count toward the goal but
  // remain independent, so never promise access to their breeding orders.
  const candidates=climate.filter(b=>b.ready&&site(w,b.id).owner==='us')
  const readyForSelection=b=>{
    const s=site(w,b.id).sim
    if(s.lineage.history?.at(-1)?.breeding||s.lineage.replacements)return 3
    if(b.workers>=6&&s.sugar>=4&&s.protein)return 2
    if((s.stats.fed-(s.replacedAt||0))>=10&&s.sugar>=10&&s.protein>=3)return 1
    return 0
  }
  const daughter=!w.achieved.adapt&&wet&&dry&&!raised&&
    candidates.sort((a,b)=>readyForSelection(b)-readyForSelection(a))[0]
  const incomplete=climate.find(b=>!b.ready&&(b.side==='wet'?!wet:!dry))
  const adapt=site(w,daughter?.id||incomplete?.id||(!wet?'garden':'house'))
  const next=own.find(n=>n!==a&&adjacent(a.id,n.id))||flight
  const run=(id,label,info,glyph,action,hint)=>({id,label,info,glyph,action,hint})
  const habitat=id=>{
    const n=site(w,id)
    return run(id,n.name,{wild:'Open ground',us:n.sim?.ecology?.success?'Mastered':'Habitat orders',kin:'Independent kin',red:'Red territory'}[n.owner],
      {garden:'scent',house:'home',creek:'sugar'}[id],'site:'+id,'Open '+n.name)
  }
  return [
    run('opening','Grow the nest',Math.max(...own.map(n=>workers(n.sim)),0)+' / 6 workers','workers','stores','Review brood'),
    run('flight','Found a nest',own.length+' / 2 nests','exit','site:'+flight.id,'Scout '+flight.name),
    habitat('garden'),habitat('house'),habitat('creek'),
    run('regions','Distant regions',far.filter(settled).length+' / 2 mastered','map','site:'+region.id,'Open '+region.name),
    run('adapt','Wet + dry',(wet?'✓ ':'')+'Wet  ·  '+(dry?'✓ ':'')+'Dry  ·  '+(raised?'✓ ':'')+'Birth','brood',
        daughter?'familyVisit:'+adapt.id:'site:'+adapt.id,
        daughter?'Lineage · '+adapt.name:'Open '+adapt.name),
    run('network','Connect nests',(w.deliveries||0)+'/3 loads · '+(w.routes?.length||0)+'/2 routes','move','site:'+next.id,'Review supplies')
  ]
}

export function adaptationResult(w){
  const proof=w.adaptationRecord?.branches
  if(!proof?.length)return 'Selection recorded.'
  return 'Selection recorded. '+proof.map(b=>b.name+' · '+b.side+' · '+Math.abs(b.upkeep)+'% lower climate upkeep'+
    (b.family?' · '+emergence(b.family):'')).join('<br>')
}

const begin={
  trail:['orders','Mark trails'],guard:['workers','Assign guards'],
  seed:['workers','Choose carriers'],fungus:['lineages','Tend fungus']
}
export function trainingAction(w){
  if(w.path?.id==='stem')return ['site:garden','Open Rose Garden']
  if(w.path?.id==='keepers')return ['lineages','Open damp shelf']
  return begin[w.species]
}
export function missionTree(w,goals,training,history){
  const nodes=network(w),finished=goals.filter(([id])=>w.achieved[id]).length
  const next=goals.find(([id])=>!w.achieved[id])
  const isNext=id=>next?.[0]===id
  const label=species.find(x=>x.id===w.species).name
  function milestone({id,label,info,glyph,action,hint}){
    const complete=w.achieved[id]
    return '<button class="m-stop '+id+(complete?' earned':isNext(id)?' upcoming':'')+'" data-act="'+action+'" title="'+hint+'">'+
      icon(glyph)+'<span><b>'+label+'</b><span>'+(complete?'✓ Complete':info)+'</span></span></button>'
  }
  const family=nodes.find(x=>x.action.startsWith('familyVisit:'))
  const daughter=family&&site(w,family.action.split(':')[1])
  const visit=daughter&&daughter.id!==w.active
  const ready=daughter&&(daughter.sim.lineage.replacements||daughter.sim.lineage.history?.at(-1)?.breeding)
  const focus=daughter?
    '<div class="m-select"><span class="detail">'+(ready?'Let a worker of the current queen emerge. Dig if the nursery is full.':'Select a local queen or apply a projection, then raise a new worker.')+
    (visit?' Your current worker returns to Auto.':'')+'</span><button data-act="'+family.action+'">'+(visit?'Visit ':'')+daughter.name+' · Lineage →</button></div>':''
  const primary=nodes.find(x=>isNext(x.id))
  const [action,text]=primary?[primary.action,primary.hint]:trainingAction(w)
  const coast=site(w,'coast')
  const step=isNext('regions')&&coast&&portStep(w,cost(coast))
  const opportunity=step?'<div class="m-select"><span class="detail">Master any two. A living, mastered port at Monterey unlocks the Pacific watch after victory. '+step+'</span>'+
    (primary.action==='site:coast'?'':'<button data-act="site:coast">Open Monterey Dunes →</button>')+'</div>':''
  const legacy=goals.find(([id])=>id==='legacy')
  const guide=legacy?'<div class="m-legacy"><small>STANDARD GOAL'+(w.achieved.legacy?' · ✓ COMPLETE':'')+'</small><b>'+legacy[1]+'</b></div>':''
  return '<section class="mission-tree">'+
    '<div class="m-network"><small>'+label.toUpperCase()+' · '+finished+' / '+goals.length+' COMPLETE</small>'+
      '<div class="m-flow"><svg class="m-links" viewBox="0 0 360 336" preserveAspectRatio="none" aria-hidden="true">'+
      '<path d="M80 26H280V60H80V100M280 60V100M80 100V146Q80 166 100 166H260Q280 166 280 146V100M180 166V214Q180 226 165 226H80V260M180 214Q180 226 195 226H280V260M80 260V307H280V260"/>'+
      '</svg>'+nodes.map(milestone).join('')+'</div>'+
      (family&&primary===family?'':'<div class="m-next"><span><small>NEXT STEP</small><b>'+(next?.[1]||'Review the Atlas')+'</b></span>'+
      '<button class="primary" data-act="'+action+'">'+text+' →</button></div>')+
      (opportunity+focus||'<span class="detail">Select a goal to open its controls. Progress counts in any order.</span>')+'</div>'+
    '<div class="m-fork">'+guide+training+'</div></section>'+
    '<details class="m-history"><summary>All nine chapters · goals and progress</summary>'+history+'</details>'
}
