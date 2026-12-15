// Report only observations saved before the settlement changed hands. A
// worker's immediate cause of death need not explain the population decline.
const known=['sugar exhausted','old age','overwhelmed by rivals','taken by a spider','caught in a web']
export function fallRecord(w,n){
  const s=n.sim
  const text=s.events.findLast(e=>e.text.startsWith('Colony lost · '))?.text
  const reason=known.find(key=>text==='Colony lost · '+key)
  const seconds=s.shortSince==null?0:Math.max(0,Math.round(w.time-s.shortSince))
  const loss=s.events.filter(e=>e.text.startsWith('Worker lost · ')||e.text.startsWith('Colony lost · '))
  const fights=loss.filter(e=>e.text.endsWith('overwhelmed by rivals')).length
  return {reason,sugar:s.sugar,protein:s.protein,larvae:s.larvae,pupae:s.pupae,
    losses:s.stats.lost,delivered:s.stats.delivered,fed:s.stats.fed,seconds,fights,
    independent:n.owner==='kin'}
}
export function finalReport(row){
  const f=row.fall
  if(!f)return ''
  const trail=row.node?.memories?.findLast(t=>t.seed===row.seed&&t.path.length)
  const waiting=f.seconds>=90&&f.larvae&&f.protein===0
  let lesson=''
  if(f.pupae)lesson='New sisters were still developing. Next time, leave space to adopt an adult before the oldest workers die.'
  else if(waiting)lesson='Larvae waited '+Math.floor(f.seconds/60)+' min without stored protein. Check scouting or send protein before workers age out.'
  else if(!f.sugar)lesson='Check travel times before relying on a delivery. A shorter trail can keep a small workforce alive.'
  else if(f.fights)lesson='Try escorting a carrier or taking a safer route.'
  return '<p><b>'+(f.independent?'Independent nest':'Managed nest')+' · '+f.delivered+' loads · '+f.fed+' fed</b><br>'+
    (known.includes(f.reason)?'Last worker · '+f.reason+'. ':'')+
    f.sugar+' sugar · '+f.protein+' protein · '+f.larvae+' larvae · '+f.pupae+' pupae.</p>'+
    (f.fights?'<p>Rival encounters account for '+f.fights+(f.fights===1?' death':' deaths')+' in the latest notes. Total losses here · '+f.losses+'.</p>':'')+
    (lesson?'<p>'+lesson+'</p>':'')+
    (trail?'<button data-act="recallFall:'+row.id+':'+row.seed+'">Last recorded trip · Worker '+trail.worker+'</button>':'')
}
