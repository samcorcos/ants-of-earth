import {rules,terrainRule} from './index.js'
import {descendNatoma} from '../earth.js'
import hopper from './hopper.view.js'
import litter from './litter.view.js'
import park from './park.view.js'

// Only the browser loads this list. Reuse the simulation's applicability
// predicate so stale prompts can never activate a different habitat's keys.
const visuals={hopper,litter,natoma:{arrive:descendNatoma},park}
export const terrainView=s=>visuals[terrainRule(s.mode)?.id]
const views=rules.filter(rule=>visuals[rule.id]).map(rule=>({rule,...visuals[rule.id]}))
export function activeViews(s){
  return views.filter(v=>v.rule.applies(s))
}
export function mechanicKey(s,a,key){
  for(const view of views){
    if(view.key===key&&view.rule.applies(s)&&view.prompt?.(s,a))return view.action
  }
}
export function mechanicHint(s,a){
  for(const view of views){
    if(!view.rule.applies(s))continue
    const hint=view.hint?.(s,a)
    if(hint)return hint
  }
}
