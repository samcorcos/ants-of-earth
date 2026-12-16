import {roadReplays,releaseRoadBook} from './road-memory.js'
import {startRoad,closeRoad,roadStatus,roadBoard,roadGoal} from './living-road.js'
import {rescueChoice,selectStore,readyStores,rescueStatus,rescueBoard} from './seed-rescue.js'
import {grainReady,grainCrew} from './grain-window.js'
import {climateSide} from './adaptation.js'
import {cuttingLeaves,showerLoss} from './fungus-path.js'
import {wash,stake,watchStatus,closeWatch,watchOrder,watchChoice,watchBoard} from './mesquite.js'
import {rationStatus,rationOrder,rationBoard,rationChoice} from './storeroom.js'
import {bloomChoice,plantBloom,bloomBoard,bloomStatus} from './culture.js'
import {prepareRelay,hasRegion,relayOptions,relayStatus,relayNote,relayChoice,linkName} from './relay.js'
// The final two minutes use the same clocks and stores as the surrounding
// campaign. Qualifying opens a choice. Neither path is entered automatically.
const chapters={
  trail:[
    {id:'relay',title:'The last crossing',goal:'Bring three sugar convoys home. At each crossing, two nests must each hold five sugar for the next relay.',
      tip:'Send supplies in the Atlas. Allow 25 seconds per leg. Only one convoy can head the same way along each leg at a time. Count arrivals, including relief already on its way.',
      story:'The last carriers crossed before the shade disappeared. A strand of scent now connects the settlements.',
      reward:'Every nest receives six sugar from the returning carriers.'},
    {id:'roads',title:'The living road',goal:'Finish eight marked trips. At least two nests must each finish two. The two richest nests each spend four sugar at the first two crossings.',
      tip:'Set trails in Orders, then focus a productive source. A convoy cannot replace a worker on the trail.',
      field:'runs',target:8,minimum:2,unit:'marked trips',
      story:'A branching line led workers to fallen insects far beyond the oak. The brood will feast tonight.',
      reward:'Every nest receives three protein.'}
  ],
  guard:[
    {id:'guard',title:'Night at the gates',goal:'Repel three waves of scouts. Each wave spends one defense from each of your two best defended nests.',
      tip:'Post guards in the Atlas. Three posts at each of two sites can hold the line unless Red raids them too.',
      story:'At first light, workers returned to their trails. The night watch has trained a new shift.',
      reward:'Every nest gains one guard post, up to three.'},
    {id:'escort',title:'Through the gap',goal:'Bring eight escorted loads home under Shelter. At least two nests must each deliver one.',
      tip:'Choose Shelter in Lineage at each participating nest. You give up bonus sugar for quicker recovery. Assign Guards in Workers to accompany laden sisters.',
      field:'escorts',target:8,minimum:1,unit:'sheltered loads',
      story:'The last carrier came in under escort. The foraging parties have led their wounded sisters home.',
      reward:'Every surviving worker recovers full health. Each nest receives four sugar.'}
  ],
  seed:[
    {id:'mill',title:'Three dry winds',goal:'Weather three dry winds. Each wind consumes three seeds from each of your two fullest granaries.',
      tip:'Stock nine seeds at each of two sites or spread the work. Keep enough sugar to avoid drawing down reserves during heat.',
      story:'The granaries carried the brood through the drought. With the first rain, new grass bent over the trail.',
      reward:'Each nest collects eight seeds, up to its storage limit.'},
    {id:'sow',title:'After the rains',goal:'Scatter four seeds from each of the two fullest granaries at the start. Gather six fresh seeds, including at least one in each of two nests.',
      tip:'Look for open gathering hours in two regions. Send foragers or share surplus to make space. Only fresh seeds from dry ground count.',
      field:'grain',target:6,minimum:1,unit:'new seeds',
      story:'Workers missed a few seeds among the stones. The next season brings a stand of grass along the path.',
      reward:'Every colony gains six sugar and two protein.'}
  ],
  fungus:[
    {id:'garden',title:'The white bloom',goal:'Grow five fresh crops, with at least one crop in each of two nests. The first two spore showers each spoil two leaves in the two largest gardens. A trained weeding pair saves one leaf.',
      tip:'Assign Nurses and bring fruit home. Brood and adult crops both count. The moist forest grows a crop in 40 nurse-seconds.',
      field:'harvest',target:5,minimum:1,unit:'new crops',
      story:'From the dampest chamber to the driest, the pale tips of the crop reached the brood.',
      reward:'Every nest gains four protein for its next brood.'},
    {id:'graft',title:'A garden in exile',goal:'Save a cutting from a different nest before each spore shower. Three donors must survive. Each cutting costs four leaves and three sugar. A stored starter replaces two leaves.',
      tip:'Return to Missions during each 40-second window to select a donor. Save the richest garden or rely on a smaller nest before it runs out of leaves.',
      story:'Three cuttings took root in clean chambers. New gardens are growing across the settlements.',
      reward:'Every nest receives six fresh leaves, up to twelve, and three sugar.'}
  ]
}

