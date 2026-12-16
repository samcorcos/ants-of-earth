import {timeLeft,launchWindow} from './trip-time.js'
import {raidFieldTime,raiding,tripClock} from './raids.js'
import {nurseryOrders} from './brood-relief.js'
import {atlasView} from './unlocks.js'
import {recoveryHTML} from './recovery.js'
import {missionTree,trainingAction,adaptationResult} from './mission-tree.js'
import {adaptationAdvice} from './adaptation.js'
import {needsShipment} from './pantry.js'
import {chamberStatus,roseDuty,roseCost} from './staffing.js'
import {reserveLabel} from './reasons.js'
import {rushAvailable} from './trail-path.js'
import {washHTML} from './markers.js'
import {introduction,studySite} from './fieldnotes.js'
import {pathsHTML} from './paths.js'
import {pantryTime,normalReserve} from './economy.js'
import {kinWarning} from './kin-flight.js'
import {relayNotice} from './kin-relay.js'
import {migrationTime} from './shoreline.js'
import {migrationWalk} from './greenways.js'
import {shoreAdvice} from './mechanics/shoreline.view.js'
import {pacificHTML} from './pacific.js'
import {ageInfo,lifeAfterTravel} from './cohorts.js'
import {cost as climateCost} from './lineage.js'
import {biasOf} from './worker-traits.js'
import {grainClock} from './grain-window.js'
import {relayNote,linkName,crossingDeadline} from './relay.js'
import {borderHTML,trailPermit} from "./border.js"
import {crossingLinks} from './estrangement.js'
import {refugeHTML} from './refuge.js'
import {reliefHTML} from './relief.js'
import {caretakerHTML,delegateHTML,firstRoomHTML,releaseAdvice} from './caretaker.js'
import {scentBarrier,scentAdvice} from './scent.js'
import {queenHTML} from './queens.js'
import {redRegionHTML,redRaceNote} from './red-region.js'
import {reclaimHTML} from './recolonize.js'
import {pledgeHTML} from './pledge.js'
import {seasonHTML,flightWarning,landingWeather} from './seasons-long.js'
import {muster,partyNames} from './foray.js'
import {familyHistory} from './parentage.js'
import {ancestryHTML,founderLink} from './ancestry.js'
import {specialHTML} from './budding.js'
import {cuttingHTML} from './cultivar.js'
import {kinHTML} from './kin-trade.js'
import {supplyRoute,supplyTime} from './supply.js'
import {endingsHTML,endingTitle} from './endings.js'
import {relayRelease} from './relay-duty.js'
import {readiness,freeSpaces,available,travelRisk} from './migration.js'
import {plumAfterMove} from './migrant-plum.js'
import {site,ours,workers,adjacent,cost,blocked,duration,mission,releaseDestination} from './campaign.js'
import {mateHTML} from './mate-choice.js'
import {eggWindow,foundingStatus} from './brood.js'
import {founders,species,lineageHTML} from './lineage.js'
import {ecologyView} from './ecology.js'
const button=(key,text,style='',disabled=false,family='')=>'<button data-act="'+key+'" class="'+style+'" '+(disabled?'disabled':'')+
  (family?' aria-label="'+text+' · '+family+'"':'')+'>'+text+'</button>'
