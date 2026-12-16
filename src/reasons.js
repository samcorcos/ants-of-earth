import {workTime} from './tunnels.js'
import {onCacheWatch} from './relay-duty.js'
import {gardenDuty,bedWorkers,workingBed} from './garden-labor.js'
import {mismatch,moistureAdvice} from './culture.js'
import {reserveTarget} from './economy.js'
import {redGoal} from './red-reserve.js'
import {strong} from './descent.js'
import {onErrand,waitForHelp,relayPicker} from './staffing.js'
import {inboundLift,pendingHelper} from './lift-call.js'
import {carriedReport,extraDew} from './recruit.js'
import {patrolAdvice} from './wood.js'
import {habitatRule} from './mechanics/index.js'

function posting(s,a){
  if(a.task!=='idle'||a.role!=='guard'||!a.auto)return
  const post=habitatRule(s)?.guardPost?.(s,a)
  if(post&&a.reason===post.label)return post
}

// A temporary increase by the keeper expires when demand eases. Choosing
// the same number by hand instead makes it a standing player order.
export function reserveLabel(s){
  const mode=s.care?.stocking&&s.reserve===32?'Delegated':s.reserve?'Fixed':'Auto'
  return mode+' target '+reserveTarget(s)+' sugar'
}

// An idle worker checks demand every few seconds. The last carrier can
// unload or be recalled between checks. Report only what is observable now.
export function reservePause(s,a){
  // Her saved reason describes the instant she reached the beetle. A
  // partner may have answered, taken another order or lost her load since.
  if(!a.rival&&a.task==='waiting'){
    if(!s.foods[a.source]?.amount)return {label:'Patch empty',why:'The last portion is gone'}
    const b=inboundLift(s,a)
    if(b)return report(b,'coming to help lift the beetle')
    const carrier=pendingHelper(s,a)
    if(carrier)return {label:'Waiting for #'+number(carrier),why:'Worker '+number(carrier)+' will unload '+carrier.load+' before helping'}
    return {label:'Waiting for help',why:'The beetle needs a second worker'}
  }
  if(a.role==='guard')return posting(s,a)
  if(gardenDuty(s,a))return {label:'Tending emergency crop',why:'Refilling the fungal reserve for brood meals'}
  // Idle describes movement. An assigned Nurse can still be maintaining
  // a crop. Report the whole bed without claiming which sister grew it.
  if(a.task==='idle'&&a.role==='nurse'&&s.lineage?.species==='fungus'&&workingBed(s,a)){
    const e=s.lineage.economy
    if(!e.deep&&!e.garden)return {label:'Garden needs leaves',why:'Bring fruit for the next fungal crop'}
    if(mismatch(s)&&bedWorkers(s)<2)
      return {label:'Tending moisture',why:'Growth stopped. '+moistureAdvice(s)}
    const label=(e.deep?'Deep bed':'Garden')+' · '+Math.floor(100*(e.deep?.progress??e.progress))+'% grown'
    return {label,why:label+(e.deep?' · '+Math.floor(e.deep.mold)+'% mold':'')}
  }
  if(a.rival||!a.auto||a.task!=='idle'||!(a.reason?.startsWith('Supplies inbound')||a.reason?.startsWith('Reserves full')))return
  const goal=reserveTarget(s)
  if(s.sugar>=goal&&s.protein>=6)return {label:'Reserves full',why:'Both pantry targets are met'}
  const needed=kind=>kind==='sugar'?s.sugar<goal:kind==='protein'&&s.protein<6
  let outbound,waiting
  for(const b of s.ants){
    if(b===a||b.rival||b.visiting)continue
    if(b.load){
      if(!needed(b.load))continue
      const unloading=b.task==='deposit'
      const home=b.task==='home'&&!relayPicker(s,b)||b.task==='tunnel'&&b.job==='deposit'
      const verb=unloading?'unloading':home?'bringing':'carrying'
      return report(b,verb+' '+b.load+(home?' home':''))
    }
    const f=s.foods[b.source]
    if(!f?.amount||!needed(f.kind))continue
    if(b.task==='waiting')waiting??=b
    if(b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage')outbound??=b
  }
  if(outbound)return report(outbound,'heading to '+s.foods[outbound.source].name)
  if(waiting)return report(waiting,'waiting for help at heavy prey')
  return {label:'Checking stores',why:'No active trip covers the shortfall'}
}
const number=b=>String(b.number??b.id+1).padStart(2,'0')
function report(b,verb){
  return {label:'Waiting for #'+number(b),why:'Worker '+number(b)+' is '+verb}
}

// Describe observable conditions now. Stores and orders can change between
// dispatch and inspection, so avoid inventing a past reason from today's stock.
export function explain(s,a){
  const duty=describe(s,a)
  const report=carriedReport(s,a)
  return report?duty+' '+report:duty
}
function describe(s,a){
  if(onCacheWatch(s,a)&&a.task!=='flee'){
    const pay=s.lineage?.economy?.policy==='escort'?' The watch itself earns no escort sugar.':''
    return 'Her post deters scouts only while she is nearby. She returns home for recovery or an entrance alarm.'+pay
  }
  const care=patrolAdvice(s,a)
  if(care)return care
  if(s.habitat==='garden'&&a.id===s.ecology?.staff&&onErrand(a))
    return 'She protects the rose instead of gathering food or feeding brood. Release her in the Atlas to resume her usual work.'
  const c=a.rival?s.rival:s
  const f=s.foods[a.source]
  const job=a.task==='tunnel' ? a.outbound?.job||a.job : a.task==='home' ? a.job : a.task
  const remaining=seconds=>Math.ceil(seconds*(1-(a.task===job?a.progress:0)))
  const hungry=c.larvae===1?'1 hungry larva':c.larvae+' hungry larvae'
  const stores=c.sugar+' sugar and '+c.protein+' protein in store.'
  switch(job){
    case 'feed':
      return hungry+', '+c.protein+' protein stored. Feeding takes '+remaining(6)+' more seconds of work and uses 1 protein per larva.'
    case 'attend':
      return hungry+', '+c.protein+' protein stored. She stays in the nursery until a larva needs a meal and protein is available.'
    case 'dig':
      return 'The nest fits '+c.capacity+' now. In '+remaining(workTime(s,'dig',a.rival))+' seconds of digging she can spend 1 sugar to make space for three more.'
    case 'deposit': {
      const caller=s.liftCall?.helper===a.id&&s.ants.find(b=>b.id===s.liftCall.caller)
      const helping=caller&&pendingHelper(s,caller)===a
      return 'Her load adds '+(a.load==='sugar'?'2 sugar':'1 protein')+' after '+remaining(workTime(s,'deposit'))+' seconds of unloading.'+
        (helping?' She’ll help Worker '+number(caller)+' lift the beetle next.':a.afterDrop?' Your next order is queued.':'')
    }
    case 'visit':
      return 'You sent her to the queen. The trip ends in the royal chamber.'
    case 'enter':
      return 'She stops in the pantry. '+stores
    case 'exit':
      return 'She stops at the nest entrance on the surface.'
    case 'flee':
      return 'She runs to the entrance. Resting near home restores her strength, now '+Math.round(100*a.health)+'%.'
    case 'guard':
      return 'She answered a call. She can help lift prey or stand by for '+Math.ceil(a.wait)+' more seconds.'
    case 'assist':
      return 'She answers your call, then stands by for up to 20 seconds to help with heavy prey.'
    case 'escort':
      if(a.relieveAt!=null)return 'With supplies covered, she guards a returning carrier for up to 15 seconds.'
      return 'A nearby ally can tip a fight. She follows a forager until the worker is safe or another needs protection.'
    case 'shadow':return 'She keeps a gap behind the rival until she loses sight or you give another order.'
    case 'scout':
      return a.role==='scout'
        ? 'She searches for new supplies and shares finds with carriers. Each discovery or destination starts a fresh search.'
        : 'She checks for new supplies before the next trip. She can return to other work when she reaches her destination or finds food. '+stores
    case 'waiting': {
      if(!f?.amount)return 'No lift is needed.'
      if(inboundLift(s,a))return f.amount<2?'Only one portion remains.':'Both can carry a share if they meet here.'
      if(pendingHelper(s,a))return 'The call lasts up to '+Math.ceil(s.liftCall.until-s.time)+' more seconds.'+(a.id===s.player?' C cancels.':'')
      if(!s.ants.some(b=>b!==a&&b.rival===a.rival))return 'She’s alone. Choose a lighter meal for now.'
      if(a.id===s.player){
        const cue=waitForHelp(s,a)
        if(cue)return cue[1]
        return 'Press C to call a sister.'+(a.auto?' Auto moves on soon.':' She waits up to '+Math.max(0,Math.ceil(a.wait))+' more seconds.')
      }
      return a.auto?'Without a partner she soon returns to colony duties.':'She waits up to '+Math.max(0,Math.ceil(a.wait))+' more seconds.'
    }
    case 'forage': {
      if(!a.rival&&a.auto&&!a.haul&&extraDew(s,f))
        return 'Extra collecting is on. A report of 4 drops can delay the search for new food. She checks the count on arrival.'
      if(!f?.amount) return 'The patch is empty. This trip ends when she reaches it.'
      const stock=f.kind==='sugar'?c.sugar+' of '+(a.rival?redGoal(s):reserveTarget(s))+' sugar':c.protein+' of 6 protein'
      const news=a.outbound?.reason||a.reason
      if(news?.includes(' agree · '))return 'Two workers reported rich fruit. Up to three recruits can follow their trail. The pantry holds '+stock+'.'
      if(news?.startsWith('Changing trails after'))return 'She chose another reported patch. Red may have moved since the sighting. The pantry holds '+stock+'.'
      if(news?.startsWith('Your haul shift'))return 'A haul shift takes priority over gate reports. Change her job to redirect her now.'
      const motive=!a.auto?'Your harvest order takes priority.':c.focus===f.id?'The colony is focused here.':
        'The pantry holds '+stock+' toward its reserve.'
      return motive+' '+(f.heavy?strong(a)?'She can lift this prey alone.':'She needs a partner to lift this prey.':'She returns with one load if food remains.')
    }
    case 'move':
      if(a.auto&&a.role==='scout'&&a.reason?.startsWith('Returning to recruit'))
        return 'She has inspected a patch. Reaching either entrance will let sisters act on what she found.'
      return a.auto&&a.role==='guard'?'She returns to the entrance to wait for another forager.':'She stops at the selected destination.'
    case 'drive':
      return 'Release the movement keys to stop. You can also click a destination.'
    default:
      if(!a.auto) return a.load?'Send her home to unload or release her to colony duties.':'She waits for your next order. Choose Auto to let her find work.'
      if(a.role==='guard') return posting(s,a)?.detail??'She waits for an exposed forager. Nearby guards help turn back rivals.'
      if(a.role==='nurse') return hungry+', '+c.protein+' protein stored. She feeds when a meal is available for an untended larva.'
      if(a.role==='scout') return 'She sets off again to find supplies for the carriers.'
      if(gardenDuty(s,a))return mismatch(s)&&bedWorkers(s)<2?
        'Growth is stopped. Assign a Nurse and wait for her to reach the nest.':
        'She stays a General while helping an ordinary crop. Only assigned Nurses can tend a deep bed.'
      if(reservePause(s,a))return c.sugar+'/'+reserveTarget(s)+' sugar and '+c.protein+'/6 protein in store. Next check in '+Math.max(1,Math.ceil(a.wait))+'s.'
      return stores+' She checks for new work as stocks and incoming loads change.'
  }
}
