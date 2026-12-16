import {raiding,raidFor,raidDuration,raidFieldTime} from './raids.js'
import {handOff} from './hand-off.js'
import {guide,leaveJourney,seal,chamberStep} from './founding.js'
import {walkMarkers} from './markers.js'
import {adaptationProof,adapted} from './adaptation.js'
import {chamberStatus} from './staffing.js'
import {rushAvailable} from './trail-path.js'
import {practiceGoal,stepPaths} from './paths.js'
import {parkSeed} from './park.js'
import {prepareSunrise} from './sunrise.js'
import {fallRecord} from './fall.js'
import {reliefOrigin} from './last-shift.js'
import {sharedStep} from './harvest.js'
import {kinFlightStep,holdFlight,resumeFlight} from './kin-flight.js'
import {recordFieldNotes} from './fieldnotes.js'
import {backNursery,repeatBrood,broodClock,sendBrood,sweepBrood} from './brood-relief.js'
import {migrationTime} from './shoreline.js'
import {advancePacific} from './pacific.js'
import {initBorder,challenge,trailPermit} from './border.js'
import {baseSim,eligible,redPlan,prepareFlight,redFlight} from './red-flight.js'
import {turnedAway,introductions} from './estrangement.js'
import {closeRefuge,refugeStep,refugeOrder} from './refuge.js'
import {reliefStep,dedicatedReady} from './relief.js'
import {kinOrder,kinArrival} from './kin-trade.js'
import {caretakerStep,endCaretaking,resumeCaretaking} from './caretaker.js'
import {scentBarrier} from './scent.js'
import {successionStep} from './queens.js'
import {shipmentStops,shipmentReport} from './shipment.js'
import {advanceGround,leaveGround,inheritGround} from './vacant-ground.js'
import {arriveLocal,localRaidStep,redVictim,settleRed,redRegionStep,raidReady,redDeparture,redReturn,contestRed,lostFlight} from './red-region.js'
import {recolonize} from './recolonize.js'
import {severPledges,pledgeStep} from './pledge.js'
import {seasonStep,landingWeather} from './seasons-long.js'
import {hatchFrame,nextFamilySeed} from './descent.js'
import {mobilize,partyNames,returnParty} from './foray.js'
import {departureBlock,depart,arriveSpecial} from './budding.js'
import {recordTrace} from './tracememory.js'
import {endingStep} from './endings.js'
import {arriveParty,withdrawParty} from './incursion.js'
import {livingBranch,migrationRecipient} from './kin-journey.js'
import {readiness,relocate,settle} from './migration.js'
import {stepGroup,standDown} from './groups.js'
// The atlas owns one ordinary simulation per inhabited patch. No simulation
// holds a reference back to the atlas, so a save is a plain JSON tree.
import {createGame,step,surface,afterCredit} from './sim.js'
import {initHistory,recordHistory} from './history.js'
import {prepareHabitat,tickHabitat} from './ecology.js'
import {createLineage,founders,inherit,traits} from './lineage.js'