const desc=text=>'<p class="detail">'+text+'</p>'
const link=(id,text)=>button('site:'+id,text)
const names={us:'Our nest',wild:'Open ground',red:'Red territory',kin:'Independent kin'}
const tripNames={reunite:'Reunion',exchange:'Kin sugar',kinReturn:'Kin protein',kin:'Independent queen',return:'Return',move:'Migration',found:'Mating flight',red:'Red flight',raid:'Contesting',theft:'Red raid',supply:'Provisions'}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function stock(s){
  return '<div class="counts"><b>'+workers(s)+(workers(s)===1?' worker':' workers')+'</b><span>'+s.sugar+' sugar</span><span>'+s.protein+' protein</span></div>'
}
export function ecologyHTML(s){
  const e=ecologyView(s)
  if(!e)return ''
  const duty=s.habitat==='garden'&&s.ecology.policy&&roseDuty(s)
  if(duty?.waiting)e.actions.find(a=>a.id==='policy').label='Cancel tender order'
  const cost=roseCost(s)
  return '<div class="habitat"><small>'+ (s.ecology.success?'HABITAT MASTERED':'HABITAT ORDERS')+'</small><h2>'+e.title+'</h2>'+desc(e.detail)+(duty?desc(duty.text):'')+
    (cost?'<p class="detail alarm">'+cost+'</p>':'')+
    '<div class="choices">'+e.actions.map(a=>button('habitat:'+a.id,a.label,'',a.disabled)).join('')+'</div></div>'
}
function selectMigrant(a,n){
  if(readiness(a,n,1))return ''
  const s=a.sim
  const crew=available(s)
  // A settled sister may predate the current queen, or have arrived from
  // another nest. Only use the resident baseline for local workers.
  const generation=b=>b.career?.inherited?.generation??(b.origin?null:s.lineage?.generation)
  const compare=crew.some(b=>b.origin||generation(b)!==s.lineage?.generation)
  const list=crew.map(b=>{
    const walk=migrationWalk(a,n,b.role)
    const seconds=walk?.seconds??migrationTime(a,n)
    const life=ageInfo(s,b)
    const size=b.career?.frame?.size||0
    const upkeep=climateCost(biasOf(s,b),n.id)+22*size
    const strength=size===1?'solo beetle lifts':size===-1?'slower with food':b.role
    const left=lifeAfterTravel(life,seconds)
    const timing=walk?(size?' · '+b.role:'')+' · '+walk.label+' '+seconds+'s':''
    const txt='Send #'+b.number+' · '+strength+timing+' · '+(upkeep>0?'+':'')+upkeep+'% sugar there'
    // Her inherited schedule follows the destination's local time.
    const grain=s.lineage?.species==='seed'&&life.left>seconds?'<br>On arrival · '+grainClock(s,b,n.sim.time+seconds-s.time):''
    const gen=generation(b),loads=b.career?.delivered||0
    const family=compare?'<br>'+(Number.isInteger(gen)?'Model Gen '+gen:'Birth family unrecorded')+(b.origin?' · migrant':''):''
    const record=loads+' career '+(loads===1?'load':'loads')
    return button('chooseMigrant:'+n.id+':'+b.id,txt+family+'<br>'+left+' · '+record+grain)
  })
  return '<details><summary>Choose which sister to send</summary>'+desc('Spend 1 sugar. Remaining life depends on field work. The sugar estimate includes body size and local climate before weather.')+list.join('')+'</details>'
}
function roomLabel(a,n){
  if(n.owner!=='us'||!adjacent(a.id,n.id)||!n.sim||n.sim.over)return ''
  const beds=freeSpaces(n.sim)
  return !n.sim.rooms?'Dig first':beds>0?beds+' free':'Full'
}
function placeButton(a,n,selected){
  const beds=roomLabel(a,n)
  const label=beds?'<span>'+n.name+'<br><span class="beds">'+beds+'</span></span>':n.name
  return button('site:'+n.id,label,(n===selected?'active ':'')+n.owner)
}
function relayNoteAtHome(s){
  const duty=relayRelease(s)
  return duty?desc(duty):''
}
function migration(w,a,n){
  if(!adjacent(a.id,n.id))return ''
  const seconds=migrationTime(a,n),s=n.sim
  const one=readiness(a,n,1),three=readiness(a,n,3)
  const count=three?1:3
  // Approximate pantry cover at the enlarged workforce. No credit for
  // future deliveries or time the newcomers spend crossing the trail.
  const cover=pantryTime(s,workers(s)+(s.incoming||0)+count)
  const warn=!one&&cover<=seconds+35?'<p class="detail alarm">With '+count+' more, stores would last ~'+cover+'s. Consider sending sugar first.</p>':''
  const title='<small>RELOCATE · '+roomLabel(a,n)+' · '+seconds+'s</small>'+relayNoteAtHome(a.sim)
  if(one)return title+desc(one)
  // Beds are held on departure. A queen can need hers before arrival.
  const egg=s.sugar&&s.lay>=100-seconds&&s.searchNest?.step!=='escort'?eggWindow(s):null
  const hold=egg?.free===1?1:egg?.free>1&&egg.free<=count?count:0
  const notice=hold?desc('Move '+hold+' reserves the last place now. '+egg.tip):''
  const moves=[1,3].map(num=>{
    const left=workers(a.sim)-num
    if(num===3&&three)return ''
    const impact=plumAfterMove(w,a,num)?.brief??(left<6?'Flights stop':'Max raid '+(Math.floor(left/3)+a.defense))
    const risk=travelRisk(a.sim,num,seconds)
    return button('move'+num+':'+n.id,'Move '+num+' · '+left+' left<br>'+impact+(risk?'<br>'+risk:''))
  }).join('')
  return title+warn+notice+'<div class="movers">'+moves+'</div>'+
    desc('Permanent · 1 sugar each.'+(three?' '+three+'.':''))+selectMigrant(a,n)
}
function openingAtlas(w,n,next){
  const s=n.sim
  if(!w.unlocked){
    const heading=next?.[0]||'Grow the colony'
    const help=next?.[1]||'Gather sugar to feed workers and protein to raise sisters.'
    return '<section class="habitat"><h2>'+heading+'</h2>'+desc(help)+
      button('close','Return to Worker '+(s.ants.find(b=>b.id===s.player)?.number||1),'primary')+
      (workers(s)>1?button('workers','Choose a sister’s job'):'')+'</section>'
  }
  if(w.trips.some(t=>t.kind==='found'))return desc('The queen is away. Keep her sisters supplied until she lands.')
  const nearby=w.nodes.filter(b=>adjacent(n.id,b.id))
  const targets=nearby.filter(b=>b.owner==='wild')
  const contested=nearby.filter(b=>b.owner==='red').map(b=>button('site:'+b.id,b.name+' · Review contest')).join('')
  if(!targets.length)return desc('No open neighboring sites. Select a nest to review your options.')+contested
  const ready=targets.find(b=>!blocked(w,b))
  return '<section class="habitat"><small>FIRST FLIGHT</small><h2>'+(ready?'Choose a daughter nest':'Prepare a queen')+'</h2>'+
    desc(ready?'A flight takes '+cost(ready).sugar+' sugar and '+cost(ready).protein+' protein from this pantry. Which trail will you build first?':blocked(w,targets[0]))+
    targets.map(b=>button('site:'+b.id,b.name+' · '+(b.id==='garden'?'Tend aphids before rain':b.id==='house'?'Reach the jam without being seen':b.detail))).join('')+contested+'</section>'
}
// The older journey resolves first on ties. A counterattack can clear
// the source before entry, between entry and theft, or after both.
const contestTime=22
const partyAway=(w,id)=>w.trips.some(t=>t.kind==='raid'&&t.from===id||t.kind==='return'&&t.to===id)
function repairAdvice(n,power,brief,party){
  // Use the population and quiet period reported here. No prediction
  // from the hidden repair clock or the loads coming back to Red.
  const s=n.redNest
  if(power!==n.defense||power>=5||!s||s.ants.length<3||s.rival.outgoing||
      Math.ceil(s.quiet-s.time)>contestTime)return ''
  if(party)return 'A repair could stop the '+party+' party. '
  return 'A repair before arrival could stop this party. '+(brief?'':'Red needs 3 workers and 10 sugar. ')
}
function heatChoice(n,a,team,left,timing){
  const {party,power,smaller}=team
  const sugar=a.sim.sugar-5
  const repair=timing?'':repairAdvice(n,power,true,'full')||repairAdvice(n,smaller.power,true,'smaller')
  return button('raid:'+n.id+':hold','Keep 8 home · '+smaller.power+' vs '+n.defense+' · 5 sugar'+(sugar<3?' · Heat risk':''))+
    desc('Home after full launch · '+left+' workers (need 8) · '+sugar+' sugar (need 3) either way. '+repair+
      partyNames(party)+' or just '+smaller.party.map(b=>b.number).join(', ')+' · '+contestTime+'s each way'+
      (a.defense?' · +'+a.defense+' from posts':'')+'.')
}
function counterAdvice(w,n,power,view){
  const raid=w.trips.find(t=>t.from===n.id&&t.kind==='theft'&&t.field&&t.progress<1&&
    site(w,t.to)?.owner==='us'&&raiding(w,t))
  if(!raid)return ''
  const outpost=site(w,raid.to),target=outpost.name
  const window=launchWindow(raid,contestTime+raidFieldTime)
  // A posted party will change the defense before any new party gets
  // there. Use its public departure receipt, not a second full budget.
  const sent=view.network&&w.trips.find(t=>t.kind==='raid'&&t.to===n.id&&t.progress<1&&
    t.power>0&&site(w,t.from)?.owner==='us')
  if(sent){
    const eta=timeLeft(sent)
    // Both displays can round to 22s even with a full tick in hand.
    const first=(1-sent.progress)*sent.duration+raidFieldTime<(1-raid.progress)*raid.duration-1e-6
    const cover=!first?' Cover the entrance.':
      sent.power<n.defense&&power&&window?' At most '+window+'s to launch support.':''
    return desc(site(w,sent.from).name+' sent a party · strength '+sent.power+' · arrives in '+eta+'s.'+cover)
  }
  if(power<n.defense){
    const latest=launchWindow(raid,contestTime),here=outpost===site(w)
    if(!view.network||!latest||!adjacent(raid.to,n.id)||!outpost.sim||outpost.sim.incubation||
        partyAway(w,raid.to)||here&&!power)return ''
    // At a sister nest Atlas shows population, posts and stores. Only
    // visiting reveals which individuals can actually leave on a raid.
    const count=workers(outpost.sim),posts=outpost.defense
    const best=here?power:posts+Math.floor(count/3)
    const add=Math.max(0,n.defense-best),price=5+4*add
    if(count<4||posts+add>3||outpost.sim.sugar<price)return ''
    const need=Math.max(1,n.defense-posts-add)
    const check=here?'':'Check '+target+' for '+need+' free worker'+(need===1?'':'s')+' on Auto. '
    const cost=add?add+' new post'+(add===1?'':'s')+' and a party cost '+price+' sugar. ':'A party costs 5 sugar. '
    return desc(check+cost+'Launch in under '+(window||latest)+'s to '+(window?'keep Red out.':'prevent theft.'))
  }
  if(window)return desc('A win can keep Red out of '+target+'. At most '+window+'s to launch.')
  if(launchWindow(raid,contestTime))
    return desc('Red reaches '+target+' first. A win can prevent theft. Your workers still need cover.')
  return desc('The raid at '+target+' ends first. Protect the entrance now.')
}

