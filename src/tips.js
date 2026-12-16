import {mismatch} from './culture.js'
import {helping} from './garden-labor.js'
export {helping}
import {nursePath} from './tunnels.js'
const pocket=nursePath.at(-1)
const starter=4
const active=s=>s.lineage?.species==='fungus'
export function fungalMeals(s){
  return active(s)?s.lineage.economy.tips??starter:Infinity
}
// One fungal serving is harvested from a living cultivar. It never replaces the parent crop.
export function harvestTips(s,policy,count=1){
  if(active(s))s.lineage.economy.tips=Math.min(8,fungalMeals(s)+count*(policy==='brood'?2:1))
}
export function useTip(s){
  if(active(s))s.lineage.economy.tips=fungalMeals(s)-1
}
export function leafNeeded(s){
  return active(s)&&fungalMeals(s)<=1&&!s.lineage.economy.garden&&!s.lineage.economy.deep
}
function committed(a){
  return a.tending&&(a.task==='idle'||a.job==='attend'&&['tunnel','home'].includes(a.task))
}
export function relief(s,a,nest){
  if(a.tending)delete a.tending
  if(!active(s)||a.rival||a.visiting||a.role!=='general'||s.sugar<2||fungalMeals(s)>1||!s.lineage.economy.garden||s.lineage.economy.deep)return false
  // A lone independent worker released from moisture duty would otherwise
  // immediately return to the stalled bed whenever the last serving is used.
  if(s.care?.active&&s.care.delegated===false&&mismatch(s)&&!s.ants.some(b=>b!==a&&!b.rival&&!b.visiting))return false
  const staff=s.ants.filter(b=>b!==a&&!b.haul&&b.auto&&!b.rival&&!b.visiting&&(b.role==='nurse'||b.role==='general'&&committed(b))).length
  if(staff>=(mismatch(s)?2:1))return false
  a.tending=true
  if(!a.inside||Math.hypot(a.ux-pocket.x,a.uy-pocket.y)>1)nest(s,a,'attend')
  else {
    a.wait=.5
    a.reason='Tending one crop for the next fungal meal'
  }
  return true
}

export function nurseryProvision(s){
  if(!active(s))return ''
  const tips=fungalMeals(s),e=s.lineage.economy
  const who=e.deep?[]:s.ants.filter(helping)
  const advice=who.length?'General'+(who.length===1?'':'s')+' '+who.map(a=>'#'+a.number).join(' and ')+' on emergency garden duty. Only Nurses can tend a deep bed.':
    leafNeeded(s)?'Bring fruit to collect leaf fragments.':tips<=1?'Assign a Nurse or leave a General on Auto.':''
  return '<p><strong>'+tips+'/8 fungal servings.</strong> Each meal uses one serving plus one protein from stores. '+advice+'</p>'
}

export default {
  id:'cultivar',species:'fungus',applies:active,
  portions:fungalMeals,consume:useTip,feedCrop:leafNeeded,relief
}
