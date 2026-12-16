import {planRoute} from '../trail.js'
import {firstForecast,pantryChoice,shaftChoice} from '../first-patch.js'
import {breezeLayer,gusts} from '../breeze-view.js'
import {landmark} from '../hazel.js'
import {grid,green,parkLight,parkWeather} from '../park.js'
import {patchRoutes,patchPlan} from '../patch-routes.js'
import {originalPeach,rimScent} from '../canopy.js'
import {isWindow,windowName} from '../cover.js'

const seedCarrier=(s,a)=>s.lineage?.species==='seed'&&s.rooms&&a?.task==='home'&&
  a.haul?.source===0&&a.load==='sugar'&&!a.inside&&isWindow(s.seed)

function grainTrial(s,a){
  if(seedCarrier(s,a))return patchPlan(s,a.id)?.next?.grain
}

export default {
  name:'PEACH · ROUTE',plan:(s,f)=>isWindow(s.seed)&&originalPeach(s,f),
  forecast(s,f,plan,gather,repeat){
    const grain=!gather&&grainTrial(s,s.ants.find(a=>a.id===s.player))
    return firstForecast(s,f,plan,gather,repeat,grain)
  },
  orderTrip(s,a,f,plan){
    const trip=pantryChoice(s,f,a.id)
    if(!trip)return
    if(f.planned?.placed>=(f.fell||0)){
      const seconds=trip.duration(plan)
      return seconds?{...plan,seconds,via:'main'}:undefined
    }
    // Clearing the mark changes the path checked for heat and rivals too.
    return {...planRoute({...s,home:s.shaft},f),seconds:trip.seconds,via:'east'}
  },
  goal(s,a){
    const choice=shaftChoice(s,a)
    if(choice)return choice
    const grain=grainTrial(s,a)
    if(grain)return [grain.clock,'Worker '+a.number+' could add a seed next trip via '+grain.route+
      '. '+grain.other+' may be too '+grain.miss+'. Edit Peach in Orders.','orders']
    if(s.stats.delivered||a.load||a.task!=='idle')return
    return [parkLight(s.time)>.4?'Sun on the clearing':'Clouds over the park',
      isWindow(s.seed)?'Click the peach east of home. Compare the two routes before the light changes.':
        'Choose the peach east of home. Compare the direct crossing with the green rim.']
  },
  warning(s,a,orders){
    if(Math.hypot(a.x-1350,a.y-1240)>=430)return
    if(seedCarrier(s,a)){
      const place=landmark(s.seed)
      return (place?'Hazel Ave · '+place.short:windowName(s.seed))+' · '+parkWeather(s.time)
    }
    return parkWeather(s.time)+(orders?'. Edit in Orders':'')
  },
  route(s,food){
    if(!originalPeach(s,food))return
    const rim=patchRoutes(s.seed)
    const scented=food.taught&&(rimScent(s,food,false)||rimScent(s,food,true))
    return {
      action:'parkWay',label:rim.label,points:rim.way,
      title:(landmark(s.seed)?'HAZEL AVE · '+landmark(s.seed).short.toUpperCase():isWindow(s.seed)?windowName(s.seed).toUpperCase():'FAIR OAKS PARK')+' · '+parkWeather(s.time),
      tip:s.shaft?'A marked trail skips the east shaft. Let ants choose to use it.':
        scented?'Let ants choose. Auto cuts across in clouds. Repeat renews the rim scent.':
        rim.overlap?'Simulated terrain. Some paths cross mapped water here.':
        rim.breeze?'The river breeze cools the blue strip. Clouds cool both paths.':
        'Green cover shelters workers. Carrier times assume the light stays the same.',
      fit:(w,h)=>Math.min(1.4,(w-50)/560,Math.max(.35,(h-235)/440))
    }
  }
}

