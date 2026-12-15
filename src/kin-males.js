// One haploid male per independent nest's next reproductive opportunity.
// Pausing, changing the destination or opening a panel never rerolls him.
import {son,varying,broodOdds} from './descent.js'
import {links} from './supply.js'
import {cost} from './lineage.js'

// Isolation from the ancestor and overlap with a neighbor are different.
// A split leaves exchanges closed until that nest explicitly allows them.
const open=l=>l&&(l.speciated?l.neighbors===true:l.corridor!==false)
const clamp=x=>Math.max(-1,Math.min(1,x))
const binary=h=>h.toString(2).padStart(4,'0')
const eligible=(n,d)=>{
  const a=n.sim,b=d.sim,l=a.lineage,r=b?.lineage
  return n.owner==='us'&&d.owner==='kin'&&b&&!b.over&&!d.intent&&
    links.some(pair=>pair.includes(n.id)&&pair.includes(d.id))&&
    !a.climate?.closed&&!b.climate?.closed&&open(l)&&open(r)&&l.species===r.species&&
    Math.abs((l.season||0)-(r.season||0))<1&&r.family&&
    b.stats.fed>=(b.lastKinBrood||0)+5&&b.ants.filter(a=>!a.rival&&!a.visiting).length>=6&&
    b.sugar>=16&&b.protein>=5
}
export const canInvite=s=>s.sugar>=12&&s.protein>=3

export function invitations(w,n,valley){
  return w.nodes.filter(d=>eligible(n,d)).map(d=>{
    const s=n.sim,b=d.sim,r=b.lineage,l=s.lineage
    const batch=b.lastKinBrood||0
    const key=b.seed^Math.imul(batch+1,0x76d5ccab)^Math.imul(r.generation,0xa831c66d)
    const male=son(r.family.queen,key)
    const source={id:d.id,name:d.name,seed:b.seed,generation:r.generation,queen:[...r.family.queen],male}
    // Same daughter as the valley flight, same Mendelian draw. Replace her
    // mate. Climate is a population mean, independent of the four size loci.
    const c=structuredClone(valley.candidate)
    c.family={...c.family,local:false,sires:[male],choice:'kin',source}
    // The local baseline includes both parents' climate contribution.
    // An open Valley baseline already assumes a neutral father.
    const prior=l.speciated?l.genes.climate:0
    c.genes.climate=clamp(c.genes.climate+(r.genes.climate-prior)/2)
    c.divergence=Math.round(48*Math.abs(c.genes.climate)+26*Math.abs(c.genes.marker-l.origin))
    c.season=((l.season||0)+(r.season||0))/2
    c.isolation=Math.floor(100*Math.abs(c.season))
    c.speciated=c.isolation===100
    const odds=broodOdds(c.family),upkeep=cost(c.genes.climate,s.habitat)
    return {i:['kin',d.id,b.seed,r.generation,batch,n.id,s.seed,l.generation].join('-'),candidate:c,
      title:d.name+' male',upkeep,odds,expected:upkeep+odds.adjustment,donor:d}
  })
}

export function payInvitation(s,d){
  s.sugar-=2
  d.sim.protein-=1
  d.sim.lastKinBrood=d.sim.stats.fed
}

export function pedigree(f){
  const source=f?.source
  if(!source)return ''
  return source.name+' · Model Gen '+source.generation+' queen '+source.queen.map(binary).join(' / ')+
    ' → son '+binary(source.male)+' · variable loci '+f.before+' → '+varying(f)+'/4'
}