// A regional watch is fixed at launch. In-progress older saves retain
// their original eight loads from any two nests, even if adaptation changes.
const shelter={
  goal:'Escort four loads home in wet territory and four in dry. Only managed branches count. Oak Hollow can send aid.',
  tip:'Use Shelter in Lineage and assign a Guard in Workers on each side. If the pantry is full, send sugar away or focus a food source in Orders.'
}
function escortScore(rows){
  const sum=side=>rows.reduce((total,r)=>total+(climateSide(r.n.id)===side?r.count:0),0)
  const wet=sum('wet'),dry=sum('dry')
  return {wet,dry,ready:wet>=4&&dry>=4,label:wet+'/4 wet · '+dry+'/4 dry'}
}

const interval=40
const branches=w=>w.nodes.filter(n=>n.owner==='us'&&n.sim&&!n.sim.over)
const economy=n=>n.sim.lineage.economy
// Guard bonus sugar is paid exactly once for each Patrol delivery. Subtract
// those deliveries so a late switch to Shelter cannot convert earlier work.
const tally=(n,c)=>c.id==='escort'?economy(n).escorts-economy(n).bonus:economy(n)[c.field]||0
const chapter=w=>chapters[w.species].find(c=>c.id===w.finale?.id)
const remaining=f=>interval*(f.round+1)-f.elapsed
const arrived=w=>(w.deliveries||0)-w.finale.deliveries
const plural=(n,unit)=>n+' '+unit+(n===1?'':'s')

function report(w,text){
  w.log.push({time:w.time,text,id:w.active})
  if(w.log.length>80)w.log.shift()
  w.finale.events.push(text)
  return text
}

function ranked(w,id){
  const measure={
    guard:n=>n.defense,
    mill:n=>economy(n).reserve,
    sow:n=>economy(n).reserve,
    garden:n=>economy(n).garden,
    relay:n=>n.sim.sugar,
    roads:n=>n.sim.sugar
  }[id]
  return branches(w).sort((a,b)=>measure(b)-measure(a))
}

// A nest that falls during a challenge loses its contribution. A new queen
// reoccupying the same patch cannot inherit its old record.
function progress(w,c){
  const f=w.finale
  const rows=branches(w).map(n=>{
    const first=f.baseline.find(b=>b.id===n.id&&b.seed===n.sim.seed)
    const count=first&&c.field?Math.max(0,tally(n,c)-first.count):0
    const donated=f.donors.some(d=>d.id===n.id&&d.seed===n.sim.seed)
    return {n,count,donated}
  })
  const count=rows.reduce((sum,r)=>sum+r.count,0)
  const sites=rows.filter(r=>r.count>=c.minimum).length
  return {rows,count,sites}
}

function reward(n,id){
  const s=n.sim,e=economy(n)
  switch(id){
    case 'relay':s.sugar+=6;break
    case 'roads':s.protein+=3;break
    case 'guard':n.defense=Math.min(3,n.defense+1);break
    case 'escort':
      for(const a of s.ants)if(!a.rival)a.health=1
      s.sugar+=4
      break
    case 'mill':e.reserve=Math.min(8+4*s.rooms-(e.tray?.n||0),e.reserve+8);break
    case 'sow':s.sugar+=6;s.protein+=2;break
    case 'garden':s.protein+=4;break
    case 'graft':e.garden=Math.min(12,e.garden+6);s.sugar+=3;break
  }
}
function fail(w,reason){
  if(w.finale.watch)closeWatch(w)
  if(w.finale.road)closeRoad(w)
  w.finale.status='failed'
  w.finale.reason=reason
  return report(w,reason+' · Retry in Missions')
}