export function patchOverlay(c,p,k){
  c.save()
  c.lineJoin=c.lineCap='round'
  for(const route of [p.direct,p.bridge]){
    const rim=route===p.bridge
    c.beginPath()
    for(const q of route.path)c.lineTo(q.x,q.y)
    c.lineWidth=7/k;c.strokeStyle='#14211dd9';c.stroke()
    c.lineWidth=3/k;c.strokeStyle=rim?'#bdffb0':'#ffdfab'
    if(!rim)c.setLineDash([8/k,7/k])
    c.stroke()
    c.setLineDash([])
  }
  const [left,right]=p.bridge.waypoints
  for(const [q,t] of [[left,p.gate],[right,p.fruit]]){
    c.beginPath()
    c.arc(q.x,q.y,6/k,0,Math.PI*2)
    c.fillStyle='#102019';c.fill()
    c.lineWidth=2/k;c.strokeStyle='#bdffb0';c.stroke()
    if(!t)continue
    c.beginPath()
    c.arc(q.x,q.y,10/k,-Math.PI/2,Math.PI*(t/30-.5))
    c.lineWidth=3/k;c.strokeStyle='#ffe694';c.stroke()
  }
  c.restore()
}

export function parkMap(){
  let rects=''
  for(const [j,row] of grid.entries())for(const [i,n] of row.entries()){
    if(n===null)continue
    rects+='<rect x="'+i*80+'" y="'+j*80+'" width="81" height="81" fill="'+(n<53?'#d7aa67':n<65?'#779751':'#356745')+'"/>'
  }
  return '<svg viewBox="0 0 480 320" aria-label="Green southern rim below a dry center">'+rects+'<path d="M40 120l45 155h285l70 -155" stroke="#fff4b0" stroke-width="11" fill="none"/><path d="M40 120h400" stroke="#6b3118" stroke-width="11" stroke-dasharray="14 9"/><circle cx="40" cy="120" r="23" fill="#162f1b"/><circle cx="440" cy="120" r="23" fill="#c44423"/></svg>'
}
export function groundPark(c,seed){
  c.save()
  const img=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')
  img.width=154;img.height=114
  const layer=img.getContext('2d')
  for(let j=0;j<img.height;j++)for(let i=0;i<img.width;i++){
    const x=1042+i*4,y=1012+j*4
    const n=green(Math.max(1110,Math.min(1590,x)),Math.max(1080,Math.min(1400,y)),seed)
    const edge=Math.max(0,Math.min(1,Math.min(i,j,img.width-i,img.height-j)/17))
    if(n===null)continue
    layer.fillStyle=n<53?'#edb861':n<65?'#618244':'#184731'
    const gap=Math.max(0,Math.min(1,Math.max(1510-x,y-1160)/38))
    const fade=Math.min(1,Math.abs(n-53)/10)
    layer.globalAlpha=gap*edge*fade*(n<53 ? .31 : .64)
    layer.fillRect(i,j,1,1)
  }
  c.drawImage(img,1040,1010,616,456)
  breezeLayer(c,seed)
  let rng=3565
  const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<3400;i++){
    const x=1040+rand()*616,y=1010+rand()*456
    const n=green(Math.min(1590,Math.max(1110,x)),Math.min(1400,Math.max(1080,y)),seed)
    if(Math.min(x-1040,1656-x,y-1010,1466-y)<rand()*79)continue
    if(n===null||n<53+rand()*6||Math.hypot(x-1150,y-1200)<55||Math.hypot(x-1550,y-1200)<45)continue
    const a=rand()*6.28,r=2+rand()**3*15
    c.beginPath();c.ellipse(x,y+2,r,r*.44,a,0,6.29)
    c.fillStyle='#0b140d5a';c.fill()
    c.beginPath();c.ellipse(x,y,r,r*.45,a,0,6.29)
    c.fillStyle=['#9fba53a5','#4e7826dd','#23421d9e','#718a36aa'][i%4]
    c.fill()
    c.strokeStyle='#c2ca6466';c.lineWidth=.75;c.stroke()
    if(r>7){
      c.beginPath()
      c.moveTo(x-Math.cos(a)*r,y-Math.sin(a)*r)
      c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
      c.strokeStyle='#b9be6f88';c.stroke()
    }
  }
  c.restore()
}

export function parkSky(c,s){
  gusts(c,s)
  const hot=parkLight(s.time)
  if(hot===1)return
  c.save()
  c.globalAlpha=.58*(1-hot)
  c.translate(1350,1210)
  c.scale(1,.7)
  const shade=c.createRadialGradient(0,0,80,0,0,520)
  shade.addColorStop(0,'#0b2737')
  shade.addColorStop(1,'#0b273700')
  c.fillStyle=shade
  c.fillRect(-520,-520,1040,1040)
  c.restore()
}
