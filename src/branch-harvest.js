// A shared route uses two ordinary Repeat assignments. Each deposit is
// counted only after the worker actually reaches the pantry. There is no
// bonus for comparing sisters or for sending the fruit to another nest.
import {harvest} from './sim.js'
import {startRoute,releaseRoute,repeatBlock} from './haul.js'
import {releaseShift} from './opening.js'
import {branchPledge,pledgeOrder} from './pledge.js'
import {links,supplyRoute,supplyTime} from './supply.js'
import {scentBarrier} from './scent.js'
import {carryPace,frameLoad} from './descent.js'
import {cost} from './lineage.js'
import {biasOf} from './worker-traits.js'
import {grainClock} from './grain-window.js'

const resident=a=>!a.rival&&!a.visiting
const local=(s,a)=>!a.origin||a.career?.homeSeed===s.seed
const source=(w,n,a)=>w.nodes.find(d=>d!==n&&d.sim&&d.sim.seed===a.career?.homeSeed&&!d.sim.over&&
  ['us','kin'].includes(d.owner)&&links.some(path=>path.includes(n.id)&&path.includes(d.id)))
const ant=(s,row)=>s.ants.find(a=>resident(a)&&a.id===row.id&&a.number===row.number)
const running=(r,a)=>a?.haul?.source===r.source&&a.haul?.sharedAt===r.at
const pledged=(s,r)=>s.pledge?.emigrant===r.guest.id
const away=r=>r.sentAt!=null&&r.delivered==null
const button=(action,label,off=false)=>'<button data-act="harvest:'+action+'"'+(off?' disabled':'')+'>'+label+'</button>'
const name=f=>f.name+' #'+(f.id+1)
const title=(n,d,a)=>d.name+(d.parent===n.id?' daughter':'')+
  (a?.career?.originNumber?' #'+a.career.originNumber+' →':'')
const fruit=(s,f)=>f?.kind==='sugar'&&f.seen&&f.amount>0&&!f.heavy&&!(f.alarm>s.time)
const free=(s,a,f)=>resident(a)&&a.auto&&!a.haul&&!a.load&&!a.resumeWork&&!a.grip&&!a.inspecting&&
  ['general','carrier'].includes(a.role)&&['idle','scout','forage'].includes(a.task)&&
  !(a.task==='forage'&&s.foods[a.source]?.heavy)&&!repeatBlock(s,a,f)
const row=a=>({id:a.id,number:a.number,loads:0,sugar:0,seeds:0})

export function countReturn(s,a,trip,units){
  const r=s.harvestPair
  if(!r||r.source!==trip.id||r.fall!==trip.fall||!running(r,a))return
  const who=a.id===r.host.id?r.host:a.id===r.guest.id?r.guest:null
  if(!who||who.number!==a.number)return
  who.loads++
  who.sugar+=units
  who.at=s.time
  who.seconds=s.time-trip.time
}

export function pairOrder(w,n,action){
  const s=n.sim,r=s.harvestPair
  if(action==='stop-pair'){
    if(!r)return 'No shared route'
    if(pledged(s,r))pledgeOrder(w,'stop')
    for(const line of [r.host,r.guest]){
      const a=ant(s,line)
      if(running(r,a))releaseRoute(s,a,'Shared route ended')
    }
    return 'Repeat stopped · workers finish their current trips'
  }
  if(action==='keep'){
    if(!r||!pledged(s,r))return 'No branch pledge packing'
    return pledgeOrder(w,'stop')
  }
  if(action==='clear-pair'){
    if(!r||away(r)||pledged(s,r)||[r.host,r.guest].some(line=>running(r,ant(s,line))))return 'Finish this route first'
    delete s.harvestPair
    return 'Ready for another patch'
  }
  const match=/^(share|home)-(\d+)-(\d+)-(\d+)$/.exec(action)
  if(!match)return
  if(r)return 'Finish this route first'
  const [mode,i,j,k]=match.slice(1)
  const f=s.foods[Number(k)]
  if(!fruit(s,f))return 'Choose a known fruit patch without an alarm'
  const [host,guest]=[i,j].map(id=>s.ants.find(a=>a.id===Number(id)&&free(s,a,f)))
  if(!host||!guest||!local(s,host)||local(s,guest))return 'The pair is no longer free'
  const d=source(w,n,guest)
  if(!d)return 'Her original nest is no longer a neighbor'
  if(s.pledge)return 'Stop the current supply line in Atlas first'
  if(mode==='share'){
    if(f.amount<3)return 'The shipment needs at least three loads'
    const block=branchPledge(w,n,d,f,guest,true)
    if(block)return block
  }
  s.harvestPair={source:f.id,fall:f.fell||0,at:s.time,from:d.id,seed:d.sim.seed,host:row(host),guest:row(guest)}
  if(d.owner==='kin')s.harvestPair.independent=true
  for(const a of [host,guest]){
    startRoute(s,a,f,harvest,()=>{})
    a.haul.sharedAt=s.time
    releaseShift(s,a,'Assigned a route')
  }
  return 'Workers '+host.number+' and '+guest.number+' repeating '+name(f)
}

function traits(s,a){
  const effort=cost(biasOf(s,a),s.habitat)+Math.round(100*frameLoad(a.career?.frame?.size||0))
  return (a.role==='carrier'?'Carrier':'General')+' · '+(carryPace(a)<1?'slower loaded':'usual pace')+
    ' · '+(effort>0?'+':'')+effort+'% upkeep'+(s.lineage.species==='seed'?'<br>'+grainClock(s,a):'')
}

