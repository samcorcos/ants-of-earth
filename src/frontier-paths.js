import {nearTurn} from './frontier-aim.js'
import {guardReturn} from './frontier-guard.js'
import {activeSpare,spareChoice} from './frontier-spare.js'
import {bank,turn as point,lakeSite,soft} from '../server/natoma.js'
import {bank as width,halfWidth,channel,deck,turn as ledge,riverSite} from '../server/sunrise.js'
import {workerField,forager} from './shared-field.js'
import {band} from './frontier-assignment.js'

// A scoped snapshot carries all owned gates, but a distant post may
// only say whether a worker is away. Never infer her route from a name,
// a bridge, a neighbor or a previous owner of the same entrance.
export function trailhead(s,id,occupation){
  return s.nodes.find(n=>n.id===id&&n.owner===s.me.id&&(n.occupation??0)===occupation)
}
const line=points=>points.map(p=>p.x+','+p.y).join(' ')
const via=(trail,p)=>trail.some(q=>q.x===p.x&&q.y===p.y)
function sketch(f,i,a,n,spare,preview){
  if(!f||!a?.route?.length)return ''
  const gate=f.gates[i],route=spare||a.route
  const course=riverSite(n)?
    '<polyline points="'+line(channel)+'" fill="none" stroke="#66bfca" stroke-width="'+(f.wet?2*width:13)+'"/>'+
    '<polyline points="'+line(deck)+'" stroke="#f5cf68" stroke-width="'+2*halfWidth+'"/>':
    lakeSite(n)?'<polygon points="'+line(bank)+'" fill="'+(soft(f.wet,f.changeIn)?'#49888c':'#ba9658')+'"/>':''
  const cover=f.pools.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+p.r+'" fill="#251f188e"/>').join('')
  const dot=(p,r,color)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+r+'" fill="'+color+'"/>'
  const title=spare?'Current spare trail.':preview?'Gold primary and blue spare trails.':
    a.auto?'Taught primary trail.':'Last successful guided trail.'
  const blue=(preview||spare)&&line([gate,...a.paths[1]])
  return '<svg role="img" aria-label="'+title+' White marks the worker." style="width:155px;height:auto;max-width:100%;border-radius:9px" viewBox="0 0 900 410">'+
    '<rect width="900" height="410" fill="#62462f"/>'+cover+course+
    (blue?'<polyline points="'+blue+'" fill="none" stroke="#132838" stroke-linejoin="round" stroke-width="25"/>':'')+
    (preview?'<polyline points="'+blue+'" fill="none" stroke="#90ebff" stroke-dasharray="23 13" stroke-width="12"/>':'')+
    '<polyline points="'+line([gate,...route])+'" fill="none" stroke="'+(spare?'#76dfff':'#ffe7a4')+'" stroke-width="12"/>'+
    dot(gate,34,'#261c12')+dot(route.at(-1),23,'#ffbd47')+dot(a,19,'white')+'</svg>'
}
function destination(f,a,n,spare){
  const route=spare||a?.route
  if(!route?.length)return ''
  const end=route.at(-1)
  const index=f.crops.findIndex(p=>Math.hypot(p.x-end.x,p.y-end.y)<1)
  if(index<0)return ''
  const where=index===0?f.crops[0].name:index===1?'West seed':'East seed'
  const mark=riverSite(n)&&n.name==='Ford'&&index===2?ledge:
    lakeSite(n)&&n.name==='Cove'&&index===1?point:null
  const bend=riverSite(n)&&via(route,ledge)?' via the ledge':lakeSite(n)&&via(route,point)?' via the point':
    route.length===2&&nearTurn(route[0],mark)?' via your turn':''
  return (spare?'Following spare':a.auto?'Taught':a.paths?.length?'Last guided':'Last delivery')+' · '+where+bend
}

// Only the two upper approaches face a changing shortcut to this seed.
// This is the current surface and regrowth time, not a pickup forecast.
function surface(f,n,a,tick){
  if(!a?.route?.length||a.away||n.guard<=1)return ''
  const river=riverSite(n)&&n.name==='Ford'
  if(!river&&!(lakeSite(n)&&n.name==='Cove'))return ''
  const seed=f.crops[river?2:1],end=a.route.at(-1)
  if(seed.until||Math.hypot(end.x-seed.x,end.y-seed.y)>=1)return ''
  const now=river?(f.wet?'High water':'Low water'):soft(f.wet,f.changeIn)?'Soft mud':'Firm ground'
  return now+' · '+(seed.ready>tick?'Seed in '+(seed.ready-tick)+'s':'Seed ready')
}

// Follow the selected gate. From a different district, favor an occupied
// field with visible pressure, then a staffed post over an untouched one.
export function atlasTrail(s,selected,threats,esc,button){
  const owned=s.nodes.filter(n=>n.owner===s.me.id)
  const staffed=owned.filter(n=>n.post||n.family||forager(s,n.id))
  const n=staffed.find(n=>n.id===selected?.id)||staffed.find(n=>n.id===threats[0]?.to)||staffed[0]
  if(!n)return ''
  const f=workerField(s,n.id),i=f?.sites.indexOf(n.id),a=f?.workers[i]
  if(a&&a.owner!==s.me.id)return ''
  const region=s.regions.find(r=>r.id===n.region)
  const area=riverSite(n)?'Sunrise crossing':lakeSite(n)?'Lake Natoma':region.name
  const family=n.family?.brood?'Daughter in '+(n.family.brood.born-s.tick)+'s':
    n.family?'Generation '+n.family.generation:''
  const wave=threats.find(r=>r.to===n.id)
  const status=wave?'Incoming '+wave.type+' in '+(wave.arrival-s.tick)+'s':
    a?.away||n.post?.away?'Worker away':surface(f,n,a,s.tick)||(a||n.post?'At the gate':'')
  const caption=[family,band(a),status,guardReturn(s,n,f,a,wave)].filter(Boolean).join(' · ')
  const spare=activeSpare(s,n,a),choice=!wave&&spareChoice(s,n,f,a)
  return '<div class="f-split" data-public-trail style="background:#0f1d17;border-radius:12px;padding:10px">'+
    sketch(f,i,a,n,spare,choice)+'<div style="flex:1;min-width:160px"><b>'+esc(area)+' · '+esc(n.name)+'</b>'+
    '<div class="f-brief">'+esc(caption)+'</div><div class="f-brief">'+esc(destination(f,a,n,spare))+'</div>'+
    (choice?'<div class="f-brief">'+esc(choice)+'</div>':'')+'</div>'+
    button('trailhead:'+n.id+':'+(n.occupation??0),'Follow '+esc(n.name),true)+'</div>'
}
