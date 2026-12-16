// One line per mechanic. Register the pure rule in replay order. Only
// the client calls a view loader. Both halves ship in the offline page.
export const rules=[]
export const presentations=new Map()
function add(rule,load){
  if(!rule.id||rules.some(r=>r.id===rule.id))throw Error('Invalid mechanic id '+rule.id)
  rules.push(rule)
  if(load)presentations.set(rule,load)
}
import hopper from '../hopper.js'; add(hopper,()=>import('./hopper.view.js'))
import litter from '../litter.js'; add(litter,()=>import('./litter.view.js'))
import kitchen from '../kitchen.js'; add(kitchen,()=>import('./kitchen.view.js'))
import rose from '../rose.js'; add(rose,()=>import('./webs.view.js'))
import natoma from '../natoma.js'; add(natoma,()=>import('./natoma-landing.view.js'))
import park from '../park.js'; add(park,()=>import('./park.view.js'))
import sunrise from '../sunrise.js'; add(sunrise,()=>import('./sunrise.view.js'))
import shoreline from '../shoreline.js'; add(shoreline,()=>import('./shoreline.view.js'))
import mesquite from '../mesquite.js'; add(mesquite)
import windfall from '../windfall.js'; add(windfall,()=>import('./windfall.view.js'))
import border from '../border.js'; add(border,()=>import('./border.view.js'))
import tide from '../tide.js'; add(tide)
import wood from '../wood.js'; add(wood)
import harvester from '../harvester.js'; add(harvester)
import storeroom from '../storeroom.js'; add(storeroom)
import cultivar from '../tips.js'; add(cultivar)
import pacific from '../pacific-pace.js'; add(pacific,()=>import('../pacific-view.js'))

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

// Each lineage can override worker decisions. A ready tray can outlast
// an order, so upkeep depends on its actual stock at the moment of eating.
const species=new Map()
export const speciesRule=s=>species.get(s.lineage?.species)
export const mealPortions=s=>speciesRule(s)?.portions?.(s)??Infinity
export const feedCrop=s=>speciesRule(s)?.feedCrop?.(s)
const stores=rules.filter(r=>r.upkeep)
export const upkeepRule=s=>stores.find(r=>r.applies(s))

// A crossing supersedes the terrain on its own patch.
const overlays=rules.filter(r=>r.overlayPace)
export function groundPace(s,a){
  for(const rule of overlays)if(rule.applies(s))return rule.overlayPace(s,a)
  return terrainRule(s.mode)?.pace(s,a)
}

const commands=new Map()
const steps=[],afterAge=[]
for(const rule of rules){
  if(rule.species){
    if(species.has(rule.species))throw Error('Duplicate worker species '+rule.species)
    species.set(rule.species,rule)
  }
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
