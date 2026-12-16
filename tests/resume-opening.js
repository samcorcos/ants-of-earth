import {advance,apply,snapshot} from '../server/region.js'

export function startWorkers(w){
  // One seed trip per ordinary landing, using crop positions from each view.
  // A worker must return with a real route before it can be taught.
  const starters=[]
  for(const p of w.players){
    if(p.ai)continue
    const id=p.id
    for(const f of snapshot(w,p,'home').grounds??[]){
      for(const [j,to] of f.sites.entries()){
        if(w.nodes[to-1].owner!==id)continue
        const {x,y}=f.crops[1+j%2]
        apply(w,p,{type:'forage',ground:f.id,to,action:'move',x,y})
        starters.push({p,to,ground:f.id,j})
      }
    }
  }
  advance(w,10)
  for(const {p,to,ground,j} of starters){
    const worker=w.grounds[ground].workers[j]
    if(worker?.route?.length&&!worker.away)apply(w,p,{type:'forage',ground,to,action:'teach'})
  }
}

export function startCarriers(w){
  const people=w.players.filter(p=>!p.ai)
  // One cohort demonstrates and teaches a complete journey. Another
  // starts before the backup so the replay begins with workers in transit.
  const send=(offset,action,road)=>{
    for(let i=offset;i<people.length;i+=4){
      const p=people[i]
      const site=w.nodes.find(n=>n.owner===p.id)
      apply(w,p,{type:'carrier',action,to:site.id,road})
    }
  }
  send(0,'leave','root')
  send(0,'return','root')
  advance(w,15)
  send(0,'teach')
  send(1,'leave','root')
  send(1,'return','moss')
}