function granary(s){
  if(s.lineage.species!=='seed')return ''
  const e=s.lineage.economy
  const free=8+4*s.rooms-e.reserve-(e.tray?.n||0)
  return free>0?'<p>'+free+' seed spaces. Unload in time to store grain.</p>':
    '<p class="welcome-risk">Granary full. '+(s.rooms<4?'Dig another chamber or use stored seeds':'Use stored seeds')+' before unloading.</p>'
}

function results(w,n,r){
  const s=n.sim,d=w.nodes.find(b=>b.id===r.from),f=s.foods[r.source]
  const participant=(line,label)=>{
    const a=ant(s,line)
    const grain={stored:'grain stored',wet:'wet patch',full:'granary full',closed:'outside her gathering hours'}[line.grain]
    return '<div class="list"><span><strong>'+label+' #'+line.number+'</strong> · '+line.sugar+' sugar'+
      (s.lineage.species==='seed'?' · '+line.seeds+(line.seeds===1?' seed':' seeds'):'')+
      (line.loads?'<br>Last return '+Math.round(line.seconds)+'s'+(grain?' · '+grain:''):'')+
      '<br>'+(!a?'No longer here':!running(r,a)?'Off Repeat':traits(s,a))+'</span>'+
      (a?'<button data-act="watch:'+a.id+'">Follow</button>':'')+'</div>'
  }
  const packing=pledged(s,r)
  const runningAny=[r.host,r.guest].some(line=>running(r,ant(s,line)))
  const transfer=packing?s.pledge.packed+'/6 sugar packed by #'+r.guest.number+' for '+d.name:
    away(r)?'Six sugar on the way to '+d.name:r.delivered!=null?
      (r.delivered?d.name+' received '+r.delivered+' sugar':'Convoy lost on the trail'):
    r.stopped?r.stopped+' · unsent sugar stays here':'All loads stay here'
  const focus=d.sim?.seed===r.seed&&d.owner==='kin'?w.nodes.find(b=>b.id===d.intent?.to):null
  return '<section><small>SHARED ROUTE · '+name(f)+' · '+((f.fell||0)===r.fall?f.amount+' left':'harvest ended')+'</small>'+
    participant(r.host,'Local')+participant(r.guest,title(n,d,ant(s,r.guest)))+
    '<p>'+transfer+'. Returns count from pickup through unloading.</p>'+
    (focus?'<p>'+d.name+' is preparing a queen for '+focus.name+'.</p>':'')+
    (r.sentAt!=null?'<button data-act="inspectSite:'+d.id+'">Review '+d.name+'</button>':'')+
    (packing?button('keep','Keep unsent sugar here'):'')+
    (runningAny?button('stop-pair','Stop both repeats'):!away(r)&&!packing?button('clear-pair','Choose another pair'):'')+'</section>'
}

export function pairHTML(w,n){
  const s=n.sim
  if(s.harvestPair)return results(w,n,s.harvestPair)
  const migrants=s.ants.filter(a=>resident(a)&&!local(s,a))
  if(!migrants.length)return ''
  const guests=migrants.filter(a=>source(w,n,a))
  const head='<details><summary>Share a fruit patch</summary>'
  if(!guests.length)return head+'<p>No migrant here has a living home nest next door. You can still assign Repeat to each worker.</p></details>'
  const distance=f=>Math.hypot(f.x-s.home.x,f.y-s.home.y)
  const patches=s.foods.filter(f=>fruit(s,f)).sort((a,b)=>distance(a)-distance(b))
  const f=patches[0]
  const volunteer=crew=>crew.find(a=>a.id===s.player&&free(s,a,f))||
    crew.find(a=>a.role==='carrier'&&free(s,a,f))||crew.find(a=>free(s,a,f))
  const host=f&&volunteer(s.ants.filter(a=>local(s,a)))
  const guest=f&&volunteer(guests)
  const block=s.pledge?'Stop the current supply line in Atlas first.':!f?'Find a fruit patch without an alarm.':
    !host||!guest?'Wait for a healthy local worker and a migrant on Auto. Both need empty jaws and a General or Carrier role.':''
  if(block)return head+'<p>'+block+'</p></details>'
  const d=source(w,n,guest)
  const reason=branchPledge(w,n,d,f,guest)
  const route=!reason&&supplyRoute(w,n.id,d.id,d.owner==='kin'?d.id:null)
  const journey=route?' After packing, '+supplyTime(route)+'s on the current trail.'+
    (scentBarrier(w,route)?' Only four sugar would arrive after a scent refusal.':''):''
  return head+'<p><b>Local #'+host.number+'</b> · '+traits(s,host)+'<br><b>'+title(n,d,guest)+' #'+guest.number+'</b> · '+traits(s,guest)+'</p>'+granary(s)+
    '<p>Follow a free worker on Auto to choose her. Otherwise Carriers go first. Both leave other duties for Repeat.</p>'+
    '<p>Keep all food here or send six sugar to '+d.name+' ('+d.sim.sugar+' now). Any worker can take the last fruit, but only #'+guest.number+
    ' packs this gift. Keep six here. If packing stops, unsent sugar stays here.'+journey+'</p>'+
    (d.owner==='kin'?'<p class="welcome-risk">This independent nest can use your gift to launch a competing queen. The gift leaves even if its stores refill. No return cargo.</p>':'')+
    (reason?'<p>'+reason+'.</p>':'')+patches.slice(0,3).map(f=>{
      const key='-'+host.id+'-'+guest.id+'-'+f.id
      return '<p><b>'+name(f)+'</b> · '+f.amount+' left</p>'+button('home'+key,'Repeat here')+
        button('share'+key,f.amount<3?'Need 3 loads to send':'Repeat + send to '+d.name,!!reason||f.amount<3)
    }).join('')+'</details>'
}
