import {hatchHint as opportunity} from '../prey.js'
import {raidFor,raidClock} from '../raids.js'

function hatchHint(s,a,realm){
  const hint=opportunity(s,a)
  if(!hint||!realm)return hint
  // A race to the hatch can draw the entire defending party outside.
  // Only an announced, live raid at our own exposed entrance takes priority.
  const raid=raidFor(realm)
  const home=realm.nodes.find(n=>n.id===realm.active)
  if(!raid||home?.defense>=(s.shaft?2:1))return hint
  return ['Raid · '+raidClock(s,raid),'A rush can leave the gate open. Press P to call a field party.','groupPanel']
}

export default {phase:'route',hint:hatchHint}
