// Ordinary commands on a single seed. Replays include the regional clock.
import {createGame,command,step} from '../src/sim.js'
import {campaign,site,advance} from '../src/campaign.js'
import {initHistory,recordHistory} from '../src/history.js'
import {dump,load} from '../src/save.js'

export function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
export function pack(w){
  const here=site(w)
  const realm={...w,nodes:w.nodes.map(n=>n===here?{...n,sim:undefined}:n)}
  return dump({s:here.sim,realm,muted:true,scents:true})
}
export function restore(raw){
  const {s,realm}=load(raw)
  site(realm).sim=s
  return realm
}
export function opening(end,species='trail'){
  const s=createGame(42,'oak'),w=campaign(s,species)
  initHistory(s)
  const orders=new Map([
    [0,{type:'move',x:1460,y:1060}],[8,{type:'food',id:0}],
    [30,{type:'move',x:740,y:920}],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],
    [300,{type:'dig'}],[360,{type:'auto'}]
  ])
  for(let t=0;t<end;t++){
    if(orders.has(t))command(s,orders.get(t))
    if(t===540){
      const scout=s.ants.find(b=>!b.rival&&b.id!==s.player)
      command(s,{type:'role',id:scout.id,role:'scout'})
    }
    for(let i=0;i<30;i++)tick(w)
  }
  return pack(w)
}
