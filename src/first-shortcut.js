// Redirecting a repeat can leave the start of the previous trip in the
// first trail. Keep the actual walk. Let the player compare before marking.
import {firstDuration} from './first-duration.js'
import {planRoute} from './trail.js'

const reviewed=new WeakMap()

export function compareLesson(s){
  const lesson=s.firstTrip
  if(!lesson?.repeat||lesson.blocked||s.mode!=='oak'||s.habitat!=='home'||s.issued!==1||
    !s.rooms||s.shaft||s.over||s.stats.lost||s.searchNest||s.satellite||s.heat>.4)return
  const f=s.foods[lesson.source]
  if(!f?.line?.length||!Array.isArray(f.line)||!/^[- A-Za-z]+$/.test(f.name)||!f.seen||f.heavy||!f.taught||!f.amount||f.alarm>s.time||
     f.planned&&(f.planned.points?.length!==0||f.planned.placed<(f.fell||0)))return
  if(!f.line.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)))return
  const emerge=240*Math.min(...s.brood.filter(b=>b.stage==='pupa').map(b=>1-b.progress))
  const mine=firstDuration(s,{...f,planned:null},emerge)
  if(!mine)return
  const direct=firstDuration(s,f,emerge,[])
  if(!direct||mine-direct<3)return
  const cut=planRoute(s,f)
  if(!cut.path.length)return
  return {f,mine,direct,cut,marked:!!f.planned}
}

export function lessonGoal(s,a){
  if(!s.firstTrip||reviewed.get(s)===s.firstTrip||!a.haul||a.haul.source===s.firstTrip.source||
    !a.auto||a.number!==1||a.haul.feedOnce||a.haul.digOnce||a.nextJob||a.afterDrop||s.sugar<=1)return
  const choice=compareLesson(s)
  if(!choice||choice.marked)return
  const {f,mine,direct}=choice
  return ['A bend on the '+f.name+' run','02 will follow your footsteps. Compare a shortcut that could save her '+(mine-direct)+'s on her first trip.','compareLesson:'+f.id]
}

// These are the same boulders and the real path vertices the ants use.
// The thumbnail never reads unseen food, routes or rival locations.
function map(s,f,cut){
  const path=[s.home,...f.line],all=path.concat(cut.path)
  const xs=all.map(p=>p.x),ys=all.map(p=>p.y)
  const left=Math.min(...xs),top=Math.min(...ys)
  const w=Math.max(...xs)-left,h=Math.max(...ys)-top
  const scale=Math.min(316/Math.max(1,w),128/Math.max(1,h))
  const x=p=>Math.round(198+(p.x-left-w/2)*scale)
  const y=p=>Math.round(87+(p.y-top-h/2)*scale)
  const rock=p=>'<circle cx="'+x(p)+'" cy="'+y(p)+'" r="'+(p.r*scale).toFixed(1)+'" fill="#5e5748" stroke="#958771"/>'
  const line=(path,style)=>'<polyline points="'+path.map(p=>x(p)+','+y(p)).join(' ')+'" fill="none" stroke-linecap="round" stroke-linejoin="round" '+style+'/>'
  const pin=(p,name)=>'<circle cx="'+x(p)+'" cy="'+y(p)+'" r="6" stroke="#151c14" stroke-width="2" fill="#fff4d2"/>'+
    '<text x="'+x(p)+'" y="'+(y(p)+(y(p)>86?20:-10))+'" text-anchor="middle" fill="#fff8dc" stroke="#181b15" stroke-width="4" paint-order="stroke">'+name+'</text>'
  return '<svg class="lesson-map" viewBox="0 0 396 174" role="img" aria-label="The gold dashes follow Worker 01. The solid green path shows the shortcut around the rocks.">'+
    s.obstacles.map(rock).join('')+line(cut.path,'stroke="#9ee9ba" stroke-width="4"')+
    line(path,'stroke="#ffce67" stroke-width="3" stroke-dasharray="5 6"')+
    pin(s.home,'Nest')+pin(f,f.name)+'</svg>'
}

export function lessonButton(s){
  const choice=compareLesson(s)
  return choice?'<button data-act="compareLesson:'+choice.f.id+'">Compare '+choice.f.name+' paths</button>':''
}

export function lessonPanel(s){
  const choice=compareLesson(s)
  if(!choice)return '<p>The trail changed. Check Brood for her current job.</p>'
  const {f,mine,direct,cut,marked}=choice
  const label=marked?'marked shortcut':'outward walk'
  return '<p>02 will repeat your '+f.name.toLowerCase()+' run. She’ll use the '+label+'.</p>'+
    map(s,f,cut)+
    '<div class="lesson-key"><span>Your walk · ~'+mine+'s</span><span>Shortcut · ~'+direct+'s</span></div>'+
    '<p>Times include bringing the first load home. Every carrier will use a marked shortcut both ways. Change it in Brood before 02 emerges.</p>'+
    (cut.risk?'<p class="notice">A rival was seen near the shortcut.</p>':'')+
    '<div class="row"><button class="primary" data-act="changeLesson:'+f.id+':'+(marked?'restore':'mark')+'">'+
    (marked?'Restore my walk':'Teach shortcut')+'</button><button data-act="changeLesson:'+f.id+':keep">'+
    (marked?'Keep shortcut':'Keep my walk')+'</button></div>'
}

export function changeLesson(s,key,send){
  const choice=compareLesson(s)
  if(!choice)return
  const {f,marked}=choice
  const prefix='changeLesson:'+f.id+':'
  if(key===prefix+(marked?'restore':'mark')){
    send('trail',{id:f.id,points:marked?null:[],resumeWalk:marked})
    if(!!f.planned===marked)return
  }else if(key!==prefix+'keep')return
  reviewed.set(s,s.firstTrip)
  return '02 will take '+(f.planned?'the shortcut':'your outward path')+' to '+f.name+'.'
}
