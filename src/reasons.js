import {reserveTarget} from './economy.js'
import {redGoal} from './red-reserve.js'
import {strong} from './descent.js'
// Describe observable conditions now. Stores and orders can change between
// dispatch and inspection, so avoid inventing a past reason from today's stock.
export function explain(s,a){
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
      return 'The nest fits '+c.capacity+' now. In '+remaining(30)+' seconds of digging she can spend 1 sugar to make space for three more.'
    case 'deposit':
      return 'Her load adds '+(a.load==='sugar'?'2 sugar':'1 protein')+' after '+remaining(3)+' seconds of unloading.'+
        (a.afterDrop?' Your next order is queued.':'')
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
      const partner=s.ants.some(b=>b!==a&&b.rival===a.rival&&b.source===a.source&&
        (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage'))
      if(partner) return 'A sister is coming. Both can carry a share once they meet at the beetle.'
      if(a.auto) return 'This lift needs two. Without a partner on the way she soon returns to colony duties.'
      return 'This lift needs two. Call a sister within '+Math.ceil(a.wait)+' seconds or choose a lighter meal.'
    }
    case 'forage': {
      if(!f?.amount) return 'The patch is empty. This trip ends when she reaches it.'
      const stock=f.kind==='sugar'?c.sugar+' of '+(a.rival?redGoal(s):reserveTarget(s))+' sugar':c.protein+' of 6 protein'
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
      if(a.role==='guard') return 'She waits for an exposed forager. Nearby guards help turn back rivals.'
      if(a.role==='nurse') return hungry+', '+c.protein+' protein stored. She feeds when a meal is available for an untended larva.'
      if(a.role==='scout') return 'She sets off again to find supplies for the carriers.'
      if(a.reason?.startsWith('Supplies inbound'))return stores+' Other workers are on supply trips. She checks again in '+Math.max(1,Math.ceil(a.wait))+'s.'
      return stores+' She checks for new work as stocks and incoming loads change.'
  }
}
