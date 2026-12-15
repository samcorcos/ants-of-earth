// The journal only knows about samples taken at the nest. Append the present
// moment to the view so the endpoint always agrees with the pantry counters.
const clock=seconds=>{
  const t=Math.round(seconds)
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
const mint='#b8dfb1', gold='#ffd581', text='#dadfce'

export function trendsHTML(s){
  const series=s.history?.series
  if(!series?.length)return ''
  const num=n=>Math.max(0,Number(n)||0)
  const points=series.map(p=>({
    time:num(p.time),workers:num(p.workers),sugar:num(p.sugar),heat:num(p.heat)
  }))
  const now={time:s.time,sugar:s.sugar,workers:s.ants.filter(a=>!a.rival).length,heat:s.heat}
  if(now.time>points.at(-1).time+.5)points.push(now)
  else points[points.length-1]=now
  const first=points[0], duration=now.time-first.time
  if(duration<29.95)return ''
  const tallest=Math.max(4,...points.map(p=>Math.max(p.sugar,p.workers)))
  const step=tallest<=8?2:tallest<=20?5:Math.ceil(tallest/20)*5
  const top=Math.ceil(tallest/step)*step
  const x=p=>Math.round(30+(p.time-first.time)*380/duration)
  const y=value=>Math.round(126-86*value/top)
  const low=points.reduce((a,b)=>b.sugar<a.sugar?b:a)
  const day=points.filter(p=>p.heat>=.4)
  const dry=day.find(p=>p.sugar<3)
  const summary=dry
    ? 'Below 3 sugar in the heat at '+clock(dry.time)+'.'
    : 'Lowest sugar reading was '+low.sugar+' at '+clock(low.time)+'.'
  // One sugar fuels 75 worker-seconds. Exclude future digging and deliveries.
  const seconds=Math.max(0,(now.sugar*75-(s.energy??0))/now.workers)
  const reserve=now.workers&&now.sugar
    ? 'About '+clock(seconds)+' of sugar at current crew size without digging or deliveries.'
    : now.workers?'Pantry empty. Return a sugar load soon.':'No workers remain.'
  const alt='From '+clock(first.time)+' to '+clock(now.time)+', workers went from '+first.workers+
    ' to '+now.workers+' and sugar from '+first.sugar+' to '+now.sugar+'.'
  let bands='',grid='',times=''
  for(let i=0;i<points.length;i++){
    if(points[i].heat<.4)continue
    const left=i?Math.round((x(points[i-1])+x(points[i]))/2):30
    const right=i===points.length-1?410:Math.round((x(points[i])+x(points[i+1]))/2)
    bands+='<rect x="'+left+'" y="40" width="'+(right-left)+'" height="86" fill="#ce653b" opacity=".29"/>'
  }
  for(let n=0;n<=top;n+=step){
    grid+='<text x="22" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>'+
      '<path d="M30 '+y(n)+'H410" stroke="#fff" opacity=".15"/>'
  }
  for(let i=0;i<=4;i+=duration<60?2:1){
    times+='<text x="'+(30+95*i)+'" y="145" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'">'+
      clock(first.time+i*duration/4)+'</text>'
  }
  const curve=(field,stroke,dash)=>{
    const line=points.map(p=>x(p)+','+y(p[field])).join(' ')
    const node=field==='workers'
      ? '<rect x="406" y="'+(y(now[field])-4)+'" width="8" height="8"/>'
      : '<circle cx="410" cy="'+y(now[field])+'" r="4"/>'
    return '<g fill="'+stroke+'"><polyline points="'+line+'" fill="none" stroke="'+stroke+
      '" stroke-width="2.7" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>'+node+'</g>'
  }
  return '<h2>Colony trends</h2><svg viewBox="0 0 420 153" width="100%" role="img" aria-label="'+alt+
    '" style="display:block;width:100%;height:auto;background:#111a14;border-radius:10px" font-family="Arial, sans-serif" font-size="12" fill="'+text+'">'+
    '<path d="M12 18h24" stroke="'+gold+'" stroke-width="3"/><text x="43" y="22">Sugar · '+now.sugar+'</text>'+
    '<path d="M148 18h24" stroke="'+mint+'" stroke-width="3" stroke-dasharray="6 3"/><text x="179" y="22">Workers · '+now.workers+'</text>'+
    '<rect x="319" y="12" width="12" height="12" rx="2" fill="#af5639"/><text x="337" y="22">Hot slab</text>'+
    bands+grid+times+curve('sugar',gold,'none')+curve('workers',mint,'6 3')+
    '</svg><p style="font-size:13px">'+summary+' '+reserve+'</p>'
}
