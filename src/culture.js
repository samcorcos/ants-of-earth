// Fictional garden varieties, carried by founding queens independently of ant genes.
import {nurses,bedWorkers,awaitingCrop} from './garden-labor.js'
export {nurses}
export function bedClimate(s){
  if(s.climate?.event==='rain')return 'wet'
  if(s.climate?.event==='drought')return 'dry'
  if(s.mode==='natoma'||['creek','forest','coast'].includes(s.habitat))return 'wet'
  if(['house','desert'].includes(s.habitat))return 'dry'
  return 'mild'
}
const label={dry:'Dry',wet:'Wet',mixed:'Mixed'}
const economy=s=>s.lineage.economy
export function mismatch(s,line=economy(s).culture){
  const air=bedClimate(s)
  return Boolean(line&&air!=='mild'&&line!==air)
}
export function growers(s,staff){
  return Math.max(0,staff-(mismatch(s)?1:0))
}
// Trained pairs salvage clean plant fragments when transferring the crop.
// A helper who is only covering one feeding shift has not been trained.
export function plantingCost(s){
  return s.pathId==='terrace'&&s.pathEarned&&nurses(s)>=2?1:2
}
const costText=s=>plantingCost(s)===1?'1 leaf':'2 leaves'
const missing=s=>plantingCost(s)===1?'Need one loose leaf':'Need two loose leaves'
export function cultivate(s,type){
  const e=economy(s)
  if(!['dry','wet','mixed'].includes(type))return 'Unknown crop'
  if(e.deep)return 'Finish this bed first'
  if(type===(e.culture||'mixed'))return 'Already growing'
  if(e.garden<plantingCost(s))return missing(s)
  e.garden-=plantingCost(s)
  e.progress=0
  e.planting=(e.planting||0)+1
  e.harvestAtPlanting=e.harvest
  if(type==='mixed')delete e.culture
  else e.culture=type
  return 'Bed replanted'
}

// A founding worker cannot recruit a sister from an empty roster.
export function moistureAdvice(s,crew=bedWorkers(s)){
  const residents=s.ants.filter(a=>!a.rival&&!a.visiting)
  if(residents.length===1){
    const job=residents[0].role==='nurse'?'Assign a second Nurse':'Assign two Nurses'
    const help=s.incoming?'A worker is already on the way':
      (s.rooms?'Move':'Dig a chamber, then move')+' a Nurse here from a neighboring nest in the Atlas'
    return job+' when a sister '+(s.brood?.length?'emerges':'arrives')+
      '. While alone, this worker can forage as a General. '+help
  }
  return 'Assign '+(crew===1?nurses(s)?'a second Nurse':'a Nurse to help the General':'two Nurses')+
    ' in Workers and wait for both to come inside'
}

export function cultureHTML(s){
  const e=economy(s),line=e.culture||'mixed'
  if(!e.culture&&!e.harvest&&!awaitingCrop(s))return ''
  const crew=bedWorkers(s)
  const action=mismatch(s)?'One worker must '+(line==='wet'?'keep the bed moist':'air the bed')+'. '+
    (crew<2?'<strong>Growth stopped. '+moistureAdvice(s,crew)+'.</strong>':''):''
  const options=Object.keys(label).filter(t=>t!==line).map(t=>
    '<button data-act="lineage:bed-line-'+t+'"'+(e.deep||e.garden<plantingCost(s)?' disabled':'')+'>Plant '+label[t]+' · '+costText(s)+'</button>').join('')
  return (action?'<p>'+action+'</p>':'')+
    (awaitingCrop(s)?'<p>Harvest once from the new garden before packing a starter. Regular queens can carry this variety now.</p>':'')+
    '<details><summary>'+label[line]+' garden · '+bedClimate(s)+' chamber · change crop</summary>'+
    '<p>Leafcutter queens carry a bit of their mother’s fungus when they leave. Daughters inherit this garden variety.</p>'+
    '<p>Dry and Wet crops grow twice as fast in matching chambers. In the opposite climate, one worker tends moisture full time. Mixed grows at the normal rate everywhere.</p>'+
    '<p>Replanting restarts this crop. Finish any deep bed first. The new variety needs one harvest before a starter flight.</p>'+options+'</details>'
}

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='fungus'
const site=(w,id)=>w.nodes.find(n=>n.id===id)
export function bloomPair(w){
  const first=(ids,air)=>ids.map(id=>site(w,id)).find(n=>live(n)&&bedClimate(n.sim)===air)
  return [first(['desert','house'],'dry'),first(['forest','coast','creek'],'wet')].filter(Boolean)
}
function obstacle(pair,line){
  if(pair.length<2)return 'Hold a dry nest and a wet nest'
  for(const n of pair){
    const e=economy(n.sim)
    if(e.deep)return 'Finish the deep bed at '+n.name
    if(e.culture!==line&&e.garden<plantingCost(n.sim))return missing(n.sim)+' at '+n.name
  }
}

