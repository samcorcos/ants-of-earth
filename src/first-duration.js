import {intersectsRiver} from './breeze.js'
import {northRim,originalPeach,rimScent} from './canopy.js'
import {isWindow} from './cover.js'
import {gate} from './entrances.js'
import {parkLight,parkPace} from './park.js'
import {dist,route,slabLeft} from './terrain.js'
import {planRoute} from './trail.js'
import {pantryPath,shaftPath,workTime} from './tunnels.js'

export const rate=30
const tunnel=path=>path.slice(1).reduce((n,p,i)=>n+Math.ceil(rate*dist(p,path[i])/95),1)
export const pantry=tunnel(pantryPath)
export const east=tunnel(shaftPath.slice(pantryPath.length-1))

export const onPatch=p=>p.x>=1110&&p.x<=1590&&p.y>=1080&&p.y<=1400
// Arriving from outside takes one extra tick at the tunnel mouth.
// Leaving from the pantry already starts on a path vertex.
export const stored=(s,ticks,passage=pantry)=>ticks+1+passage+Math.ceil(rate*workTime(s,'deposit'))

// Preserve the phase across the inward leg, transfer and next departure.
export function walk(s,path,speed,ticks=0){
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],length=dist(p,q)
    if(!length){ticks++;continue}
    if(s.mode==='oak'){ticks+=Math.ceil(length*rate/speed);continue}
    let d=0
    while(d<length){
      const x=p.x+(q.x-p.x)*d/length,y=p.y+(q.y-p.y)*d/length
      ticks++
      d+=speed*parkPace(x,y,s.time+ticks/rate,s.seed)/rate
    }
  }
  return ticks
}

const diggingEast=a=>!a.rival&&(a.task==='shaft'||a.afterDrop?.type==='shaft'||
  a.job==='shaft'&&(a.task==='home'||a.task==='tunnel'))

// The Once estimate starts outside the main entrance. Her unmarked outward
// walk can follow 01's trail, but the load comes home by the chosen gate.
// Passing marker points explicitly previews teaching both legs.
export function firstDuration(s,f,emerge,points){
  if(!Number.isFinite(emerge)||emerge<0||s.habitat!=='home'||s.issued!==1||s.over)return
  if(!f?.seen||!f.taught||!f.amount||f.heavy||f.alarm>s.time||f.fades<s.time+emerge)return
  if(!s.sugar&&f.kind!=='sugar'||dist(s.home,f)<=80)return
  if(s.pacific||s.searchNest||s.satellite||s.pathId==='mesh'&&s.pathEarned||
    s.lineage?.family||s.brood.some(b=>b.natal?.family))return
  const oak=s.mode==='oak'
  if(!oak&&(!isWindow(s.seed)||!originalPeach(s,f)))return
  const marked=points?planRoute(s,f,points):f.planned
  if(marked?.placed<(f.fell||0))return
  if(!marked&&s.ants.some(diggingEast))return
  const door=marked?s.home:gate(s,{rival:false},f)
  const viaEast=door===s.shaft
  const line=!viaEast&&f.line?.length?f.line:null
  const out=marked?marked.path:[s.home,...(line||route(s,s.home,f))]
  const back=marked?out.slice().reverse():[f,...route(s,f,door)]
  if(out.length<2||back.length<2||dist(out.at(-1),f)>1||dist(back.at(-1),door)>1)return
  const path=out.concat(back)
  // The slab boundary is straight. Every vertex must stay on its cool side.
  const supported=oak?path.every(p=>p.x<=slabLeft(p.y)):path.every(onPatch)&&!intersectsRiver(s.seed,path)
  if(!supported)return
  const start=Math.round(emerge*rate)
  const pickup=walk(s,out,70,start)+(marked?1:0)
  const arrival=walk(s,back,53,pickup)
  const seconds=Math.round((stored(s,arrival,viaEast?east:pantry)-start)/rate)
  if(!oak&&!marked&&!viaEast){
    // Once chooses again at the fruit. Only give one estimate if both
    // a surviving rim scent and a faded one lead to the same duration.
    if(line&&dist(line[0],s.home)>1)return
    const direct=[s.home,f],across=walk(s,direct,70,start)
    if(intersectsRiver(s.seed,direct)||[start,pickup,across].some(t=>parkLight(s.time+t/rate)>.4))return
    const finish=walk(s,[f,s.home],53,across)
    if(Math.round((stored(s,finish)-start)/rate)!==seconds)return
  }
  return seconds
}

// Scent can evaporate, or a carrier can renew it. Price both legs
// conditionally only when that same rim can be sensed at both ends.
export function rimLesson(s,f,emerge){
  if(!originalPeach(s,f)||f.planned||s.shaft||f.amount<2)return
  const nest=rimScent(s,f,false),fruit=rimScent(s,f,true)
  if(!nest&&!fruit||nest&&fruit&&nest.way!==fruit.way)return
  const way=(nest||fruit).way,path=[s.home,...way,f]
  const once=firstDuration(s,f,emerge)
  if(!once||intersectsRiver(s.seed,path))return
  const side=way===northRim?'north':'south'
  if(!nest||!fruit)return 'Once can cut across in cloud. Repeat follows the '+side+
    ' rim if its scent lasts at the '+(nest?'nest':'peach')+'.'
  const start=Math.round(rate*emerge)
  const pickup=walk(s,path,70,start)
  const arrival=walk(s,path.reverse(),53,pickup)
  const extra=Math.round((stored(s,arrival)-start)/rate)-once
  if(extra>0)return 'If both ends stay scented, Repeat follows the '+side+
    ' rim. Once can save ~'+extra+'s by crossing in cloud.'
}
