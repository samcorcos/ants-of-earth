import {nurses} from './culture.js'

export const paths=[
  {id:'terrace',title:'White terraces',ending:'garden',
   goal:'Finish an untrimmed deep bed at Oak Hollow (any nest if Oak falls). Harvest a deep crop with two Nurses in a second nest. Training composts excess growth above 12 protein.',
   reward:'A weeding partner halves mold growth. Two Nurses save one leaf when replanting or clearing a spore shower.'},
  {id:'cuttings',title:'Living cuttings',ending:'graft',
   goal:'At Oak and another nest (any two if Oak falls), guide one worker to two fruits. Grow a fresh crop with two spare leaves. Switching discards starters. Training composts excess growth above 12 protein.',
   reward:'Auto banks two leaves in a living starter. A cutting then costs two more leaves.'}
]
const line=s=>s.lineage.economy
const local=n=>n.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='fungus'
const trained=(s,id)=>s.pathId===id&&s.pathEarned

// Work done under an earlier choice does not transfer to a new attempt.
// Never roll back food, spent substrate or harvests that already took place.
const current=s=>line(s).trainingStarted===s.pathStarted
function training(s){
  const e=line(s)
  if(!current(s)){
    e.trainingStarted=s.pathStarted
    delete e.clippings
    delete e.starter
    delete e.terrace
    delete e.intact
  }
  return e
}

// Leaves feed a sliver of an existing cultivar. The carrier demonstrates
// collection from two different plants, then a Nurse divides the garden.
export function pathDelivery(s,l,trip,a){
  if(s.pathId!=='cuttings'||l.species!=='fungus'||!a||a.rival||a.visiting||trip.kind!=='sugar')return
  const e=training(s),f=s.foods[trip.source]
  if(!f||f.kind!=='sugar'||f.name==='Honeydew'||e.starter||e.clippings?.ready)return
  if(!s.pathEarned&&(a.id!==s.player||a.auto))return
  const prev=a.firstLeaf
  if(!prev||prev.started!==s.pathStarted||prev.seed!==s.seed||prev.habitat!==s.habitat){
    a.firstLeaf={started:s.pathStarted,seed:s.seed,habitat:s.habitat,id:trip.source}
    e.clippings={worker:a.id,number:a.number,source:trip.source}
  }else if(prev.id!==trip.source){
    e.clippings={worker:a.id,number:a.number,source:prev.id,ready:true,harvest:e.harvest}
    delete a.firstLeaf
  }
}

// Fresh fungal food does not keep indefinitely. Retire the spent substrate
// of an excess harvest, never subtract pantry reserves or imported prey.
export function fungalFood(s,amount){
  if(s.pathId!=='cuttings'&&s.pathId!=='terrace')return amount
  const food=Math.min(amount,Math.max(0,12-s.protein)),e=line(s)
  if(food<amount)e.compost=(e.compost||0)+amount-food
  return food
}
export function terraceRate(s,staff){
  return trained(s,'terrace')&&staff>=2 ? .5 : 1
}
export function showerLoss(s){
  return trained(s,'terrace')&&nurses(s)>=2?1:2
}
// Living cuttings and a queen's starter garden draw on the same loose
// leaves. A clipping set aside for the finale cannot fund a flight.
export function cuttingStock(s){
  if(s.pathId!=='cuttings'||!current(s))return
  const e=line(s)
  if(e.starter)return 'banked'
  if(e.clippings?.ready)return 'pending'
}
export function cuttingLeaves(s){
  return trained(s,'cuttings')&&cuttingStock(s)==='banked'?2:4
}

// Called only when a deep crop actually matures, never by a forecast.
export function deepCrop(s,b){
  if(s.pathId!=='terrace'||s.pathEarned)return
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting&&a.inside&&a.auto&&!a.haul&&a.role==='nurse')
  const e=training(s)
  if(crew.length>=2)e.terrace=crew.slice(0,2).map(a=>a.number)
  if(b.crops===1)b.trainingStarted=s.pathStarted
  if(b.crops===3&&!b.trimmed&&crew.length&&b.trainingStarted===s.pathStarted)e.intact=true
}