export function plantBloom(w,line){
  const pair=bloomPair(w),problem=obstacle(pair,line)
  if(problem)return problem
  const beds=pair.map(n=>{
    const e=economy(n.sim)
    if(e.culture!==line)cultivate(n.sim,line)
    return {id:n.id,seed:n.sim.seed,planting:e.planting||0,harvest:e.harvest}
  })
  return {line,beds}
}

export function bloomStatus(w){
  const {line,beds}=w.finale.bloom
  const rows=[]
  for(const b of beds){
    const n=site(w,b.id)
    if(!live(n)||n.sim.seed!==b.seed)return {lost:'A founding garden was lost'}
    const e=economy(n.sim)
    if(e.culture!==line||(e.planting||0)!==b.planting)return {lost:'The garden at '+n.name+' was replanted'}
    rows.push({n,done:e.harvest>b.harvest})
  }
  return {rows,ready:rows.every(r=>r.done)}
}

function staffing(n,line){
  const s=n.sim,needs=mismatch(s,line)?2:1
  const crew=bedWorkers(s),helpers=crew-nurses(s)
  const status=crew<needs?helpers?'Needs another worker':'Needs '+needs+(needs===1?' Nurse':' Nurses'):
    !economy(s).garden&&!economy(s).deep?'Bring fruit':'Ready'
  const text=status+' · '+crew+' inside'+(helpers?' including '+helpers+' on emergency duty':'')
  return status==='Ready'?text:'<b style="color:#ffb588">'+text+'</b>'
}
function ledger(w,n,detail){
  const local=w.active===n.id
  return '<div><span>'+n.name+' · '+economy(n.sim).garden+' leaves<small>'+detail+'</small></span>'+
    '<button data-act="'+(local?'workers':'visit:'+n.id)+'">'+(local?'Workers':'Visit')+'</button></div>'
}
export function bloomChoice(w){
  const pair=bloomPair(w)
  if(pair.length<2)return '<p>Hold Mojave Wash or Pantry Lane and one wet nest at Sierra Grove, Monterey Dunes or Willow Creek.</p>'
  return '<p>Harvest the same fungus in both chambers within 120s. One Nurse tends moisture full time in the opposite climate. A matching crop grows twice as fast with one Nurse.</p>'+
    '<div class="ending-ledger">'+pair.map(n=>ledger(w,n,bedClimate(n.sim)+' · '+nurses(n.sim)+(nurses(n.sim)===1?' Nurse':' Nurses')+' inside · '+label[economy(n.sim).culture||'mixed']+' garden · replant '+costText(n.sim))).join('')+'</div>'+
    '<p>Changing the crop resets growth. Two trained Nurses save one leaf when replanting. Both gardens keep the chosen variety even on failure. Win four protein per nest.</p>'+
    ['dry','wet'].map((line,i)=>{
      const problem=obstacle(pair,line)
      return '<button class="primary" style="margin-bottom:6px" data-act="ending:garden'+(i?'-wet':'')+'"'+(problem?' disabled':'')+'>'+
        'Start '+label[line]+' · two Nurses at '+pair[1-i].name+'</button>'+(problem?'<p>'+problem+'</p>':'')
    }).join('')
}
export function bloomBoard(w){
  const {rows,lost}=bloomStatus(w)
  if(lost)return '<p>'+lost+'</p>'
  return '<b>'+label[w.finale.bloom.line]+' variety · one crop at each nest</b>'+
    '<div class="ending-ledger">'+rows.map(({n,done})=>ledger(w,n,done?'Harvested':staffing(n,w.finale.bloom.line)+' · '+Math.floor((economy(n.sim).deep||economy(n.sim)).progress*100)+'% grown')).join('')+'</div>'+
    '<p>In the opposite climate the first Nurse tends moisture. Assign another in Workers to grow food. Fruit brings leaves. Changing either variety ends this trial.</p>'
}