function donate(w,id){
  const f=w.finale
  if(f.id!=='graft'||f.status!=='running')return 'No cutting needed'
  if(f.donors.length>f.round)return 'One cutting is already safe this round'
  const n=branches(w).find(n=>n.id===id)
  if(!n||f.donors.some(d=>d.id===id))return 'Choose another living garden'
  const leaves=cuttingLeaves(n.sim)
  if(economy(n).garden<leaves||n.sim.sugar<3)return 'Need '+(leaves===4?'four':'two')+' leaves and three sugar'
  economy(n).garden-=leaves
  if(leaves===2)delete economy(n).starter
  n.sim.sugar-=3
  f.donors.push({id,seed:n.sim.seed})
  return report(w,'Cutting saved from '+n.name)
}

export function endingOrder(w,action){
  if(w.won)return 'Victory recorded · keep playing freely'
  if(!w.qualified)return 'Complete all nine chapters first'
  if(w.finale?.status==='running'){
    if(w.finale.watch&&typeof action==='string'&&action.startsWith('watch-'))return watchOrder(wash(w),action.slice(6))
    if(typeof action==='string'&&action.startsWith('tray-'))return rationOrder(w,action)
    if(action==='withdraw')return fail(w,'Trial withdrawn')
    if(typeof action==='string'&&action.startsWith('cut-'))return donate(w,action.slice(4))
    return 'Finish or withdraw from the current trial first'
  }
  let relay,bloom,stores
  if(w.species==='seed'&&w.adaptationRecord&&typeof action==='string'){
    if(action.startsWith('store-'))return selectStore(w,branches(w),action.slice(6))
    if(action==='sow'||action.startsWith('sow-')){
      stores=readyStores(action,branches(w))
      if(!stores)return 'Choose two different granaries with four dry seeds each'
      action='sow'
    }
  }
  if(w.species==='fungus'&&hasRegion(w)&&(action==='garden'||action==='garden-wet')){
    bloom=plantBloom(w,action==='garden'?'dry':'wet')
    if(typeof bloom==='string')return bloom
    action='garden'
  }
  if(w.species==='trail'&&hasRegion(w)&&typeof action==='string'&&action.split('-')[0]==='relay'){
    const options=relayOptions(w)
    const pair=action==='relay'?options[0]:options.find(ids=>'relay-'+ids.join('-')===action)
    if(!pair)return 'Hold both creek approaches and two regional nests'
    relay=prepareRelay(w,pair)
    action='relay'
  }
  const c=chapters[w.species].find(x=>x.id===action)
  if(!c)return 'Choose your final chapter'
  const sites=branches(w)
  if(sites.length<(c.id==='graft'?3:2))return 'Settle more nests before starting'
  let watch
  if(c.id==='guard'&&hasRegion(w)){
    watch=stake(w)
    if(typeof watch==='string')return watch
  }
  if(c.id==='sow'){
    const pair=stores||ranked(w,'sow').slice(0,2)
    if(pair.some(n=>economy(n).reserve<4))return 'Gather four seeds at each of two nests first'
    for(const n of pair)economy(n).reserve-=4
  }
  if(w.finale?.roadBook)releaseRoadBook(w)
  w.finale={id:c.id,title:c.title,status:'running',start:w.tick,elapsed:0,duration:120,
    round:0,events:[],donors:[],deliveries:w.deliveries||0,
    attempt:(w.finale?.attempt||0)+1,
    baseline:sites.map(n=>({id:n.id,seed:n.sim.seed,count:tally(n,c)}))}
  if(stores){
    w.finale.stores=stores.map(n=>({id:n.id,seed:n.sim.seed,name:n.name}))
    delete w.firstStore
  }
  if(c.id==='roads'&&w.adaptationRecord)startRoad(w.finale,sites)
  if(c.id==='escort'&&w.adaptationRecord)w.finale.climates=true
  if(c.id==='mill'&&hasRegion(w)){
    w.finale.title='The damp shelf'
    w.finale.rations={run:w.tick+'-'+w.finale.attempt,slots:[]}
  }
  if(watch){
    w.finale.watch=watch
    w.finale.title='The wild stem'
  }
  if(relay)w.finale.relay=relay
  if(bloom)w.finale.bloom=bloom
  return report(w,w.finale.title+' · 120 seconds to secure the lineage')
}

