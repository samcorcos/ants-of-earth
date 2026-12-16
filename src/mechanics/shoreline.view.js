import {shoreNote,shoreGoal} from '../shoreline.js'
import {migrationWalk} from '../greenways.js'
import {parkWeather} from '../park.js'

export default {phase:'route',hint:shoreGoal}

// Keep first-chamber decisions together. This comparison only becomes
// actionable when a daughter has room for a permanent migrant.
function greenwayAdvice(w,a,n){
  if(w.active!=='home'||n.owner!=='us'||!n.sim?.rooms)return ''
  const now=migrationWalk(a,n)
  if(!now)return ''
  const direct=migrationWalk(a,n,'scout'),covered=migrationWalk(a,n,'carrier')
  const distance=km=>km<1?Math.round(km*100)*10+' m':km.toFixed(1)+' km'
  const route=(walk,role,stroke)=>'<p><b>'+role+' · '+walk.seconds+'s</b> · '+stroke+' · '+
    distance(walk.route.km)+' · '+walk.route.percent+'% green</p>'
  return '<details><summary>Walks · Scout '+direct.seconds+'s / Carrier '+covered.seconds+'s</summary>'+
    '<p>'+parkWeather(a.sim.time)+'. Other sisters and groups take the '+(now.covered?'covered':'short')+' trail.</p>'+
    (now.route.bridge?'<p>Both cross the American River at Sunrise.</p>':'')+
    route(direct,'Scout','dashed')+route(covered,'Carrier','solid')+
    '<p>Set a role in Workers, then choose that sister below. Sun slows exposed stretches. Times include passing clouds.</p>'+
    '<p>June 2021 vegetation, imagined trails and compressed time.'+(now.route.inferred?' The bank by this nest is inferred.':'')+'</p></details>'
}

export function shoreAdvice(w,n){
  const home=w.nodes[0]
  if(home.owner==='us'&&home.sim?.mode==='park')return greenwayAdvice(w,home,n)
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