function independence(w,n){
  const label='Grant independence to '+n.name+'…'
  if(n!==site(w))return releaseAdvice(w,n)+button('branch:'+n.id,label)
  const route=releaseDestination(w,n)
  if(!route){
    if(n.id==='home')return ''
    const other=w.nodes.find(b=>b!==n&&b.owner==='us'&&b.sim&&!b.sim.over&&!b.sim.incubation)
    return other?desc('To grant independence to '+n.name+', visit '+other.name+' and select '+n.name+' in the Atlas.'):''
  }
  if(route.blocked)return desc('To leave this nest to its workers, wait for its parties, convoys and threats to resolve.')
  return desc('Independence lets this colony direct its own flights. You return to '+route.home.name+'.')+
    releaseAdvice(w,n)+button('branch:'+n.id,label)
}

function choices(w,n,next,view){
  const a=site(w),s=a.sim
  if(n.owner==='us'&&n.sim?.incubation)return desc('The queen has landed. Visit when her first worker emerges.')
  if(n.owner==='us'){
    const at=n===a,route=supplyRoute(w,a.id,n.id)
    const barrier=scentBarrier(w,route)
    const early=at&&!w.unlocked&&!s.incursion&&!s.contact
    const first=at&&n.id==='home'&&ours(w).length===1&&!w.achieved.flight
    const founder=at&&view.workers&&!view.summer?founderLink(w,n):''
    if(!view.network){
      const chamber=n.id!=='home'&&!n.sim.rooms
      return nurseryOrders(w,n)+(at?'':stock(n.sim)+button('visit:'+n.id,'Visit '+n.name,'primary'))+
        (first?openingAtlas(w,n,next):'')+
        (needsShipment(w,n)?button('pantries::'+n.id,'Review sugar aid for '+n.name,'primary'):'')+
        (chamber?firstRoomHTML(n,desc((at?'Back in the yard or nest, press K':'Visit '+n.name)+' to dig for 1 sugar. A chamber opens worker migration.')):'')+
        founder+(at?ecologyHTML(s):'')+
        (at&&w.unlocked?'<details><summary>Sugar reserve</summary>'+reserveControls(a)+'</details>':'')+
        (at&&s.rooms<4?button('planwork:'+a.id,s.buildTo>s.rooms?'Cancel planned chamber':'Plan next chamber · 1 sugar'):'')+
        (at&&w.unlocked?button('defend:'+a.id,'Guard entrance · 4 sugar','',a.defense>=3||s.sugar<4):'')
    }
    return nurseryOrders(w,n)+(first?openingAtlas(w,n,next):'')+(at?'':stock(n.sim))+desc('Chambers '+n.sim.rooms+' · '+n.defense+' guard posts · '+n.sim.stats.delivered+' deliveries')+
      (n.sim.founding&&!n.sim.founding.local?desc(foundingStatus(n.sim)):'')+founder+
      (n.refusal?'<p>Last shipment · '+n.refusal.delivered+' '+n.refusal.kind+' received after a carrier was turned away at '+site(w,n.refusal.to).name+'.</p>':'')+
      (at?ecologyHTML(s)+pledgeHTML(w,a,n)+caretakerHTML(w,n)+
        (early?'<details><summary>Standing orders</summary>':'<small>STANDING ORDERS</small>')+
        (s.welcome?desc('One nursery space held for a worker from '+site(w,s.welcome.from).name+'. Open Lineage to review the introduction.'):'')+
        (s.refuge?desc('Holding '+s.refuge.places+' spaces for '+site(w,s.refuge.from).name+' as the nursery empties.')+button('freeRefuge:'+a.id,'Reopen the nursery'):'')+
        reliefHTML(w,a)+delegateHTML(w,a)+independence(w,n)+
        reserveControls(a)+
        (s.rooms<4?button('planwork:'+a.id,s.buildTo>s.rooms?'Cancel planned chamber':'Plan next chamber · 1 sugar',s.buildTo>s.rooms?'active':''):'')+
        (s.buildTo>s.rooms?desc(chamberStatus(s)):'')+
        button('defend:'+a.id,'Guard entrance · 4 sugar','',a.defense>=3||s.sugar<4)+
        desc('Guard posts strengthen raids. Defense per incoming raid · '+(s.shaft?'2 (two entrances)':'1')+'.')+
        (view.summer?button('lineages','Traits & adaptations'):'')+(early?'</details>':''):
        button('visit:'+n.id,'Visit '+n.name,'primary')+
        scentAdvice(w,barrier)+button('supply:'+n.id,route?(rushAvailable(s)?'Send 6 sugar · 1 packing':'Send 6 sugar')+(barrier?' · 4 arrive':'')+' · '+(supplyTime(route)-(rushAvailable(s)?8:0))+'s'+(route.length>2?' via '+route.slice(1,-1).map(id=>site(w,id).name).join(' → '):'')+crossingDeadline(w,n.id,(supplyTime(route)-(rushAvailable(s)?8:0))):'Route busy or disconnected','',!route||s.sugar<7)+
        migration(w,a,n)+desc('Visiting returns your current worker to colony duty.')+
        delegateHTML(w,n)+caretakerHTML(w,n)+button('aid:'+n.id,a.aid===n.id?'Stop automatic relief':a.respond?'Replace emergency sharing with relief here':'Share surplus with this nest',a.aid===n.id?'active':'')+
        desc('One relief route per nest. Send six when this nest has fewer than seven and '+a.name+' has at least 16.')+
        pledgeHTML(w,a,n)+(adjacent(a.id,n.id)?refugeHTML(w,a,n):'')+independence(w,n))
  }
  if(n.owner==='kin')return stock(n.sim)+caretakerHTML(w,n)+
    desc('This branch governs itself. With six workers, five brood meals and enough stores to keep 12 sugar and 2 protein, it can settle neighboring sites.')+relayNotice(w,n)+
    button('backBranch:'+n.id,'Back this branch instead…','primary')+kinHTML(w,a,n,button,cost)+queenHTML(w,n)
  if(n.owner==='red'){
    const team=muster(a),{party,power,reason,cap,smaller}=team
    const away=partyAway(w,a.id)
    const block=away?'Party still away':reason
    const left=workers(s)-party.length
    const low=!away&&(s.sugar<5||s.sugar===5&&!reason)
    const refuel=low&&adjacent(a.id,n.id)?desc((s.sugar===5?'Contesting now empties the pantry. ':'')+
      'Bring fruit home to '+a.name+' before committing workers.')+
      (view.orders&&s.foods.some(f=>f.seen&&f.kind==='sugar'&&f.amount)?
        button('orders','Fruit trails at '+a.name):''):''
    const near=adjacent(a.id,n.id)
    const timing=counterAdvice(w,n,near&&!block?power:0,view)
    const heat=s.history?.holding&&(left<8||s.sugar-5<3)
    const cost=heat?'Heat watch after launch · '+left+' workers (need 8) · '+(s.sugar-5)+' sugar (need 3). ':''
    const repair=near&&!block&&!timing&&!smaller?repairAdvice(n,power,heat):''
    return desc('Red has '+n.defense+' defense and '+n.stores+' sugar. Each contest reduces defense. At zero the site opens to queens.')+redRegionHTML(n)+
      (near?button('raid:'+n.id,block||'Contest · '+power+' vs '+n.defense+' · 5 sugar'+(heat?' · Heat risk':''),'primary',!!block)+timing+relayNoteAtHome(s)+
        (block?'':smaller?heatChoice(n,a,team,left,timing):
        desc(cost+repair+partyNames(party)+' away for '+(2*contestTime)+'s'+(heat?'':' · '+left+' stay')+(left<6?' · flights stop':'')+'. Arrive in '+contestTime+'s. A win brings back up to two sugar.')+
        desc(party.length+' of '+cap+' places filled by healthy workers on Auto. Guard posts add '+a.defense+' strength.'+
          (power<n.defense?' This party can weaken the site but cannot clear it alone.':''))):desc('Move to a neighboring nest to launch a raid.')+timing)+refuel
  }
  // The live route above already reports the queen's remaining time.
  // A plum departure can take less time than the standard launch.
  const flying=w.trips.some(t=>t.to===n.id&&t.kind==='found')
  const locked=n.id==='house'&&workers(s)<6&&trailPermit(w)?
    'Regular flights need six workers. The plum shortcut is open.':blocked(w,n)
  const weather=view.network&&s.lineage.species==='fungus'?landingWeather(w,n.id,locked?0:duration(n)):undefined
  const context=introduction(s.lineage.species,n.name)
  const c=cost(n)
  const race=redRaceNote(w,n,duration(n))||kinWarning(w,n)?.status
  const recovery=recoveryHTML(w,n)
  const history=n.vacantGround?desc('Earlier foragers may have stripped this site. Scout on landing or save sugar for relief.'):''
  const plan=locked&&n.owner==='wild'&&adjacent(a.id,n.id)&&!flying&&
    !w.trips.some(t=>t.to===n.id&&t.kind==='kin')?cuttingHTML(s,n.id,false,weather):''
  if(recovery&&locked)return recovery+(race?'<p class="alarm">'+race+'</p>':'')+history+plan
  return recovery+(!locked&&!view.compare?button('inspectSite:'+n.id,'Compare flights','compareFlights'):'')+(flying?'':'<small>FROM '+a.name.toUpperCase()+' · '+duration(n)+' SECONDS</small>')+
    (race?'<p class="alarm">'+race+'</p>':'')+history+
    (flying?'':desc('A queen costs '+c.sugar+' sugar and '+c.protein+' protein. '+(s.lineage.species==='guard'?'Regular flights assume worker help. 3/4 places filled. Compare budding below.':'Founding is compressed.')+' Follow to scout a patch and raise the first brood. Delegate and her first worker starts on Auto with one protein in reserve.')+
    (context?desc(context):'')+
    (flightWarning(w,n)?desc(flightWarning(w,n)):''))+
    (locked?'<strong>'+locked+'</strong>'+plan+w.nodes.filter(b=>b.owner==='us'&&b!==a&&adjacent(b.id,n.id)).map(b=>button('visit:'+b.id,'Travel to '+b.name)).join(''):
      '<p>After departure · '+(s.sugar-c.sugar)+' sugar, '+(s.protein-c.protein)+' protein</p>'+
      (s.history?.holding&&s.sugar-c.sugar<3?
        '<p class="alarm">Flying now risks the heat watch. Keep 3 sugar until cooling.</p>':
        s.sugar-c.sugar<6?'<p class="alarm">Low reserve after this flight. Losing the race costs the full investment.</p>':'')+
      cuttingHTML(s,n.id,true,weather)+mateHTML(s,c.protein)+'<small>CHOOSE THE NEXT GENERATION</small><div class="flightOptions">'+founders(s,n.id).map((f,i)=>'<article class="flight plan"><b>'+f.name+'</b><span>'+f.detail+'</span>'+
        button('guideFound:'+i,'Follow queen','primary',false,f.name)+button('found:'+i,'Delegate founding','',false,f.name)+'</article>').join('')+'</div>'+specialHTML(s,n.id,duration(n),weather))
}
export function expeditionHTML(w,id,notice,next,flight=false,view={network:true,summer:true,frontier:false}){
  const map=atlasView(w,view)
  const n=site(w,id),a=site(w)
  const goals=mission(w),goal=goals.find(([id])=>!w.achieved[id])
  // Keep every launch option together when the player explicitly compares.
  // Nearby alerts about occupied or unavailable sites still open the map.
  const compare=view.compare&&!blocked(w,n)
  const chart='<div>'+
    '<div class="mapTabs">'+(view.summer?button('missions',w.won?'Campaign complete':!w.unlocked?'Missions':w.qualified?(w.finale?.title||'Choose your finale'):goal?.[1]||'Campaign', 'chapter')+button('lineages','Lineage'):'')+
    (view.frontier?button(flight?'sharedFlight':'frontier','Shared frontier'):'')+'</div>'+
    '<canvas id="earth" width="1300" height="920" aria-label="Campaign map"></canvas>'+
    '<div class="places">'+map.nodes.map(b=>placeButton(a,b,n)).join('')+'</div>'+
    '</div>'
  return '<div class="expedition'+(compare?' comparing':'')+'">'+(compare?'':chart)+
    '<section class="dispatch">'+(compare?button('site:'+id,'Show map','showMap'):'')+
    '<small>COMMANDING · '+a.name.toUpperCase()+'</small>'+stock(a.sim)+washHTML(w,n)+
    (notice?'<p class="notice">'+notice+'</p>':'')+relayNote(w)+
    (w.bypass?.includes(n.id)?desc('Direct supply trail · '+linkName(w,w.bypass)+
      (w.bypass.every(id=>site(w,id).owner==='us')?' · 25s':' · regain both nests to reopen')):'')+
    map.trips.map(t=>'<div class="moving">'+ (t.special?.label||(t.cargo==='protein'?'Protein':tripNames[t.kind]))+' → '+site(w,t.to).name+' · '+tripClock(w,t)+'<progress max="1" value="'+t.progress+'"></progress></div>').join('')+
    '<hr>'+(n===a?'':'<small>'+names[n.owner].toUpperCase()+'</small><h2>'+n.name+'</h2>'+(n.owner==='us'?'':desc(n.detail)))+(n.id==='coast'?pacificHTML(w):'')+borderHTML(w,n)+shoreAdvice(w,n)+reclaimHTML(w,n)+choices(w,n,next,view)+(view.network&&n.sim?.stats.delivered?button('memory','Trail memories'):'')+
    (view.network?seasonHTML(w):'')+
    (!view.network||!w.unlocked&&!w.log.length?'':'<hr><small>FIELD REPORTS · '+ours(w).length+(ours(w).length===1?' NEST':' NESTS')+'</small>'+
    (w.log.length?w.log.slice(-6).reverse().map(e=>link(e.id,clock(e.time)+' · '+e.text)).join(''):desc(w.unlocked?'Send a mating flight to Rose Garden or Pantry Lane before Red arrives.':'Six workers can send a queen to another site.')))+
    '</section></div>'
}
export function restartHTML(chosen){
  return '<h2>Choose a lineage</h2>'+desc('Choose for the next season. The study sites below are real. The colonies on this California map are imagined.')+
    species.map(v=>button('species:'+v.id,'<b>'+v.name+'</b> · '+studySite(v.id)+'<span>'+v.detail+'</span>','flight '+(chosen===v.id?'active':''))).join('')+
    '<h2>Jump to expansion</h2>'+desc('Replace this save with a colony grown through its first heat wave. Ten workers, two chambers and a queen ready to fly.')+
    button('established','Begin with an established colony','primary')
}
export function missionsHTML(w){
  const hints=[
    'Feed larvae and dig room underground. Six workers can invest in a founding queen.',
    'Send a queen from the atlas. Watch Red’s flights and leave provisions for home.',
    'Choose fruit or aphids. Open the atlas at Rose Garden to give habitat orders.',
    'Enter Pantry Lane from the oak or garden. Manage traffic before humans notice.',
    'Reach the creek from the house or garden. Prepare for floods to open the region.',
    'From Willow Creek choose two of three habitats. A cooler lineage might find refuge in the Sierra.',
    w.achieved.adapt?adaptationResult(w):adaptationAdvice(w),
    {trail:'Draw a route through Orders and keep carriers using it.',guard:'Assign guards to accompany loaded carriers.',seed:'Have workers collect grain before the heat.',fungus:'Keep nurse labor available to tend the fungus.'}[w.species],
    'Send supplies or enable automatic relief. Use two different pairs of nests. Each leg takes 25s and needs an open trail through your territory.'
  ]
  const goals=mission(w)
  const coast=site(w,'coast')
  const history=goals.map(([id,title],i)=>'<div class="milestone"><small>'+
    (w.achieved[id]?'✓ COMPLETE':'CHAPTER '+(i+1))+'</small><b>'+title+'</b>'+desc(id==='practice'?'See your colony practice above.':hints[i])+'</div>').join('')
  return (w.won?'<h2>Your lineage spans California</h2><p>Keep playing, try another lineage, or compete on the frontier.</p>':'')+
    (w.qualified?endingsHTML(w)+pacificHTML(w,coast&&cost(coast))+pathsHTML(w,endingTitle)+'<details><summary>Completed chapters</summary>'+history+'</details>':missionTree(w,goals,pathsHTML(w,endingTitle,trainingAction(w)),history))+
    button('campaign','Back to atlas','primary')
}
export function bloodlineHTML(w){
  const a=site(w),targets=w.nodes.filter(n=>n.owner==='wild'&&adjacent(a.id,n.id))
  return crossingLinks(w)+queenHTML(w,a)+lineageHTML(a.sim,targets,familyHistory(w,a.sim.lineage))+ancestryHTML(w)+button('campaign','Atlas')
}