function checkpoint(w,c){
  const f=w.finale,last=f.round===2
  const {rows,count,sites}=progress(w,c)
  if(rows.length<2)return fail(w,'Fewer than two nests remain')
  if(c.id==='graft'){
    if(rows.filter(r=>r.donated).length<=f.round)return fail(w,'A cutting was lost before the spore shower')
    report(w,'Spore shower passed · '+plural(f.donors.length,'cutting')+' safe')
  }else if(['relay','mill','guard'].includes(c.id)||(!last&&['roads','garden'].includes(c.id))){
    const pair=ranked(w,c.id).slice(0,2)
    const names=pair.map(n=>n.name).join(' and ')
    if(c.id==='guard'){
      if(pair.some(n=>!n.defense))return fail(w,'The scouts found an unguarded entrance')
      for(const n of pair)n.defense--
      report(w,'Scouts repelled at '+names)
    }else if(c.id==='mill'){
      if(pair.some(n=>economy(n).reserve<3))return fail(w,'Two granaries needed three seeds each')
      for(const n of pair)economy(n).reserve-=3
      report(w,'Dry wind · grain spent at '+names)
    }else if(c.id==='garden'){
      for(const n of pair)economy(n).garden=Math.max(0,economy(n).garden-showerLoss(n.sim))
      report(w,'Spoiled leaves cleared at '+names)
    }else if(c.id==='roads'){
      if(pair.some(n=>n.sim.sugar<4))return fail(w,'Two trail crews needed four sugar each')
      for(const n of pair)n.sim.sugar-=4
      report(w,'Trail crews provisioned by '+names)
    }else{
      if(pair.some(n=>n.sim.sugar<5))return fail(w,'Two relay nests needed five sugar each')
      report(w,'Crossing held by '+names+' · '+plural(arrived(w),'convoy'))
    }
  }else if(f.stores){
    const score=rescueStatus(f,rows)
    if(score.lost)return fail(w,score.lost)
    if(last&&!score.ready)return fail(w,score.label+' · choose longer gathering hours or focus two Carriers on fruit')
    if(!last)report(w,score.label)
  }else if(f.climates){
    const score=escortScore(rows)
    if(last&&!score.ready){
      const side=score.wet<4?'wet':'dry'
      return fail(w,score.label+' · focus the '+side+' branch on food with a Guard under Shelter')
    }
    if(!last)report(w,c.title+' · '+score.label)
  }else if(!last)report(w,c.title+' · '+count+'/'+c.target+' '+c.unit+' · '+plural(sites,'qualifying nest'))
  f.round++
  if(!last)return
  if(c.id==='relay'&&arrived(w)<3)return fail(w,'Only '+arrived(w)+' of three convoys arrived')
  if(f.road){
    const score=roadStatus(w)
    if(!score.ready)return fail(w,score.label+' · deliver from both patches and follow a Repeat worker after her first delivery')
    f.record=score.rows.filter(r=>r.ready).map(r=>r.n.name+' · '+r.n.sim.road.shared).join(' / ')
    closeRoad(w)
  }else if(c.field&&(count<c.target||sites<2))return fail(w,count+'/'+c.target+' '+c.unit+' · '+sites+'/2 qualifying nests')
  f.status='won'
  w.won=true
  f.winners=rows.map(({n})=>n.name)
  f.record??=f.stores?rescueStatus(f,rows).label+' fresh seeds':f.climates?escortScore(rows).label+' sheltered loads':c.field?count+' '+c.unit+' · '+plural(sites,'qualifying nest'):
    c.id==='relay'?plural(arrived(w),'convoy')+' received':c.id==='guard'?'Three waves repelled':
    c.id==='mill'?'Eighteen seeds shared':'Three gardens preserved'
  for(const {n} of rows)reward(n,c.id)
  report(w,'Campaign complete · '+c.title+' · '+c.reward)
}

