// A field worker's number belongs to this occupation at this gate. Routes
// and total stock belong to the gate, even when she is relieved.
export function band(a){
  if(!a||!a.runs&&!a.cohort)return ''
  const runs=a.runs??0
  return 'Field worker '+((a.cohort?.generation??0)+1)+' · '+runs+' taught '+(runs===1?'delivery':'deliveries')
}

export function assignment(n,a,tick,pair){
  const f=n.family,next=f?.brood
  if(!a?.runs||!f)return
  const gen=a.cohort?.generation??0
  const current='Worker '+(gen+1)
  if(a.keptFor===f.generation)return {
    text:current+' stays through generation '+f.generation+'. The following daughter will replace her.'
  }
  if(gen!==f.generation)return {text:'Worker '+(f.generation+1)+' takes the next trip. The trail stays learned.'}
  if(!next)return
  const keep=a.keptFor===next.generation
  const replacement='Worker '+(next.generation+1)
  return {
    text:(next.born-tick)+'s to choose. '+current+' takes '+pair(a.cohort?.bias??0)+
      ' to the main crop. '+replacement+' takes '+pair(next.bias)+'. '+
      (keep?current:replacement)+' will serve until another daughter matures. The trail stays learned.',
    button:keep?'Switch to '+replacement:'Keep '+current,
    order:{action:'retain',enabled:!keep,generation:next.generation,occupation:n.occupation??0}
  }
}
