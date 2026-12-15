import {shoreNote,shoreGoal} from '../shoreline.js'

export default {phase:'route',hint:shoreGoal}

export function shoreAdvice(w,n){
  const home=w.nodes[0]
  if(home.owner!=='us'||home.sim?.mode!=='natoma')return ''
  const garden=w.nodes.find(a=>a.id==='garden')
  if(!garden||!['wild','us'].includes(garden.owner))return ''
  if(n===home&&w.active==='home'&&home.sim.shoreCrossing)
    return '<p class="detail">'+shoreNote(home,garden)+'</p>'
  if(n!==garden||!['home','garden'].includes(w.active))return ''
  const young=n.owner==='us'&&n.parent==='home'&&n.sim.time<105
  if(!young&&n.owner!=='wild')return ''
  return '<p class="detail">'+shoreNote(home,garden)+
    (young?' Dig a chamber, invite a sister and turn on Protect aphids before the ladybird feeds.':
      ' An early second worker can protect the aphids.')+'</p>'
}
