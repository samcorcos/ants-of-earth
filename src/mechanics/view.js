import {presentations,terrainRule,habitatRule} from './index.js'

// Load views together before the first frame. Promise.all preserves the
// registry order, even if a later file is ready first.
const views=await Promise.all(Array.from(presentations,async ([rule,load])=>{
  const module=await load()
  return {...module.default,rule}
}))
const visuals=new Map(views.map(view=>[view.rule,view]))
export const habitatView=s=>visuals.get(habitatRule(s))
export const terrainView=s=>visuals.get(terrainRule(s.mode))

// A ground-to-Atlas action changes camera context. Keep these keys ahead
// of walking input and out of the worker's simulation command queue.
const screens=new Map(views.filter(v=>v.screen).map(v=>[v.rule.id,v.screen]))
export const mechanicScreen=id=>screens.get(id)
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
export function mechanicHint(s,a,phase='field',realm){
  for(const view of views){
    if(!view.hint||(view.phase??'field')!==phase||!view.rule.applies(s))continue
    const hint=view.hint(s,a,realm)
    if(hint)return hint
  }
}
