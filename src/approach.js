// The same reach is used for the label, the E key and a mouse pickup.
import {dist} from './terrain.js'

export function atFood(s,a){
  if(!a||a.inside||a.load)return
  return s.foods.find(f=>f.seen&&f.amount&&dist(f,a)<80)
}

export function pickupGoal(s,a){
  if(s.issued!==1||s.habitat!=='home'||s.mode!=='oak'||a.auto||a.haul||a.grip||
    a.afterDrop||a.inspecting||a.task!=='idle'&&a.task!=='drive')return
  const f=atFood(s,a)
  if(!f||f.heavy)return
  return [f.name+' · '+f.amount+' left',
    'Press E for one load of '+f.kind+', or click the food to repeat.'+
    (f.taught?'':' Bring it home to teach the trail.'),'pickupOnce:'+f.id]
}

// A worker steering toward a patch can cross its label from any direction.
// Reserve space for her body and the progress bar, even at survey zoom.
export function clearWorkerLabel(at,x,y,width,zoom,height){
  const radius=Math.max(20,32*zoom)
  if(Math.abs(at.x-x)>width/2+radius||Math.abs(at.y-y)>radius+18)return y
  const above=at.y-radius-20,below=at.y+radius+20
  if(below>height-108)return above
  return above<98||y>at.y?below:above
}