export function endingStep(w){
  const f=w.finale
  if(w.won||f?.status!=='running')return
  f.elapsed=Math.min(f.duration,Math.floor((w.tick-f.start)/30))
  if(f.watch){
    const {lost,ready,repelled,held}=watchStatus(w)
    if(lost)return fail(w,lost)
    if(ready){
      f.status='won'
      w.won=true
      f.winners=branches(w).map(n=>n.name)
      f.record='Mojave Wash · '+held+'s defended · '+repelled+' driven off'
      return report(w,'Campaign complete · '+f.record)
    }
    if(f.elapsed>=f.duration){
      const last=wash(w)?.mesquite?.report
      const sighting=last?'Last count '+last.aphids+' aphids':'No scout saw the stem'
      const next=!held?'Assign a Guard and send her to the stem':!repelled?'Post two Guards or collect early':'Keep the stem guarded until five aphids survive'
      return fail(w,held+'s held · '+repelled+' driven off · '+sighting+'. '+next)
    }
    return
  }
  if(f.rations){
    const {ready,total,rows}=rationStatus(w)
    if(ready){
      f.status='won'
      w.won=true
      f.winners=branches(w).map(n=>n.name)
      f.record=total+' meals · '+rows.filter(r=>r.count).length+' nests · '+f.elapsed+'s'
      return report(w,'Campaign complete · '+f.record)
    }
    if(f.elapsed>=f.duration)return fail(w,total+'/14 meals · try a smaller batch at a hot nest')
    return
  }
  if(f.bloom){
    const {rows,ready,lost}=bloomStatus(w)
    if(lost)return fail(w,lost)
    if(ready){
      f.status='won'
      w.won=true
      f.winners=branches(w).map(n=>n.name)
      f.record=rows.map(r=>r.n.name).join(' and ')+' · '+f.bloom.line+' variety · '+f.elapsed+'s'
      for(const n of branches(w))reward(n,f.id)
      return report(w,'Campaign complete · '+f.record)
    }
    if(f.elapsed>=f.duration)return fail(w,'No harvest at '+rows.filter(r=>!r.done).map(r=>r.n.name).join(' or '))
    return
  }
  if(f.relay){
    const {ready,lost,wait}=relayStatus(w)
    if(lost)return fail(w,lost)
    if(ready){
      w.bypass=f.relay.endpoints.map(e=>e.id)
      const pair=w.bypass.map(id=>w.nodes.find(n=>n.id===id))
      for(const n of pair)n.sim.sugar-=6
      f.status='won'
      w.won=true
      f.winners=branches(w).map(n=>n.name)
      f.record=linkName(w,w.bypass)+' · '+f.elapsed+'s'
      return report(w,'New supply trail · '+f.record)
    }
    if(f.elapsed>=f.duration)return fail(w,wait)
    return
  }
  if(remaining(f)<=0)checkpoint(w,chapter(w))
}

const button=(id,label,style='',off=false)=>'<button class="'+style+'" data-act="ending:'+id+'"'+(off?' disabled':'')+'>'+label+'</button>'

function board(w,c){
  const f=w.finale
  if(f.watch)return watchBoard(w)+button('withdraw','Withdraw and release guards')
  if(f.rations)return rationBoard(w)+button('withdraw','Withdraw and regroup')
  if(f.bloom)return bloomBoard(w)+button('withdraw','Withdraw and regroup')
  if(f.relay){
    const {wait,lost}=relayStatus(w)
    return relayNote(w)+'<p>'+(lost||wait||'The trail is ready.')+'</p>'+
      '<p>Earlier convoys still deliver sugar. Only a new departure across the open bank proves the detour works.</p>'+
      (f.relay.endpoints.some(e=>e.sugar<6)?'<p>One convoy holds every leg until arrival. Send one load from Willow Creek to avoid a queue.</p>':'')+
      '<p>To open the trail after the crossing, each crew needs six delivered sugar and seven in store. Each spends six and keeps at least one.</p>'+
      '<button data-act="campaign">Open Atlas</button>'+button('withdraw','Withdraw and regroup')
  }
  const {rows,count,sites}=progress(w,c)
  if(f.road)return roadBoard(w)+button('withdraw','Withdraw and regroup')
  if(f.stores)return rescueBoard(w,rows)
  const score=f.climates?escortScore(rows).label:c.field?count+'/'+c.target+' '+c.unit+' · '+plural(sites,'qualifying nest'):
    c.id==='relay'?arrived(w)+'/3 convoys arrived':c.id==='graft'?f.donors.length+'/3 cuttings':'Wave '+(f.round+1)+' of 3'
  const ledger=rows.filter(({n})=>!f.climates||climateSide(n.id)).map(({n,count,donated})=>{
    const e=economy(n)
    const detail={
      relay:n.sim.sugar+' sugar',guard:n.defense+' defense',mill:e.reserve+' seeds',
      sow:c.id==='sow'?count+' fresh · '+grainCrew(n.sim):'',garden:count+' crops · '+e.garden+' leaves',
      roads:count+' trips · '+n.sim.sugar+' sugar',escort:(f.climates?climateSide(n.id)+' · ':'')+count+' loads · '+(e.policy==='shelter'?'Shelter':'Patrol'),
      graft:e.garden+' leaves · '+n.sim.sugar+' sugar'+(cuttingLeaves(n.sim)===2?' · starter saves 2 leaves':'')
    }[c.id]
    const action=f.climates&&n.id!==w.active?'<button data-act="visit:'+n.id+'">Visit</button>':c.id!=='graft'?'':donated?'<strong>Saved</strong>':
      button('cut-'+n.id,'Save cutting','',e.garden<cuttingLeaves(n.sim)||n.sim.sugar<3||f.donors.length>f.round)
    return '<div><span>'+n.name+'<small>'+detail+'</small></span>'+action+'</div>'
  }).join('')
  return '<div class="ending-time"><b>'+score+'</b><strong>'+remaining(f)+'s to next check</strong></div>'+
    '<progress value="'+f.elapsed+'" max="120"></progress>'+
    '<p>'+(f.climates?shelter:c).goal+'</p><div class="ending-ledger">'+ledger+'</div><p>'+(f.climates?shelter:c).tip+'</p>'+
    '<p>'+f.events.at(-1)+'</p>'+button('withdraw','Withdraw and regroup')
}

