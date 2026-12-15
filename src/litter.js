// Physically haul the wet leaf away from the vent. Record only movement
// during this bloom, so interrupted work can resume from the dropped stem.
import {dist,point,route} from './terrain.js'

export const vent={x:1000,y:930}
const margin={x:1150,y:1060}
const active=s=>s.habitat==='forest'&&s.ecology?.phase==='Spore bloom'
const clear=e=>e.vented>=10
const waiting='Going to the damp leaf'
const pulling='Pulling wet litter away from the vent'
const carrier=(s,e)=>s.ants.find(a=>a.id===e.pull)
const work=e=>Math.ceil(10-(e.vented||0))
const stem=e=>e.leaf||vent
export function litterPrompt(s,a){
  if(!active(s)||a.inside)return
  const e=s.ecology
  if(a.load||a.task==='flee'||a.errand)return
  if(clear(e))return e.hand&&!e.practice&&a.task==='idle'&&!a.auto?'Teach + Auto':null
  return e.pull==null?'Pull leaf · '+work(e)+'s':null
}
export function takeLeaf(s,a,command,notify){
  const e=s.ecology
  if(!litterPrompt(s,a))return
  if(clear(e)){
    e.practice=true;e.policy=true;e.ventChoice=true
    a.auto=true
    notify(s,'Shift taught · a single worker can vent with 5 sugar in reserve')
    return
  }
  command(s,{type:'move',...point(stem(e))})
  a.reason=waiting
  e.pull=a.id
}
export function dropLeaf(s){
  const e=s.ecology
  const a=carrier(s,e)
  if(a?.reason===pulling||a?.reason===waiting)
    Object.assign(a,{task:'idle',path:[],target:null,moving:false,reason:'Released the leaf'})
  delete e.pull
  delete e.hauling
}
export function pullStep(s,dt){
  const e=s.ecology,a=carrier(s,e)
  if(!active(s)||!a||a.auto||a.inside||a.load||s.player!==a.id||clear(e))return dropLeaf(s)
  if(!e.hauling){
    if(dist(a,stem(e))<=2&&(a.reason===waiting||a.task==='idle')){
      e.hauling=true;e.leaf=point(a)
      Object.assign(a,{task:'move',path:route(s,a,margin),target:point(margin),reason:pulling})
    }else if(a.reason!==waiting)dropLeaf(s)
    return
  }
  if(a.reason!==pulling||!a.moving)return dropLeaf(s)
  const moved=dist(a,e.leaf)
  e.leaf=point(a)
  e.vented=(e.vented||0)+Math.min(dt,moved/18)
  e.hand=true
}

export {active,clear,stem,work}
export default {
  id:'litter',applies:active,
  commands:{litter:(s,a,c,notify,command)=>takeLeaf(s,a,command,notify)}
}
