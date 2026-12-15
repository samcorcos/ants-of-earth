// A migrant carries provisions over the same ground a returning worker
// crossed with fruit. Use the quickest observed return, including handling,
// as the compressed travel time. The queen still flies as usual.
import {dist} from './terrain.js'
import {muddy} from './natoma.js'

const ordinary=40
function wet(path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],steps=Math.ceil(dist(a,b)/6)
    for(let j=0;j<steps;j++){
      const t=(j+.5)/steps
      if(muddy(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y)))return true
    }
  }
  return false
}

export function rememberShore(n,r){
  const s=n.sim
  if(s.mode!=='natoma'||n.id!=='home'||r.fate!=='Delivered'||r.fromCache||
     r.cargo!=='sugar'||dist(r.source,s.foods[10])>1||r.path.length<2||
     dist(r.path[0],r.source)>4||dist(r.path.at(-1),s.home)>1)return
  const seconds=Math.ceil(r.end-r.start-1e-6)
  if(seconds<=0||seconds>=(s.shoreCrossing?.seconds??ordinary))return
  s.shoreCrossing={seconds,via:wet(r.path)?'mudflat':'east tip',trace:r}
}

function connects(a,n){
  return a?.id==='home'&&n?.id==='garden'&&a.sim?.mode==='natoma'
}
export function migrationTime(a,n){
  return connects(a,n)?a.sim.shoreCrossing?.seconds??ordinary:ordinary
}

export function shoreNote(a,n){
  if(!connects(a,n))return ''
  const r=a.sim.shoreCrossing
  if(!r)return 'Returning with the north peach can shorten the 40s walk to Rose Garden.'
  return 'Worker '+r.trace.worker+' carried a north peach home via the '+r.via+
    '. Sisters can follow her trail to Rose Garden in '+r.seconds+'s instead of 40s.'
}

export function shoreAdvice(w,n){
  const home=w.nodes[0]
  if(home.owner!=='us'||home.sim?.mode!=='natoma')return ''
  const garden=w.nodes.find(a=>a.id==='garden')
  if(!garden||!['wild','us'].includes(garden.owner))return ''
  if(n===home&&w.active==='home'&&home.sim.shoreCrossing)
    return '<p class="detail">'+shoreNote(home,garden)+'</p>'
  if(n!==garden||!['home','garden'].includes(w.active))return ''
  const young=n.owner==='us'&&n.parent==='home'&&n.sim.time<105
  if(!young&&n.owner!=='wild')return ''
  return '<p class="detail">'+shoreNote(home,garden)+
    (young?' Dig a chamber, invite a sister and turn on Protect aphids before the ladybird feeds.':
      ' An early second worker can protect the aphids.')+'</p>'
}

export function shoreGoal(s,a){
  if(s.mode!=='natoma'||s.habitat!=='home')return
  const r=s.shoreCrossing
  if(r&&s.time-r.trace.end<26)return ['Rose Garden · '+r.seconds+'s walk',
    'Worker '+r.trace.worker+' proved the '+r.via+' route. After a queen lands, invite a sister to protect the aphids.']
  if(r||s.time>180)return
  if(s.foods[10].seen){
    if(a.load&&a.source===10)return ['Teach the crossing','Bring this peach home. Future migrants to Rose Garden can use your fastest return.']
    if(!a.load&&s.foods[10].planned&&a.task!=='forage'&&!s.stats.delivered)return ['Collect the north peach','Orders → Go beside peach 11 sends this worker along the trail. Her return can shorten the walk to Rose Garden.']
    if(!a.load&&!s.foods[10].planned)return ['Mud slows a full load','Atlas → Ground → Mud crossing compares two trails. Try the east tip, then collect the north peach.']
  }else if(!s.stats.delivered&&!a.load)return ['Lake Natoma','Three peach loads to the east. To scout the far bank, open Atlas → Ground → Mud crossing.']
}
