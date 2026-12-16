import {shoreNote,shoreGoal} from '../shoreline.js'
import {migrationWalk,previewWalk} from '../greenways.js'
import {readiness} from '../migration.js'
import {riverStart} from '../river-plan.js'
import {parkWeather} from '../park.js'

export default {phase:'route',hint:shoreGoal}

function greenwayAdvice(w,home,n){
  const a=w.nodes.find(p=>p.id===w.active)
  const direct=previewWalk(a,n)
  if(!direct)return ''
  const distance=km=>km<1?Math.round(km*100)*10+' m':km.toFixed(1)+' km'
  if(n.owner==='wild')return '<p class="detail">Dig a chamber after landing. The short walk from '+
    riverStart(home.sim.seed).name+'’s modeled bank is '+
    distance(direct.route.km)+(direct.route.bridge?' via the Sunrise crossing.':' on this side of the American River.')+'</p>'
  const now=migrationWalk(a,n),covered=migrationWalk(a,n,'carrier'),ready=!readiness(a,n,1)
  const route=(walk,role,stroke)=>'<p><b>'+role+' · '+walk.seconds+'s</b> · '+stroke+' · '+
    distance(walk.route.km)+' · '+walk.route.percent+'% green</p>'
  return '<details><summary>Walks · Scout '+direct.seconds+'s / Carrier '+covered.seconds+'s</summary>'+
    '<p>'+parkWeather(home.sim.time)+'. Other sisters and groups take the '+(now.covered?'covered':'short')+' trail.</p>'+
    (now.route.bridge?'<p>Both cross the American River at Sunrise.</p>':'')+
    route(direct,'Scout','dashed')+route(covered,'Carrier','solid')+
    '<p>Sun slows exposed stretches. Times include passing clouds.'+
      (ready?' Set a role in Workers, then choose that sister below.':'')+'</p>'+
    (ready&&n.id==='garden'&&n.sim.ecology?.policy&&!n.sim.ecology.success?
      '<p>A Scout still scouts on arrival. Switch her to General in Workers so she can collect honeydew.</p>':'')+
    '<p>June 2021 vegetation, imagined trails and compressed time.'+(now.route.inferred?' The bank by this nest is inferred.':'')+'</p></details>'
}

export function shoreAdvice(w,n){
  const home=w.nodes[0]
  if(home.owner!=='us')return ''
  if(home.sim?.mode!=='natoma')return greenwayAdvice(w,home,n)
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
