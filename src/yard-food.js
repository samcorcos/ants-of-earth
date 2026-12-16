// This is a keyboard view of the food labels drawn on the current frame.
// Deliberately do not enumerate known foods, or read through a scent badge.
const compass=['east','southeast','south','southwest','west','northwest','north','northeast']
export function foodInView(labels,origin,selectable){
  const choices=[]
  for(const label of labels){
    const {cmd,x,y,text}=label
    if(cmd.type!=='food'||!selectable(label))continue
    const dx=x-origin.x,dy=y-origin.y
    const direction=Math.hypot(dx,dy)<24?'here':compass[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
    choices.push({id:cmd.id,name:text.replace(/ · E$/,'')+' · '+direction})
  }
  return choices
}

const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function foodMenu(items,a){
  if(!items.length)return '<p>No food labels in view. Close with Esc, then try Q for scents or V to survey the yard.</p>'
  const rows=items.map(({id,name})=>{
    const label=escape(name),stop=a.haul?.source===id
    const button=(key,verb)=>'<button data-act="yardFood:'+id+':'+key+'" aria-label="'+verb+' '+label+'">'+verb+'</button>'
    return '<div class="list"><b>'+label+'</b><div class="row">'+button('repeat',stop?'End repeat':'Repeat')+
      (stop?'':button('once','Once'))+'</div></div>'
  })
  return '<p>Tab to a choice, Enter to send her or Esc to keep her job. Repeat continues while she can carry the food safely.</p>'+rows.join('')
}