export function reserveControls(a){
  const s=a.sim,count=workers(s),base=normalReserve(count)
  const target=s.reserve===32?12:32
  const current=s.reserve||base
  // A colony switching from 12 to 32 increases its target even if Auto
  // would have called for 36. Compare with the order currently in effect.
  const effect=next=>next>current?'More trips now, less fruit later':
    next<current?'Less buffer if a trail fails':s.reserve?'Grows with the colony':'Will not grow with the colony'
  const note=s.care?.active&&s.care.stocking?' · temporary until demand eases':s.reserve?'':' · grows with the colony'
  // Quote what twelve whole sugar buy at the current workforce and climate.
  // An existing debt, new workers or a raid can shorten the actual time.
  const low=base===12?effect(12):'~'+pantryTime({...s,sugar:12,energy:0},count)+'s of upkeep'
  return desc(reserveLabel(s)+note)+
    button('reserve:'+a.id,'Fix at '+target+' sugar · '+effect(target))+
    (!s.reserve?button('reserve12:'+a.id,'Fix at 12 sugar · '+low):'')+
    (s.reserve?button('autoReserve:'+a.id,'Resume Auto ('+base+') · '+effect(base)):'')+
    (s.care?.active?desc('Delegated care can raise Auto to 32. Fixed targets stay put.'):'')
}
