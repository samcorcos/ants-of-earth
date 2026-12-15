// node tests/honeydew-pairs.js  —  four late cohorts, paired by visible links.
// Use the same recommended landings as frontier-crowd.js. No hand-picked sites.
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'
import {journey} from '../server/corridor.js'

const day=86400
export function populate(seed){
  const w=createRegion(seed)
  advance(w,day)
  for(let i=0;i<12;i++){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:snapshot(w,p,'home').me.landing.id})
    apply(w,p,{type:'outpost',enabled:true})
  }
  return w
}

function match(w){
  const used=new Set(),pairs=[]
  for(const p of w.players.filter(p=>!p.ai)){
    if(used.has(p.id))continue
    const s=snapshot(w,p,'home'),a=s.nodes.find(n=>n.owner===p.id)
    const b=a.links.map(id=>s.nodes.find(n=>n.id===id)).find(n=>n.owner && n.region===a.region &&
      !used.has(n.owner) && s.players.some(o=>o.id===n.owner && !o.ai))
    if(!b)continue
    used.add(p.id)
    used.add(b.owner)
    pairs.push([a,b].map(n=>({id:n.owner,site:n.id})))
  }
  return pairs
}

function compare(w,pairs,mode){
  const person=r=>w.players[r.id-1]
  const send=(r,cmd)=>apply(w,person(r),cmd)
  const rows=pairs.flat()
  let trips=0
  if(mode!=='idle'){
    for(const [a,b] of pairs){
      send(a,{type:'offer',to:b.id})
      send(b,{type:'accept',to:a.id})
    }
    for(let i=0;i<5;i++){
      advance(w,2)
      for(const [a,b] of pairs){
        const root=[4,5,6,0],moss=[1,2,3,6,0]
        for(const [r,step] of [[a,moss[i]],[b,root[i]]]){
          if(step!=null)send(r,{type:step?'scout':'teach',step,to:r.site})
        }
      }
    }
    if(mode==='tend')for(const [a,b] of pairs){
      send(a,{type:'tend',from:a.site,to:b.site,partner:b.id})
      send(b,{type:'tend',from:b.site,to:a.site,partner:a.id})
    }
  }
  // Emergency supply can respond to visible siege or incoming claims only.
  function help(a,b){
    const s=snapshot(w,person(a),'home')
    const from=s.nodes.find(t=>t.id===a.site),to=s.nodes.find(t=>t.id===b.site)
    if(from?.owner!==a.id || to?.owner!==b.id || from.guard<11 || s.me.stock<11 || to.guard>9)return
    const inbound=s.routes.filter(r=>r.to===b.site)
    if(inbound.some(r=>r.type==='supply'))return
    const eta=s.tick+journey(from,to)
    const claims=inbound.filter(r=>r.type==='claim')
    if(to.guard<5 && claims.some(r=>r.arrival<=eta))return
    if(to.siegeUntil>s.tick || claims.length){
      send(a,{type:'supply',from:a.site,to:b.site})
      trips++
    }
  }
  const held=r=>w.nodes[r.site-1].owner===r.id
  const intact=()=>pairs.filter(pair=>pair.every(held)).length
  while(w.tick<day+300){
    if(mode==='supply' && w.tick<day+270)for(const [a,b] of pairs){help(a,b);help(b,a)}
    advance(w,Math.min(3,day+300-w.tick))
  }
  const live=rows.filter(held)
  const five=live.reduce((total,r)=>total+person(r).stock,0)/live.length
  const short=live.filter(r=>person(r).stock<17).length
  advance(w,day+8*3600-w.tick)
  const hour8=intact()
  advance(w,day*2-w.tick)
  return {mode,pairs:pairs.length,trips,live:live.length,stock:five.toFixed(1),below17:short,hour8,day:intact()}
}

if(import.meta.main)for(const seed of [52,62,72,82]){
  const w=populate(seed),pairs=match(w)
  const results=['idle','scout','supply','tend'].map(mode=>compare(structuredClone(w),pairs,mode))
  console.table(results.map(r=>({seed,...r})))
}
