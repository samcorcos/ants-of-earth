// Local suggestion only. Do not send this value as qualification evidence.
export function recommendation(w){
  if(w?.species!=='trail' || !w.won || w.finale?.status!=='won')return null
  return ['relay','roads'].includes(w.finale.id)?w.finale.id:null
}
export function optIn(me,job){
  if(job==='off')return {type:'practice',job}
  if(!['relay','roads'].includes(job)||!me.skill?.[job])return null
  const {from,to,partner}=me.skill[job]
  return {type:'practice',job,from,...(job==='relay'?{to,partner}:{})}
}

export function branchAdvice(job){
  if(job==='roads')return 'The living road · Teach a worker here. When she brings food back on her own, you can hold her home when stores are high.'
  if(job==='relay')return 'The last crossing · Deliver a cross-border trade here to teach the crew when to repeat it.'
  return ''
}

// A recommendation never enables an action. Only private, server-confirmed
// journeys appear here. The buttons send the same orders for all lineages.
export function shifts(s,preferred,esc,button,site=null){
  const {skill,job}=s.me
  if(!skill)return ''
  const name=id=>esc(s.nodes.find(n=>n.id===id)?.name??'site '+id)
  const jobs=preferred==='relay'?['relay','roads']:['roads','relay']
  const choices=[]
  if(job && (site===null||site===job.from)){
    const left=Math.max(0,job.until-s.tick)+'s'
    const text=job.job==='roads'?name(job.from)+' · Hold worker at 24 stock':
      name(job.from)+' → '+name(job.to)+' · Waiting for 12 guards, 15 stock and a clear trail'
    choices.push('<p>'+text+' · '+left+'</p>'+button('practice:off','Stop shift'))
  }
  for(const key of jobs){
    const lane=skill[key]
    if(!lane || key===job?.job || site!==null && lane.from!==site)continue
    const trade=key==='relay'
    const route=name(lane.from)+(trade?' → '+name(lane.to):'')
    const note=trade?(lane.ready?'At 12 guards and 15 stock, leave 9 guards behind. Wait up to 5 min.':
      'Waiting for a pact long enough for delivery. No automatic departure.'):
      'Skip food trips at 24+ stock for 5 min. Rivals may take the crop.'
    const label=(job?'Switch · ':'')+(trade?'Repeat once · 3 guards + 3 stock':'Hold worker at 24 stock')
    const disabled=trade&&!lane.ready
    const pick=button('practice:'+key,label,key===preferred&&!disabled,disabled)
    const detail='<p class="f-brief">'+route+' · '+note+'</p>'
    choices.push(site===null?detail+pick:pick+detail)
  }
  return choices.map(item=>'<div>'+item+'</div>').join('')
}
