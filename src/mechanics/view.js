import {hatchHint} from '../prey.js'
import {rules,terrainRule,habitatRule} from './index.js'
import {descendNatoma,returnSunrise} from '../earth.js'
import hopper from './hopper.view.js'
import web from './webs.view.js'
import kitchen from './kitchen.view.js'
import border from './border.view.js'
import litter from './litter.view.js'
import park from './park.view.js'
import sunrise from './sunrise.view.js'
import shoreline from './shoreline.view.js'

// Only the browser loads this list. Reuse the simulation's applicability
// predicate so stale prompts can never activate a different habitat's keys.
const visuals={hopper,litter,kitchen,windfall:{phase:'route',hint:hatchHint},rose:{...web,hideFood:f=>f.id===3},natoma:{arrive:descendNatoma},park,sunrise:{...sunrise,enter:returnSunrise},shoreline,border}
export const habitatView=s=>visuals[habitatRule(s)?.id]
export const terrainView=s=>visuals[terrainRule(s.mode)?.id]
const views=rules.filter(rule=>visuals[rule.id]).map(rule=>({rule,...visuals[rule.id]}))
// A ground-to-Atlas action changes camera context. Keep these keys ahead
// of walking input and out of the worker's simulation command queue.
const links=views.filter(v=>v.enter)
export function atlasLink(s,a,inside){
  if(!inside&&a)return links.find(v=>v.rule.applies(s)&&v.ready(s,a))
}
export function activeViews(s){
  return views.filter(v=>v.rule.applies(s))
}
export function mechanicKey(s,a,key){
  for(const view of views){
    if(view.key===key&&view.rule.applies(s)&&view.prompt?.(s,a))return view.action
  }
}
// A site goal takes precedence over a long-term migration opportunity.
export function mechanicHint(s,a,phase='field'){
  for(const view of views){
    if(!view.hint||(view.phase??'field')!==phase||!view.rule.applies(s))continue
    const hint=view.hint(s,a)
    if(hint)return hint
  }
}