function startCutting(s){
  const e=line(s)
  if(!e.clippings?.ready||e.starter||e.garden<2||e.clippings.harvest>=e.harvest)return
  const nurse=s.ants.find(a=>!a.rival&&!a.visiting&&a.inside&&a.auto&&!a.haul&&a.role==='nurse')
  if(!nurse)return
  e.garden-=2
  e.starter={carrier:e.clippings.number,nurse:nurse.number}
  delete e.clippings
}

function proof(living,id){
  const oak=living.find(n=>n.id==='home')
  const intact=n=>current(n.sim)&&line(n.sim)[id==='terrace'?'intact':'starter']
  const paired=n=>current(n.sim)&&line(n.sim)[id==='terrace'?'terrace':'starter']
  const starts=oak?[oak]:living
  for(const first of starts){
    if(!intact(first))continue
    const second=living.find(n=>n!==first&&paired(n))
    if(second)return {first,second}
  }
  return {first:starts.find(intact),needed:oak}
}

export function stepPath(w,p){
  if(w.species!=='fungus')return
  const living=w.nodes.filter(local)
  for(const n of living){
    training(n.sim)
    if(p.id==='cuttings')startCutting(n.sim)
  }
  if(p.completed!=null)return
  const {first,second}=proof(living,p.id)
  if(!second)return
  p.completed=w.time
  const e=line(second.sim)
  p.story=p.id==='terrace'?first.name+' harvested an intact bed. Nurses '+e.terrace.join(' and ')+' tended a crop at '+second.name+'.':
    'Worker '+e.starter.carrier+' and Nurse '+e.starter.nurse+' preserved a living starter at '+second.name+'.'
}

export function describePath(w,p){
  const living=w.nodes.filter(local)
  const here=living.find(n=>n.id===w.active)
  const {first,needed}=proof(living,p.id)
  const next=p.completed!=null?here:first?here&&here!==first?here:living.find(n=>n!==first):needed||here||living[0]
  if(!next)return 'Establish another garden in the Atlas.'
  const s=next.sim,e=line(s),c=current(s)&&e.clippings
  const at=next.name+' · '
  if(p.completed!=null)return (p.story?p.story+' ':'')+at+(p.id==='terrace'?
    nurses(s)>=2?'Weeding pair on duty':'Assign two Nurses to weed':
    e.starter?'Worker '+e.starter.carrier+' supplied a starter':c?.ready?'Grow a fresh crop with two leaves to spare':'Auto can gather two clippings')+
    ' · '+(e.compost||0)+' excess protein composted'
  if(p.id==='terrace'){
    const count=nurses(s)
    const incomplete=e.deep&&(e.deep.trimmed||e.deep.crops&&e.deep.trainingStarted!==s.pathStarted)
    const target=e.deep?incomplete&&!first?'Try a fresh, untrimmed bed next':e.deep.crops+'/3 deep crops':
      e.garden>=3?'Plant a deep bed in Lineage':'Bring fruit · '+e.garden+'/3 leaves'
    return at+target+' · '+count+'/2 Nurses inside. '+(first?'Harvest a crop together.':'Finish all three crops.')
  }
  if(c?.ready){
    if(!nurses(s))return at+'Send a Nurse underground.'
    if(e.garden<2||e.garden<3&&!e.deep&&c.harvest===e.harvest)return at+'Bring fruit for a crop and two spare leaves.'
    return at+'Wait for a fresh crop.'
  }
  if(c&&s.ants.some(a=>!a.rival&&a.id===c.worker))return at+'Guide Worker '+c.number+' to a different fruit than '+s.foods[c.source].name+' #'+(c.source+1)+'. Follow a sweet scent.'
  return at+'Click a fruit. Bring two different fruits home with the same worker.'
}

export function compostHTML(s){
  if(!['terrace','cuttings'].includes(s.pathId))return ''
  const e=line(s)
  return '<p>Fungal crops fill stores up to 12 protein. Workers clear excess growth as spent substrate into a separate compost heap. Choose Adult crop for sugar. Composted here · '+(e.compost||0)+' protein.</p>'+
    (cuttingStock(s)==='banked'?'<p>Worker '+e.starter.carrier+' brought fresh clippings. Nurse '+e.starter.nurse+' divided this garden. One living starter is ready for a cutting.</p>':'')
}
