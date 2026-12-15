// Only the selected worker gets a personal debrief. Copy what counted at
// contact before either worker can flee, drop a load or be removed.
import {dist} from './terrain.js'

export function recordClash(s,a,b,ours,theirs,home,red){
  const f=(a.load||a.task==='forage'||a.task==='waiting')&&s.foods[a.source]
  const food=f?.seen?f.id:undefined
  s.clash={time:s.time,id:a.id,number:a.number,load:a.load,food,fall:f?.fell||0,
    ours,theirs,home,red,enemyLoad:b.load,fallen:a.health<=.35}
}
export function clashTitle(c){
  return 'Worker '+String(c.number).padStart(2,'0')+' · '+c.ours+' vs '+c.theirs+
    (c.fallen?' · lost':c.ours===c.theirs?' · tie':' · outnumbered')
}
export function clashHint(s,a){
  const c=s.clash,g=s.group
  if(g?.retry&&g.lead===a.id&&!g.retry.sent){
    const status=a.task==='flee'?'Returning to the entrance':a.health<1?'Recovering at home':'Waiting for the escort'
    return [status,'Retrying '+s.foods[g.retry.id].name+' together. Stop to cancel.']
  }
  if(!c||s.time-c.time>25||a.id!==c.id||a.task!=='flee')return
  return [clashTitle(c),Math.round(100*a.health)+'% strength · '+
    (c.red?'Red gets two extra near its entrance.':c.ours===c.theirs?'Both sides scattered.':'Stay close to other workers.')+' See Field party.']
}
export function retryPatch(s,a){
  const c=s.clash,f=s.foods[c?.food]
  if(c&&!c.returned&&!c.red&&!c.fallen&&c.id===a.id&&!a.load&&!a.inside&&s.time-c.time<=90&&
     (a.task==='flee'||a.task==='idle'&&dist(a,s.home)<70)&&
     f?.seen&&f.amount&&!f.heavy&&(f.fell||0)===c.fall)return f
}
export function clashHTML(s,a,team){
  const c=s.clash
  if(!c||s.time-c.time>90)return ''
  const f=s.foods[c.food],retry=retryPatch(s,a)
  const place=f?' · '+f.name+' #'+(f.id+1):''
  const score=c.red?'The rival entrance added two to Red. Take a wider route.':
    c.home?'The nest added two to your side.':'Only close, ready workers counted.'
  const result=(c.ours===c.theirs?'Both sides broke contact. ':'Red held the ground. ')+score
  const cost=c.load?' Lost '+c.load+'.':''
  const enemy=c.enemyLoad&&c.ours===c.theirs?' Red lost '+c.enemyLoad+'.':''
  const again=retry&&!s.group&&!s.incursion?
    (team.length?'<p>'+(a.health<1?'Rest '+Math.ceil((1-a.health)*25)+'s at home. ':'')+
      'Borrow '+team.map(b=>b.role+' #'+b.number).join(', ')+' for one trip. Leave together at full strength. Set group size below.</p>'+
      '<button class="primary" data-act="group:retry">Regroup for '+retry.name+' #'+(retry.id+1)+'</button>':
      '<p>No free escort. Wait for a sister or use Orders to change trails.</p>'):''
  return '<section><small>LAST CLASH'+place+'</small><p><b>'+clashTitle(c)+'</b><br>'+result+cost+enemy+'</p>'+
    (c.fallen?'<p>Now following Worker '+a.number+'. Rest between fights. Each defeat costs 35% strength.</p>':'')+
    (c.returned?'<p>Returned with the load. The escort is back at work.</p>':'')+again+'</section>'
}
