// recordTrace and traits run in that order within a single tick. Only the
// latter decides which actual receipt qualifies. No path is copied to storage.
const receipts=new WeakMap()
export function stageRoadReturn(n,t,r){
  if(t?.pickup!=null&&r.path.length&&!r.fromCache)receipts.set(t,{n,r})
}
export function markRoadReturn(t,role){
  const pair=receipts.get(t)
  if(!pair)return
  const {n,r}=pair
  // A redrawn patch replaces its old leader. Only the latest diversion
  // is useful. A completed pair releases all other candidate records.
  for(const m of n.memories){
    const tag=m.roadReturn
    if(tag?.run!==t.road)continue
    const leader=tag.role==='first'&&tag.source===t.source&&tag.placed===t.placed
    if(role==='next'?!leader:role==='first'?tag.source===t.source:tag.role==='diverted')delete m.roadReturn
  }
  r.roadReturn={run:t.road,source:t.source,placed:t.placed,role}
}
export function releaseRoadBook(w){
  for(const n of w.nodes)for(const m of n.memories||[])if(m.roadReturn)delete m.roadReturn
}
const entries=(n,f)=>(n.memories||[]).filter(m=>m.roadReturn?.run===f.road)
const same=(a,b)=>a.source===b.source&&a.placed===b.placed
const active=(n,f)=>n.owner==='us'&&n.sim&&!n.sim.over&&n.sim.road?.run===f.road
export function finishRoadBook(w,following){
  const f=w.finale
  if(!f.roadBook)return
  // Keep each actual winning pair or one instructive near miss. A retry
  // releases the failed attempt so ordinary memories can replace it.
  for(const n of w.nodes){
    const list=entries(n,f)
    if(!list.length)continue
    const s=n.sim,road=s?.road
    const keep=new Set()
    if(active(n,f)){
      if(f.record&&road.shared&&Object.keys(road.patches).length>=2){
        const next=list.find(m=>m.roadReturn.role==='next')
        if(next){
          const first=list.find(m=>m.roadReturn.role==='first'&&same(m.roadReturn,next.roadReturn))
          if(first){keep.add(first);keep.add(next)}
        }
      }else if(!f.record&&!f.roadMiss&&f.elapsed>=f.duration&&!road.shared){
        for(const first of list){
          const tag=first.roadReturn,p=road.patches[tag.source]
          if(tag.role!=='first'||p?.placed!==tag.placed||p.number!==first.worker)continue
          const late=s.ants.find(a=>!a.rival&&!a.visiting&&a.load&&a.tripRecord?.source===tag.source&&following(s,a,a.tripRecord,p))
          const off=list.find(m=>m.roadReturn.role==='diverted'&&same(tag,m.roadReturn))
          if(!late&&!off)continue
          f.roadMiss={site:n.id,worker:late?.number??off.worker,phase:late?(late.inside?'gate':'late'):'diverted'}
          keep.add(first)
          if(!late)keep.add(off)
          break
        }
      }
    }
    for(const m of list)if(!keep.has(m))delete m.roadReturn
  }
}

export const roadLabel=r=>({first:'First return',next:'Shared return',diverted:'Detour'})[r.roadReturn?.role]
const decimal=t=>(Math.round(t*10)/10)+'s'
export function roadMoment(f,r){
  if(!r.roadReturn||r.roadReturn.run!==f?.road)return ''
  const start=f.start/30
  return roadLabel(r)+' · picked up at '+decimal(r.start-start)+' · stored at '+decimal(r.end-start)
}

export function roadReplays(w){
  const f=w.finale
  if(!f?.roadBook||!f.road||f.status==='running')return ''
  const groups=[]
  for(const n of w.nodes){
    const list=entries(n,f)
    const first=list.find(m=>m.roadReturn.role==='first')
    if(!first)continue
    const miss=f.roadMiss
    const seconds=Math.ceil(first.end-first.start)
    let advice=''
    if(miss?.site===n.id){
      const action=miss.phase==='gate'?'reached the entrance but missed storage by the deadline':
        miss.phase==='late'?'was still on the way home':'brought food home off the marked trail'
      const retry=first.end-f.start/30+seconds>=f.duration?'Try a shorter route or start the first trip sooner.':
        'Send a sister ahead so she picks up just after the first delivery. Allow about '+seconds+'s for the marked return.'
      advice='<p>Worker '+miss.worker+' '+action+'. '+retry+'</p>'
    }
    const buttons=list.map(m=>{
      const role=m.roadReturn.role
      const label='Worker '+m.worker+' · '+decimal(m.start-f.start/30)+' → '+decimal(m.end-f.start/30)
      return '<button data-act="roadReplay:'+n.id+':'+role+'" aria-label="Replay '+n.name+' · Worker '+m.worker+' · '+roadMoment(f,m)+'">'+label+'</button>'
    }).join('')
    groups.push('<div class="road-replay"><b>'+n.name+' · '+first.name.replaceAll('&','&amp;').replaceAll('<','&lt;')+' #'+(first.roadReturn.source+1)+'</b>'+advice+'<div>'+buttons+'</div></div>')
  }
  return !groups.length?'':'<div class="road-route"><small>Replay · pickup → storage</small>'+groups.join('')+'</div>'
}
