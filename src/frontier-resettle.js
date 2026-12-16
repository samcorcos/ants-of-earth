import {cropName,gateGroups} from '../server/habitat.js'

// Only the selected region has a complete public list of entrances.
// Compare another player's public foothold first, then another offer.
// No cargo, trails, readiness times or hidden orders enter this hint.
export function recoveryGround(s,n){
  const grants=s.me.grants
  if(n.region!==s.region||!grants?.some(g=>g.id===n.id&&g.host===n.owner))return
  const region=s.regions.find(r=>r.id===n.region)
  if(!region?.climate)return
  const nodes=s.nodes.filter(m=>m.region===n.region)
  if(nodes.length!==region.count)return
  const field=gateGroups(nodes).find(g=>g.sites.includes(n.id))
  if(!field)return
  const others=nodes.filter(m=>m.id!==n.id&&m.owner&&m.owner!==s.me.id)
  const residents=others.filter(m=>s.players.some(p=>p.id===m.owner&&!p.ai))
  const peers=residents.length?residents:others.filter(m=>grants.some(g=>g.id===m.id))
  const same=peers.find(m=>field.sites.includes(m.id))
  if(same)return 'Share the '+cropName(region.climate).toLowerCase()+' with '+same.name+'. Race for it when ripe.'
  if(peers.length)return 'Forage on a separate patch from '+peers[0].name+'. Other colonies can still compete here.'
}