function outlook(w,c){
  const live=branches(w)
  const available={
    relay:n=>n.sim.sugar>=5,roads:n=>n.sim.foods.some(f=>f.amount&&f.planned),
    guard:n=>n.defense>0,escort:n=>economy(n).policy==='shelter'&&n.sim.ants.some(a=>!a.rival&&a.auto&&a.role==='guard'),
    mill:n=>economy(n).reserve>=3,sow:n=>economy(n).reserve>=4&&n.sim.ants.some(a=>!a.rival&&!a.visiting&&grainReady(n.sim,a)),
    garden:n=>economy(n).garden&&n.sim.ants.some(a=>!a.rival&&a.auto&&a.role==='nurse'),
    graft:n=>economy(n).garden>=cuttingLeaves(n.sim)&&n.sim.sugar>=3
  }[c.id]
  if(c.id==='escort'&&w.adaptationRecord){
    const staffed=side=>live.filter(n=>climateSide(n.id)===side&&available(n)).length
    return '<span class="ending-outlook">Guards under Shelter · '+staffed('wet')+' wet nests · '+staffed('dry')+' dry nests</span>'
  }
  const description={
    relay:'with five sugar',roads:'with a marked food source',guard:'with guard posts',escort:'with Guards on Shelter duty',
    mill:'with grain for one wind',sow:'with four seeds and gathering hours open',garden:'with leaf matter and Nurses',graft:'able to spare a cutting'
  }[c.id]
  return '<span class="ending-outlook">'+plural(live.filter(available).length,'nest')+' '+description+'</span>'
}

// Each illuminated bud represents one colony that survived the trial.
function keepsake(f){
  const buds=f.winners.map((name,i)=>{
    const x=42+i*276/(f.winners.length-1),y=60-Math.sin(i*Math.PI/(f.winners.length-1))*28
    return '<g transform="translate('+x+' '+y+')"><title>'+name+'</title>'+
      '<circle r="10" fill="#f4c98130"/><circle r="5" fill="#ffdb99"/>'+
      '<path d="M-2 8q-16 2-17-9q14-1 17 9M2 8q16 2 17-9q-14-1-17 9" fill="#acc989"/></g>'
  }).join('')
  return '<svg viewBox="0 0 360 90" role="img" aria-label="One bud for each surviving nest">'+
    '<path d="M3 88Q193 14 357 88L357 90H3Z" fill="#bed59614"/>'+
    '<path d="M42 60Q180 4 318 60" fill="none" stroke="#ffc065" stroke-dasharray="2 4"/>'+buds+'</svg>'
}

