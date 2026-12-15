import hopper from '../hopper.js'
import litter from '../litter.js'

// Explicit order is part of replay behavior. Views follow this same order.
export const rules=[hopper,litter]

const commands=new Map()
const steps=[]
for(const rule of rules){
  for(const [name,run] of Object.entries(rule.commands??{})){
    if(commands.has(name))throw Error('Duplicate mechanic command '+name)
    commands.set(name,{rule,run})
  }
  if(rule.step)steps.push(rule)
}

export function handler(s,type){
  const entry=commands.get(type)
  if(entry?.rule.applies(s))return entry.run
}

export function stepMechanics(s,dt,notify,command){
  for(const rule of steps)if(rule.applies(s))rule.step(s,dt,notify,command)
}