const places=[
  ['home','Oak Hollow','Raise a workforce under the oak.'],
  ['garden','Rose Garden','Tend aphids or take fruit ahead of the rain.'],
  ['house','Pantry Lane','A rich supply indoors. Traffic draws human attention.'],
  ['creek','Willow Creek','Floodwater divides the meadow. Secure a route to the uplands.'],
  ['desert','Mojave Wash','Trade distance for shelter as the sand heats up.'],
  ['forest','Sierra Grove','Keep the nursery alive through changing moisture.'],
  ['coast','Monterey Dunes','Gather between tides or build a breakwater.']
]
import {links,supplyRoute,supplyTime,supplyArrived} from './supply.js'
export {links}
export const adjacent=(a,b)=>a!==b&&links.some(pair=>pair.includes(a)&&pair.includes(b))
export const site=(w,id=w.active)=>w.nodes.find(n=>n.id===id)
export const workers=s=>s.ants.filter(a=>!a.rival).length
export const ours=w=>w.nodes.filter(n=>n.owner==='us')
export const duration=n=>n.index>=4?75:n.id==='creek'?50:35
export function campaign(s,species='trail'){
  s.habitat='home'
  initBorder(s)
  s.lineage??=createLineage(species,s.seed)
  initHistory(s)
  const nodes=places.map(([id,name,detail],index)=>({id,name,detail,index,owner:index?'wild':'us',defense:0,ready:0}))
  nodes[0].sim=s
  const established=workers(s)>=6
  return {nodes,active:'home',trips:[],time:s.time,tick:Math.round(s.time*30),seed:s.seed,species:s.lineage.species,
    log:[],ledger:[],achieved:established?{opening:true}:{},redAt:Math.max(1080,s.time+80),won:false,unlocked:established}
}
function log(w,text,id){
  w.log.push({time:w.time,text,id})
  if(w.log.length>80)w.log.shift()
  return text
}
// A regroup leader can be fleeing, resting or making the escorted trip.
// Keep her in charge until the party releases her.
const regrouping=s=>s.group?.retry&&s.group.lead===s.player
export function visit(w,id){
  if(id===w.active)return true
  if(site(w,id)?.owner!=='us'||site(w,id).sim?.incubation)return false
  if(w.journey)leaveJourney(w)
  const s=site(w).sim
  if(s&&!s.over&&!regrouping(s)){
    const a=s.ants.find(a=>a.id===s.player)
    handOff(a)
  }
  // Boolean saves delegated only while away. A standing order survives visits.
  if(site(w,id).delegated!=='standing')endCaretaking(site(w,id))
  if(site(w).delegated===true)resumeCaretaking(w,site(w))
  w.active=id
  return true
}
export function cost(n){
  return {sugar:n.index>=4?16:10,protein:n.index>=4?3:2}
}
export function blocked(w,n){
  const a=site(w),s=a.sim
  if(!adjacent(a.id,n.id))return 'Launch from a neighboring nest'
  if(n.owner!=='wild')return 'This site is occupied'
  if(w.trips.some(t=>t.kind==='kin'&&t.to===n.id))return 'An independent queen already has a head start'
  if(w.trips.some(t=>t.kind==='found'&&t.to===n.id))return 'A founder is already on her way'
  if(workers(s)<6)return 'Raise six workers before a flight'
  if(a.ready>w.time)return 'Next queen in '+Math.ceil(a.ready-w.time)+'s'
  if(n.index>=4&&!w.achieved.creek)return 'Meet the creek challenge first'
  const c=cost(n)
  if(s.sugar<c.sugar||s.protein<c.protein)return 'Gather '+c.sugar+' sugar and '+c.protein+' protein'
  return ''
}
function send(w,a,n,kind,seconds,extra={}){
  if((kind==='supply'||extra.kinEndpoint)&&extra.route){
    const barrier=scentBarrier(w,extra.route)
    if(barrier)extra.barrier=barrier
    extra.senderSeed=a.sim.seed
    extra.stops=shipmentStops(w,extra.route)
  }
  if(kind==='found'||kind==='kin'||kind==='red')
    for(const b of w.nodes)if(b.kinHold?.to===n.id)delete b.kinHold
  w.trips.push({from:a.id,to:n.id,kind,start:w.time,duration:seconds,progress:0,...extra})
}
export function leadFlight(w,id,index){
  if(w.journey||index<0||index>2)return 'Choose one regular flight'
  const count=w.trips.length
  const message=launch(w,id,index)
  if(w.trips.length>count)guide(w,w.trips.at(-1))
  return message
}
export function launch(w,id,index,pass=false){
  const a=site(w),s=a.sim,n=site(w,id)
  const reason=pass?(id==='house'&&index===2&&trailPermit(w)?'':'The shortcut is unavailable'):blocked(w,n)
  if(reason)return reason
  if(index===3){
    const blocked=departureBlock(s)
    if(blocked)return blocked
  }
  return foundingFlight(w,a,n,index,pass)
}
function foundingFlight(w,a,n,index,pass){
  const s=a.sim,id=n.id
  const option=founders(s,id)[index===3?2:index]
  if(!option)return 'Choose a founder'
  const c=cost(n)
  // Waiting one tick must not reroll the queen or move a patch of food.
  // The family draw belongs to this mother's next flight. The ground
  // belongs to the site, even if an unrelated colony later settles there.
  n.groundSeed??=n.sim?.groundSeed??n.sim?.seed??(Math.imul(w.seed+1,733)+79*n.index)>>>0
  const familySeed=nextFamilySeed(s)
  s.queensSent=(s.queensSent||0)+1
  const seed=(familySeed+Math.imul(n.index,0x85ebca6b))>>>0
  const lineage=inherit(s.lineage,id,option.id,familySeed)
  delete s.lineage.investment
  const special=index===3?depart(s,a.name):null
  const seconds=pass?26:duration(n)+(special?.delay||0)
  if(pass){s.border.done=true;s.border.took=w.time}
  s.sugar-=c.sugar;s.protein-=c.protein
  delete a.kinHold
  a.ready=w.time+145
  const kin=a.owner==='kin'
  send(w,a,n,kin?'kin':'found',seconds,{lineage,seed,special})
  if(kin)return log(w,a.name+' sent an independent queen to '+n.name+' · '+seconds+'s',id)
  return log(w,(special?.label||'Queen in flight')+' to '+n.name+' · '+seconds+'s',id)
}
function independent(w,n){
  // The Atlas can be opened before its lesson appears. Releasing the only
  // linked daughter must not hide the field reports the player just earned.
  if(n.id!=='home'&&n.sim.rooms&&w.lessons)w.lessons.network=true
  closeRefuge(w,n)
  severPledges(w,n.id)
  for(const other of w.nodes)if(other.aid===n.id)other.aid=null
  endCaretaking(n)
  delete n.delegated
  delete n.firstRoom
  resumeFlight(w,n)
  n.owner='kin'
  resumeCaretaking(w,n)
  n.aid=null
  delete n.respond
  // Don't leave a worker waiting forever for direct controls in an
  // independent nest. Her existing path and any cargo remain intact.
  for(const a of n.sim.ants)if(!a.rival&&!a.grip)a.auto=true
}
// Changing which nest you control cannot abandon a party mid-journey.
// Granting independence from another nest remains a separate choice.
export function leavingBlock(w,n){
  if(w.journey||n.sim.incursion||n.sim.reclaim||
      w.trips.some(t=>t.from===n.id||t.to===n.id||t.route?.includes(n.id)))
    return 'Wait for departing parties, convoys and threats here to resolve first'
}
export function releaseDestination(w,n){
  const home=site(w,'home')
  if(!home||n!==site(w)||n===home)return
  if([n,home].some(b=>b.owner!=='us'||!b.sim||b.sim.over||b.sim.incubation))return
  return {home,blocked:leavingBlock(w,n)}
}
export const convoyMin=7
export function packing(s,route){
  const rush=rushAvailable(s)
  return {cost:rush?7:6,time:supplyTime(route)-(rush?8:0),rush}
}
export function order(w,kind,id,pick){
  const a=site(w),s=a.sim,n=site(w,id)
  if(!n)return 'Choose a site'
  if(kind==='sweepBrood')return sweepBrood(w,n,log)
  if(kind==='backNursery')return backNursery(w,n,pick,send,log)
  if(kind==='feedBrood')return sendBrood(w,n,pick,send,log)
  if(['move1','move3','chooseMigrant','lastShift'].includes(kind)&&n.owner==='us'){
    const a=kind==='lastShift'?reliefOrigin(w,n,pick):site(w)
    if(!a||!adjacent(a.id,n.id))return 'No eligible worker on this route'
    if(kind==='lastShift'){kind='chooseMigrant';pick=pick.id}
    const named=kind==='chooseMigrant'
    const count=named?1:Number(kind.at(-1)),reason=readiness(a,n,count)
    if(reason)return reason
    if(named&&!Number.isInteger(pick))return 'Choose a free sister'
    const party=relocate(a,n,count,named?pick:null)
    if(!party)return 'That worker is no longer free'
    if(named)party.named=true
    const seconds=migrationTime(a,n,named?party.party[0].role:undefined)
    send(w,a,n,'move',seconds,party)
    if(named)return log(w,'Worker '+party.party[0].number+' leaves '+a.name+' for '+n.name+' · '+seconds+'s',n.id)
    return log(w,'Migration to '+n.name+' · '+count+' on the way'+(seconds<40?' · '+seconds+'s':''),n.id)
  }
  if(kind==='manualRoom'&&n.owner==='us'&&n.firstRoom){
    delete n.firstRoom
    return log(w,n.name+' · first chamber left to you. Current work continues.',n.id)
  }
  if(kind==='delegate'&&n.owner==='us'&&!n.sim.over&&w.unlocked){
    delete n.firstRoom
    n.delegated=n.delegated?false:'standing'
    if(!n.delegated)endCaretaking(n)
    else resumeCaretaking(w,n)
    return log(w,n.name+(n.delegated?' · nest care stays on until stopped':' · no new care orders. Sisters finish their current jobs.'),n.id)
  }
  if(kind==='reserve'||kind==='reserve12'||kind==='autoReserve'){
    if(s.care)s.care.stocking=false
    if(kind==='autoReserve'){
      delete s.reserve
      return 'Sugar target follows the workforce again.'
    }
    s.reserve=kind==='reserve12'||s.reserve===32?12:32
    if(s.reserve===32)return 'Keep a fixed target of 32 sugar.'
    return s.focus>=0?'Target 12 sugar. Focus still takes priority.':'Target 12 sugar. Current trips continue.'
  }
  if(kind==='plan'){
    delete a.firstRoom
    s.buildTo=s.buildTo?0:Math.min(4,s.rooms+1)
    return s.buildTo?chamberStatus(s):'Digging left to you.'
  }
  if(kind==='defend'){
    if(a.defense>=3)return 'All three entrances guarded'
    if(s.sugar<4)return 'Need four sugar'
    a.defense++;s.sugar-=4
    return log(w,a.name+' · posted a defense at entrance '+a.defense,a.id)
  }
  if(kind==='freeRefuge'&&a===n){
    delete s.refuge
    return 'New eggs can fill all free spaces'
  }
  if(kind==='refuge')return refugeOrder(w,a,n)
  if(kind==='respond'&&a===n&&a.owner==='us'){
    a.respond=!a.respond
    a.aid=null
    return a.respond?'Sharing spare sugar with whichever pantry will empty first':'Emergency sharing stopped'
  }
  if(kind==='aid'&&a!==n&&n.owner==='us'){
    delete a.respond
    a.aid=a.aid===id?'':id
    return a.aid?'Sending surplus to '+n.name:'Surplus stays here'
  }
  if(kind==='supply'&&a!==n&&n.owner==='us'){
    if(s.sugar<convoyMin)return 'Need seven sugar to pack a convoy'
    const route=supplyRoute(w,a.id,id)
    if(!route)return 'No open route · wait for a convoy or secure the intermediate nests'
    const {rush,cost,time}=packing(s,route)
    s.sugar-=cost
    send(w,a,n,'supply',time,{route})
    return log(w,'Six sugar traveling to '+n.name+(rush?' · express packing cost one sugar':''),id)
  }
  if(kind==='raid'&&n.owner==='red'&&adjacent(a.id,id)){
    if(w.trips.some(t=>t.kind==='raid'&&t.from===a.id||t.kind==='return'&&t.to===a.id))return 'Party still away'
    const team=mobilize(a,pick==='hold')
    if(team.reason)return team.reason
    send(w,a,n,'raid',22,team)
    return log(w,partyNames(team.party)+' contesting '+n.name+' · strength '+team.power,id)
  }
  if(kind==='releaseHere'){
    const route=releaseDestination(w,n)
    if(!route)return 'No managed home to return to'
    if(route.blocked)return route.blocked
    // Resolve this as the same two orders under a paused Atlas. Check
    // the destination before handing off the current worker or her nest.
    if(!visit(w,route.home.id))return 'Cannot return home'
    return order(w,'split',id)
  }
  if(kind==='split'&&a!==n&&n.owner==='us'){
    independent(w,n)
    return log(w,n.name+' now follows its own lineage. Check local care in the Atlas.',id)
  }
  if(kind==='steward'&&n.owner==='kin'&&!n.sim.over&&a.owner==='us'&&!s.over){
    const blocked=leavingBlock(w,a)
    if(blocked)return blocked
    endCaretaking(n)
    holdFlight(w,n)
    n.owner='us'
    visit(w,n.id)
    independent(w,a)
    return log(w,'Following '+n.name+' · '+a.name+' governs itself',n.id)
  }
  if(kind==='reunite'||kind==='exchange')return kinOrder(w,a,n,kind,send,log,cost)
  return 'That route is unavailable'
}
// Standing orders belonged to the colony that fell. Old ruins may still
// have those fields, so clear them again when a fresh queen lands.
function endOrders(w,n){
  for(const key of ['aid','respond','intent','kinHold','warned','refusal','delegated','firstRoom'])delete n[key]
  for(const other of w.nodes)if(other.aid===n.id)other.aid=null
}
function arrive(w,t){
  const n=site(w,t.to),a=site(w,t.from)
  if(t.kinEndpoint)return kinArrival(w,t,n,log)
  if(t.kind==='move'){
    const recipient=migrationRecipient(a,n,t)
    return log(w,settle(a,n,t),recipient?.id??n.id)
  }
  if(t.kind==='found'||t.kind==='kin'){
    if(n.owner!=='wild'){
      if(t.guided)delete w.journey
      // View should open the actual site, even if a different nest is active.
      const who=t.kind==='kin'?'Independent flight failed':'Flight failed'
      const outcome=n.owner==='red'?'Red holds '+n.name+'. Review contest costs or try another site.':
        n.owner==='kin'?'Independent kin hold '+n.name+'. Review the branch or try another site.':
        'Our colony already holds '+n.name+'.'
      return log(w,who+' · '+outcome+arriveSpecial(a,t,null),n.id)
    }
    endOrders(w,n)
    n.groundSeed??=t.seed
    const s=createGame(t.seed,'oak',n.groundSeed)
    s.habitat=n.id;s.lineage=t.lineage
    hatchFrame(s,s.ants[0])
    s.sugar=5;s.protein=1;s.ants[0].auto=true
    const report=arriveSpecial(a,t,s,t.special?.kind==='garden'?landingWeather(w,n.id):undefined)
    // Compressed establishment gives both routes a larva and pupa. Only
    // the bud's two adults physically leave the source colony.
    s.founding={adults:workers(s),brood:s.brood.length,emerged:0,eggs:0,local:0}
    for(const b of s.brood)b.atLanding=true
    if(t.guided)seal(s,w,t)
    initHistory(s);prepareHabitat(s,n.id)
    if(n.id==='creek'&&w.seed===parkSeed)prepareSunrise(s)
    inheritGround(w,n,s)
    Object.assign(n,{sim:s,parent:a.id,owner:'us',born:w.time,ready:w.time+150,defense:0})
    w.ledger.push({special:t.special?.label,id:n.id,name:n.name,parent:a.name,born:w.time,seed:t.seed,lineage:structuredClone(t.lineage)})
    if(t.kind==='kin'){
      n.owner='kin'
      w.ledger.at(-1).independent=true
      return log(w,a.name+' founded an independent nest at '+n.name,n.id)
    }
    n.firstRoom=true
    if(t.guided)return log(w,'Queen digging at '+n.name+' · first worker developing',n.id)
    return log(w,(t.special?.kind==='bud'?'Two sisters at ':'First worker at ')+n.name+' · visit the daughter nest'+report,n.id)
  }
  if(t.kind==='supply'){
    const received=supplyArrived(w,t)
    shipmentReport(w,t,received)
    if(!received)return log(w,'Convoy lost its route to '+n.name,t.from)
    if(t.barrier){
      const first=site(w,t.barrier.from),second=site(w,t.barrier.to)
      const kind=t.cargo||'sugar'
      // One load is lost in the scuffle. Do not multiply the penalty if
      // the route contains additional unfamiliar relays.
      const delivered=kind==='protein'?2:4
      n.sim[kind]+=delivered
      turnedAway(w,t)
      n.refusal={...t.barrier,time:w.time,kind,delivered}
      return log(w,second.name+' turned away a carrier from '+first.name+' · '+n.name+' received '+delivered+' '+kind,n.id)
    }
    delete n.refusal
    if(t.cargo==='protein'){
      n.sim.protein+=3
      return log(w,n.name+' received three protein',n.id)
    }
    n.sim.sugar+=6
    return log(w,n.name+' received six sugar',n.id)
  }
  if(t.kind==='red'){
    if(n.owner!=='wild')return log(w,'Red turned back from '+n.name+lostFlight(a,t),n.id)
    endOrders(w,n)
    n.owner='red';n.defense=2;n.stores=t.from==='home'?3:5
    settleRed(w,n)
    return log(w,'Red settled '+n.name+' · raid to reopen the site',n.id)
  }
  if(t.kind==='return')return log(w,returnParty(n,t),n.id)
  if(t.kind==='raid'){
    const red=n.owner==='red'
    if(red)n.defense=Math.max(0,n.defense-t.power)
    const won=red&&n.defense===0
    const spoils=won?Math.min(2,n.stores):0
    if(red)contestRed(n,won,t.power,w)
    if(t.party){
      send(w,n,a,'return',22,{party:t.party,sourceSeed:t.sourceSeed,spoils})
    }else if(won&&a.owner==='us'){
      // Pre-expedition saves used a single leg with an immediate refund.
      a.sim.sugar+=Math.min(5,n.stores)
    }
    if(!red)return log(w,'No rivals left at '+n.name+' · party turned back',a.id)
    if(won){
      n.owner='wild';n.stores=0
      return log(w,'Red withdrew from '+n.name+' · site open to queens',n.id)
    }
    return log(w,'Red held '+n.name+' · '+n.defense+' defense remains',n.id)
  }
  if(t.kind==='theft'){
    // An old party must never withdraw this site's new visitors.
    if(!n.sim||t.destSeed!=null&&n.sim.seed!==t.destSeed)return redReturn(a,t,'cancel')
    const held=withdrawParty(n.sim,t)
    standDown(n.sim,t)
    if(!livingBranch(n)||!raiding(w,t))return redReturn(a,t,'cancel')
    if(held)return log(w,(n.owner==='kin'?'Kin':'Your workers')+' scattered Red at '+n.name+redReturn(a,t,'scattered'),n.id)
    const guards=n.sim.shaft?2:1
    if(n.defense>=guards){n.defense-=guards;return log(w,'Guards repelled Red at '+n.name+redReturn(a,t,'guarded'),n.id)}
    const amount=Math.min(n.sim.shaft?12:8,n.sim.sugar)
    n.sim.sugar-=amount
    if(t.local)a.sim.rival.sugar+=amount
    else a.stores+=amount
    return log(w,'Red took '+amount+' sugar from '+n.name+redReturn(a,t,'loot',amount),n.id)
  }
}
function red(w,shortcut){
  const yard=site(w,'home')
  const reds=w.nodes.filter(n=>n.owner==='red')
  const sources=[...reds,yard]
  // A returning border scout can prompt an early shortcut. A countdown
  // stays at the origin, so relocating or losing that colony cancels it.
  let base=sources.find(n=>baseSim(n)?.rival.flight)
  if(!base&&shortcut&&eligible(yard)){
    base=yard
    redPlan(base,site(w,'house'),true)
  }
  if(!base&&w.time+1e-6>=w.redAt){
    w.redAt=w.time+185
    let destination
    for(const n of sources){
      const target=w.nodes.find(t=>t.owner==='wild'&&adjacent(n.id,t.id)&&t.index<4)
      if(target&&eligible(n)){
        const r=baseSim(n).rival,price=cost(target)
        if(r.sugar>=price.sugar&&r.protein>=price.protein){
          base=n
          destination=target
          break
        }
        if(!base){base=n;destination=target}
      }
    }
    if(base)redPlan(base,destination)
    if(!base&&reds.length){
      const raider=reds.find(n=>raidReady(n)&&ours(w).some(a=>adjacent(a.id,n.id)))
      const victim=raider&&redVictim(raider,ours(w).filter(a=>adjacent(raider.id,a.id)),w.time)
      if(victim){
        const team=redDeparture(raider,victim.id,w.time)
        send(w,raider,victim,'theft',raidDuration,{...team,field:true,destSeed:victim.sim.seed})
        log(w,'Red raiding '+victim.name+' in '+(raidDuration-raidFieldTime)+'s · '+(team.flank?'last party lost, switching to ':'from ')+team.side+' · guard an entrance',victim.id)
      }
    }
  }
  if(!base)return
  const s=baseSim(base),p=s.rival.flight,target=site(w,p.to)
  // A departure closes our own plum offer. It cannot tell Red to turn
  // back. An occupied site or a newer report from Red's carriers can.
  if(target.owner!=='wild'||p.shortcut&&s.border?.red?.strength!==3){
    delete s.rival.flight
    return
  }
  const price=cost(target)
  if(!prepareFlight(base,price,surface))return
  const flight=redFlight(base,price,p.shortcut)
  if(!flight)return
  if(p.shortcut){s.border.redLaunch=s.time;s.border.done=true}
  const eta=p.shortcut?26:duration(target)+(flight.fast?0:15)
  send(w,base,target,'red',eta,flight)
  w.redAt=w.time+185
  log(w,'Red queens heading for '+target.name+' · '+eta+'s'+(flight.fast?' · spent two extra sugar after losing a race':p.shortcut?' · three plum marks':''),target.id)
}
export function mission(w){
  const own=ours(w)
  const economy=own.map(n=>n.sim.lineage.economy)
  const [field,goal,label]={
    trail:['runs',12,'Deliver along marked trails'],guard:['escorts',6,'Bring escorted loads home'],
    seed:['grain',20,'Gather grain during each worker’s shift'],fungus:['harvest',5,'Harvest fungus crops']
  }[w.species]
  const count=economy.reduce((sum,e)=>sum+(e?.[field]||0),0)
  return [
    ['opening','Raise six workers',own.some(n=>workers(n.sim)>=6)],
    ['flight','Establish a second nest',own.length>=2],
    ['garden','Master Rose Garden',site(w,'garden').sim?.ecology?.success],
    ['house','Supply Pantry Lane safely',site(w,'house').sim?.ecology?.success],
    ['creek','Survive Willow Creek',site(w,'creek').sim?.ecology?.success],
    ['regions','Adapt in two distant regions',own.filter(n=>n.index>=4&&n.sim.ecology?.success).length>=2],
    ['adapt','Raise wet and dry branches',adapted(w)],
    practiceGoal(w)||['legacy',label+' · '+count+'/'+goal,count>=goal],
    ['network','Deliver three convoys · '+(w.deliveries||0)+'/3 · '+(w.routes?.length||0)+'/2 routes',w.deliveries>=3&&w.routes?.length>=2]
  ]
}
function second(w){
  if(w.path)stepPaths(w,log)
  const shortcut=challenge(w)
  seasonStep(w,log)
  recolonize(w,log)
  for(const n of w.nodes){
    if(n.sim?.incubation)continue
    broodClock(w,n)
    recordFieldNotes(w,n)
    successionStep(w,n,log)
    caretakerStep(w,n,log)
    if(n.owner==='kin'||n.intent||n.kinHold)kinFlightStep(w,n,cost,foundingFlight,log)
    if(n.sim?.harvestSeat)sharedStep(w,n,order,log)
    if(n.owner!=='us')continue
    const s=n.sim,target=site(w,n.aid)
    if(s.pledge)pledgeStep(w,n,send,log,surface)
    if(n.aid&&dedicatedReady(w,n,target)){
      const route=supplyRoute(w,n.id,n.aid)
      if(route){
        s.sugar-=6
        send(w,n,target,'supply',supplyTime(route),{route})
      }
    }
    if(s.sugar===0&&!n.warned){
      n.warned=true
      if(n.id!==w.active)log(w,n.name+' has run out of sugar',n.id)
    }else if(s.sugar>=4)n.warned=false
  }
  // Dedicated shipments and emergency sugar relief take priority.
  reliefStep(w,send)
  for(const n of w.nodes)if(n.sim?.nurseryAid)repeatBrood(w,n,send,log)
  refugeStep(w,send,log)
  introductions(w,send,log)
  if(w.unlocked||site(w,'home').sim.rival.seen)red(w,shortcut)
  localRaidStep(w,send,log)
  if(!w.unlocked&&ours(w).some(n=>workers(n.sim)>=6)){
    w.unlocked=true
    if(!w.trips.some(t=>t.kind==='found')&&!w.achieved.flight){
      const target=w.nodes.find(n=>!blocked(w,n))
      if(target)log(w,'A queen can fly · choose a site in Atlas',target.id)
      else log(w,'Six workers · check flight requirements in Atlas',w.active)
    }
  }
  const goals=mission(w)
  if(!w.achieved.adapt&&goals.find(([id])=>id==='adapt')[2])w.adaptationRecord=adaptationProof(w)
  for(const [id,,met] of goals)if(met)w.achieved[id]=true
  if(!w.won&&!w.qualified&&goals.every(([id])=>w.achieved[id])){
    w.qualified=true
    log(w,'Choose a final challenge · open Missions',w.active)
  }
}
// Called after the currently viewed patch has stepped and recorded its history.
export function advance(w,dt){
  advanceTick(w,dt)
  // No controllable workers remain while a queen is aloft. Resolve the
  // journey, including competing flights, before declaring extinction.
  if(site(w).sim?.over){
    const start=w.time
    while(site(w).sim?.over&&w.trips.some(t=>t.kind==='found'))advanceTick(w,dt)
    if(site(w).sim?.over){
      const refuge=w.nodes.filter(n=>n.owner==='kin'&&!n.sim.over).sort((a,b)=>workers(b.sim)-workers(a.sim))[0]
      if(refuge){
        w.active=refuge.id
        endCaretaking(refuge)
        refuge.owner='us'
        log(w,'Kin at '+refuge.name+' took in the surviving lineage',refuge.id)
      }
    }else if(w.time>start)log(w,'After '+Math.ceil(w.time-start)+'s in flight, the last queen landed at '+site(w).name,w.active)
  }
}
function advanceTick(w,dt){
  w.tick++;w.time+=dt
  const j=w.journey
  if(j)j.wind=(j.wind||0)+(Number(j.scout===3)-(j.wind||0))*Math.min(1,dt*2)
  for(let i=0;i<w.nodes.length;i++){
    const n=w.nodes[i]
    if(n.owner==='red'){redRegionStep(w,n,dt,log);continue}
    if(n.owner==='wild'&&n.vacantGround){advanceGround(w,n);continue}
    const s=n.sim
    if(!s||s.over||n.owner!=='us'&&n.owner!=='kin')continue
    if(s.incubation){
      if(chamberStep(w,n))log(w,'First worker at '+n.name+' · the first meals decide her sisters',n.id)
      continue
    }
    // The foreground records immediately after step(), before food bonuses,
    // habitat changes or defenses. Use the same heat and pantry sample here.
    const party=n.id!==w.active&&regrouping(s)?s.group:null
    if(n.id!==w.active){
      step(s,dt)
      recordHistory(s)
    }
    if(s.pledge?.washout)walkMarkers(w,s.pledge.washout,s,surface)
    stepGroup(s,dt,s.gateWatch?.size||s.group?.wave?raidFor(w,n.id):null)
    // A survivor may already be leading another task after a loss.
    if(party&&s.group!==party)handOff(s.ants.find(a=>a.id===party.lead))
    recordTrace(w,n)
    traits(s,dt,afterCredit)
    if(n.id!=='home')tickHabitat(s,dt)
  }
  advancePacific(w,dt,log)
  for(const t of w.trips){
    // A 50s crossing takes 1500 ticks. Recover the start tick for freight
    // already on the road and keep its ETA even if the trial ends in transit.
    if(t.kind==='supply'&&w.finale?.relay&&w.finale.status==='running')
      t.relayStart??=w.tick-Math.round((w.time-t.start)*30)
    t.progress=Math.min(1,t.relayStart==null?(w.time-t.start)/t.duration:(w.tick-t.relayStart)/(30*t.duration))
    if(t.field&&!t.raiders&&t.progress>=1-raidFieldTime/t.duration&&t.progress<1){
      const n=site(w,t.to)
      if(livingBranch(n)&&raiding(w,t)){
        if(!arriveLocal(n.sim,t))arriveParty(n.sim,t)
        log(w,'Red at '+n.name+(n.owner==='kin'?' · kin defend the entrance':' · intercept at the glowing entrance'),n.id)
      }
    }
    if(t.progress===1)arrive(w,t)
  }
  if(w.trips.length)w.trips=w.trips.filter(t=>t.progress<1)
  for(const n of w.nodes){
    if(n.sim?.over&&['us','kin'].includes(n.owner)){
      severPledges(w,n.id)
      closeRefuge(w,n)
      const fall=fallRecord(w,n)
      endOrders(w,n)
      leaveGround(w,n,n.sim)
      n.owner='wild';n.defense=0
      let entry=w.ledger.find(l=>l.id===n.id&&l.seed===n.sim.seed&&!l.ended)
      if(!entry){
        entry={id:n.id,name:n.name,parent:'Founding nest',born:0,seed:n.sim.seed,lineage:structuredClone(n.sim.lineage)}
        w.ledger.push(entry)
      }
      entry.fall=fall
      entry.ended=w.time
      entry.lastLineage=structuredClone(n.sim.lineage)
      log(w,n.name+' fell',n.id)
    }
  }
  if(!site(w).sim||site(w).sim.over){
    const heir=ours(w).find(n=>!n.sim.incubation)||ours(w)[0]
    if(heir){
      if(heir.sim.incubation)chamberStep(w,heir,true)
      w.active=heir.id
      if(w.journey&&w.journey.from!==heir.id)leaveJourney(w)
    }
  }
  if(w.tick%30===0)second(w)
  // A trial can start between global seconds. Check it after arrivals, on
  // whole seconds measured from its own start. Ties go to the carrier.
  if(w.qualified&&!w.won&&w.finale?.status==='running'&&(w.tick-w.finale.start)%30===0)endingStep(w)
}
