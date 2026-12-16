import hopper from '../hopper.js'
import litter from '../litter.js'
import kitchen from '../kitchen.js'
import rose from '../rose.js'
import natoma from '../natoma.js'
import park from '../park.js'
import sunrise from '../sunrise.js'
import shoreline from '../shoreline.js'
import mesquite from '../mesquite.js'
import windfall from '../windfall.js'
import border from '../border.js'
import tide from '../tide.js'

// Explicit order is part of replay behavior. Views follow this same order.
export const rules=[hopper,litter,kitchen,rose,natoma,park,sunrise,shoreline,mesquite,windfall,border,tide]

// A habitat owns a single one-second clock. Resolve that rule once per
// worker decision, never for each candidate food or for a rival worker.
const habitats=new Map()
export const habitatRule=s=>habitats.get(s.habitat)

// One opening terrain per board. It can limit its pace override to part
// of the yard by returning undefined where the regular heat model applies.
const terrains=new Map()
export const terrainRule=mode=>terrains.get(mode)

// A terrain can teach a route both ways. A local crossing may apply only
// at pickup, even on a board with the ordinary terrain and habitat clock.
const carriers=rules.filter(rule=>rule.carrier)
export function returnCarrier(s,a,f){
  for(const rule of carriers)if(rule.applies(s)){
    const choice=rule.carrier(s,a,f)
    if(choice)return choice
  }
}

const commands=new Map()
const steps=[],afterAge=[]
for(const rule of rules){
  if(rule.mode){
    if(terrains.has(rule.mode))throw Error('Duplicate terrain '+rule.mode)
    terrains.set(rule.mode,rule)
  }
  if(rule.habitat){
    if(habitats.has(rule.habitat))throw Error('Duplicate habitat '+rule.habitat)
    habitats.set(rule.habitat,rule)
  }
  for(const [name,run] of Object.entries(rule.commands??{})){
    if(commands.has(name))throw Error('Duplicate mechanic command '+name)
    commands.set(name,{rule,run})
  }
  if(rule.step)steps.push(rule)
  if(rule.afterAging)afterAge.push(rule)
}

export function handler(s,type){
  const entry=commands.get(type)
  if(entry?.rule.applies(s))return entry.run
}

// One-second surface clock, after worker aging but before trail decay.
// This phase also runs on the home board, which has no habitat clock.
export function afterAging(s){
  for(const rule of afterAge)if(rule.applies(s))rule.afterAging(s)
}

export function stepMechanics(s,dt,notify,command){
  for(const rule of steps)if(rule.applies(s))rule.step(s,dt,notify,command)
}