export function endingsHTML(w){
  if(!w.qualified)return ''
  const f=w.finale,c=chapter(w)
  let body
  if(w.won&&c){
    body='<small>VICTORY · '+f.winners.length+' SURVIVING NESTS</small>'+keepsake(f)+'<h2>'+(f.rations||f.watch?f.title:c.title)+'</h2><b>'+f.record+'</b>'+
      (f.watch?'<p>The aphids survived. Their honeydew can outlast the exposed fruit in Mojave Wash.</p>'+
        '<strong>The outpost still needs real workers. Change the watch in Lineage if Red discovers it.</strong>':
        f.rations?'<p>Workers ate the open seeds before they spoiled. The granaries keep what remains.</p>'+
        '<strong>Before drought, prepare a shelf in Lineage. In drought six seeds take 160s. A neighboring convoy takes 25s. Mill dry grain for immediate relief and let the shelf feed workers later.</strong>':
        f.relay?'<p>Two trail crews found a route around Willow Creek. Each spent six sugar to open the way.</p>'+
        '<strong>Supply convoys can cross directly in 25 seconds. The creek bank is open again.</strong>':
        '<p>'+(f.stores?'Workers carried wet seeds outside and refilled both stores. A discarded seed may sprout if it stays intact.':c.story)+'</p><strong>'+c.reward+'</strong>'+(f.bloom?'<p>Founding queens carry the garden with them. Keep the extra Nurse where climates differ or replant in Lineage. Two trained terrace Nurses can replant for one leaf.</p>':''))+roadReplays(w)+'<p>'+f.winners.join(' · ')+'</p>'+
      '<p>Your nests continue to live and grow. Keep playing freely.</p>'
  }else if(w.won)return ''
  else if(f?.status==='running'){
    body='<small>FINAL CHAPTER · '+(f.duration-f.elapsed)+'s LEFT</small><h2>'+(f.rations||f.watch?f.title:c.title)+'</h2>'+board(w,c)
  }else{
    const failure=f?.status==='failed'?'<p class="setback"><b>'+f.title+'</b> · '+f.reason+'. You can try either path again. Supplies already used stay spent.</p>':''
    body='<small>FINAL CHAPTER · CHOOSE A PATH</small>'+failure+roadReplays(w)+
      (w.species==='trail'&&hasRegion(w)?'<p>Open a supply link or earn protein on marked trails.</p>':
        w.species==='guard'&&hasRegion(w)?'<p>Hold a living outpost or escort carriers home. Close the panel to resume play.</p>':
        w.species==='seed'&&hasRegion(w)?'<p>Use stored seeds to feed workers or rescue flooded granaries. Close the panel to resume play.</p>':
        w.species==='fungus'&&hasRegion(w)?'<p>Grow a shared crop or save three cuttings. Close the panel to resume play.</p>':
        '<p>Two minutes. Three checks at 40, 80 and 120 seconds. Keep at least two colonies alive. Close the panel to resume play.</p>')+
      chapters[w.species].map(c=>c.id==='roads'&&w.adaptationRecord?{...c,...roadGoal}:c.id==='escort'&&w.adaptationRecord?{...c,...shelter}:c).map(choice=>choice.id==='relay'&&hasRegion(w)?
        '<article><h2>'+choice.title+'</h2>'+relayChoice(w)+'</article>':
        choice.id==='guard'&&hasRegion(w)?'<article><h2>The wild stem</h2>'+watchChoice(w)+'</article>':
        choice.id==='sow'&&w.adaptationRecord?'<article><h2>'+choice.title+'</h2>'+rescueChoice(w,branches(w))+'<p>'+choice.reward+'</p></article>':
        choice.id==='mill'&&hasRegion(w)?'<article><h2>The damp shelf</h2>'+rationChoice(w)+'</article>':
        choice.id==='garden'&&hasRegion(w)?'<article><h2>'+choice.title+'</h2>'+bloomChoice(w)+'</article>':
        '<article><h2>'+choice.title+'</h2><p>'+(['roads','graft','sow','escort'].includes(choice.id)?'Checks at 40, 80 and 120 seconds. ':'')+choice.goal+'</p>'+
        '<p>'+choice.tip+'</p><strong>'+choice.reward+'</strong>'+outlook(w,choice)+
        button(choice.id,(f?.id===choice.id?'Retry':'Begin')+' · '+choice.title,'primary')+'</article>').join('')
  }
  return '<section class="ending">'+body+'</section>'
}

export const endingTitle=(species,id)=>({guard:'The wild stem',mill:'The damp shelf'})[id]||chapters[species].find(c=>c.id===id)?.title||'the final chapter'
