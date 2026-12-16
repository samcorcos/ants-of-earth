import {learnedWalk} from './trail-origin.js'
import {travelProgress,raidSchedule,tripClock,raiding} from './raids.js'
import {landmark} from './hazel.js'
import {riverBand} from './breeze-view.js'
import {washLabel} from './markers.js'
import * as paths from './data/atlas-paths.js'
import {isWindow} from './cover.js'
import {localRelief} from './landsat.js'
import {pantryTime,lowSugarTime,starvationTime,sugarStatus} from './economy.js'
import {view as sunPose,spanPoint,park as parkNorth} from './sunrise-map.js'
import {sunriseOptions,sunriseBerry} from './sunrise.js'
import {roadLabel} from './road-memory.js'
import {replayList,snapshot,carriers,drawCarriers} from './tracememory.js'
import {retrace} from './old-trail.js'
import {parkSeed,parkAnchor} from './park.js'
import {patchPlan} from './patch-routes.js'
import {originalPeach} from './canopy.js'
import {patchOverlay} from './mechanics/park.view.js'
import {neighbors,migrationWalk,walkPosition,bankLanding,previewWalk} from './greenways.js'
import {oceanDepth,oceanView,oceanPin,shorePin} from './pacific-atlas.js'
import {layout} from './pacific-site.js'
import {islandReady as pacificReady} from './pacific-world.js'
// Natural Earth and NHD are public domain. Offline data and projections
// are documented in research/earth.md. Supply is a schematic view.
import {americanRiver,lakeNatoma,globeRelief,stateRelief} from './geography.js'
import {yardLayer} from './yard.js'
import {drawBiome} from './biomes.js'
import {drawHabitat} from './habitat-view.js'
import {drawShaft} from './entrances.js'
import {drawAnt,drawFood} from './art.js'
import {fairOaks,homeAnchor as riverHome,projected,riverPlan,riverOverlay} from './river-plan.js'
import {shorePlan,shoreOverlay} from './shore-plan.js'
import {lakeFrame,lakeSeed} from './natoma.js'
const lakeAnchor=[lakeFrame.x+1150*lakeFrame.scale,lakeFrame.y+1200*lakeFrame.scale]
const homeAnchor=w=>isWindow(w.seed)?parkAnchor(1150,1200,w.seed):w.seed===parkSeed?parkAnchor():w.seed===lakeSeed?lakeAnchor:bankLanding(w.seed)??riverHome(w)
import {placeName} from './place.js'
// Regional and global outlines are derived from Natural Earth (research/atlas.md).
const cream='#fff4d4', gold='#ffda7f', mint='#b7edaa', red='#ff9676', ink='#0d201a'
const tau=Math.PI*2
// Project the actual Willow Creek nest and river landmarks, so the pin
// stays over the entrance as the creek board comes into focus.
const local={home:homeAnchor({}),...neighbors,creek:projected(1150,1200)}
const localSites=world=>({...local,home:homeAnchor(world)})

// Move overlapping labels, never the coordinates used for a walk.
function offsetPin(c,id,home,x,y,color,atSpan,spanY){
  let u,v
  if(atSpan){
    // A full nest badge here hides Sunrise. The nearby selectable cells
    // are on its south side. A small dot keeps the exact walk endpoint.
    if(id!=='home')return [x,y]
    u=x+70;v=spanY+20
  }else{
    if(!Object.hasOwn(neighbors,id)||Math.abs(home[0]-x)>=130||Math.abs(home[1]-y)>=89)return [x,y]
    u=x+(home[0]>x?-143:143);v=id==='garden'?88:290
  }
  const leader='M'+x+' '+y+'L'+u+' '+v
  line(c,leader,4,ink)
  line(c,leader,1,color)
  dot(c,x,y,4,color,ink)
  return [u,v]
}

function drawWalk(c,route,short){
  const path=new Path2D()
  for(const p of route.trail)path.lineTo(...p.at)
  c.save()
  c.lineJoin=c.lineCap='round'
  if(short)c.setLineDash([6,7])
  line(c,path,7,ink)
  line(c,path,4,short?gold:mint)
  c.restore()
}

function drawWalker(c,x,y,bearing,color){
  c.save();c.translate(x,y);c.rotate(bearing)
  dot(c,0,0,10,ink,color,1.5)
  c.fillStyle=color;c.fill(new Path2D('M-5 -6L7 0L-5 6L-2 0Z'))
  c.restore()
}
const regional={creek:[264,181],coast:[246,250],forest:[313,179],desert:[423,308]}
import {freightLinks,supplyRoute} from './supply.js'
import {currentRelay,sealed,sameEdge,linkName} from './relay.js'
const cache=new WeakMap()
const art=[]

function dot(c,x,y,r,color,border,width=1){
  c.beginPath()
  c.arc(x,y,r,0,tau)
  if(color){c.fillStyle=color;c.fill()}
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function plate(c,x,y,w,h,color,stroke){
  c.beginPath()
  c.roundRect(x,y,w,h,h/2)
  c.fillStyle=color
  c.fill()
  if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}
}
function text(c,x,y,t,color=cream,size=14,style='bold',font='Arial'){
  c.fillStyle=color
  c.textAlign='center'
  c.textBaseline='middle'
  c.font=style+' '+size+'px '+font
  c.fillText(t,x,y)
}
function line(c,d,width,color){
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke(typeof d==='string'?new Path2D(d):d)
}
// The same California zone II coordinates underpin both the 30 m scene
// and the public hydrography. The individual yards and nests are fictional.
function grounds(c){
  c.fillStyle='#243923'
  c.fillRect(0,0,650,460)
  if(localImage?.naturalWidth){
    c.drawImage(localImage,0,0,650,460)
    c.fillStyle='#0b221a66'
    c.fillRect(0,0,650,460)
  }
  const water=new Path2D(americanRiver),lake=new Path2D(lakeNatoma)
  for(const feature of [water,lake]){
    line(c,feature,4,'#12383bb0')
    line(c,feature,2,'#64999f88')
  }
  c.fillStyle='#29607265'
  c.fill(lake,'evenodd')
  c.setLineDash([5,7]);line(c,water,1,'#ace8ea9c');c.setLineDash([])
  c.save()
  c.shadowColor='#101709';c.shadowBlur=7
  text(c,127,112,'Fair Oaks','#f7eecc',27,'italic','Georgia')
  text(c,120,144,'CALIFORNIA',cream,12,'normal')
  text(c,465,291,'American River','#fff8ce',19,'italic','Georgia')
  text(c,533,130,'Lake Natoma','#fff8ce',18,'italic','Georgia')
  line(c,'M558 145l17 29M465 273L492 232',1.4,'#fff6d5aa')
  c.restore()
  plate(c,470,350,154,31,ink+'cb')
  line(c,'M486 362v7h61v-7',1.8,cream)
  text(c,582,367,'1 km',cream,14)
}

let globe,state,localImage
function loadRelief(ui){
  if(!globe){
    localImage=new Image()
    localImage.onload=()=>{art[0]=art[3]=null}
    localImage.src=localRelief
    globe=new Image()
    state=new Image()
    globe.src=globeRelief
    state.src=stateRelief
    globe.onload=()=>{art[2]=null}
    state.onload=()=>{art[1]=art[3]=null}
  }
  for(const im of [globe,state,localImage])if(!im.complete)im.addEventListener('load',()=>{
    if(ui.canvas.isConnected&&!ui.ground&&(im===globe?ui.level===2:ui.supply||ui.level===(im===state?1:0)))draw(ui)
  },{once:true})
}

function backdrop(level){
  if(art[level])return art[level]
  let seed=347
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const b=document.createElement('canvas')
  b.width=1300;b.height=920
  const c=b.getContext('2d')
  c.scale(2,2)
  const {americas,california,rivers}=geography()
  c.lineCap=c.lineJoin='round'
  if(level===0)grounds(c)
  else if(level===1){
    c.fillStyle='#1b434b';c.fillRect(0,0,650,460)
    if(state?.naturalWidth){
      c.drawImage(state,0,0,650,460)
      c.fillStyle='#071f2a88';c.fillRect(0,0,650,460)
      c.save()
      c.clip(california)
      c.drawImage(state,0,0,650,460)
      c.fillStyle='#34513338';c.fillRect(0,0,650,460)
      c.restore()
    }else{
      c.fillStyle='#899347';c.fill(california)
    }
    line(c,rivers,1.2,'#1f6481')
    line(c,california,1.35,'#fff7c7da')
    text(c,114,332,'Pacific Ocean','#dcebc6aa',20,'italic','Georgia')
    text(c,438,203,'Sierra Nevada','#e4eac590',16,'italic','Georgia')
    text(c,507,355,'Mojave','#e4eac590',16,'italic','Georgia')
  }else{
    c.fillStyle='#0a1620';c.fillRect(0,0,650,460)
    for(let i=0;i<800;i++)dot(c,rand()*650,rand()*460,.15+rand()*.82,'#f5f6e990')
    const sea=c.createRadialGradient(226,127,0,310,236,192)
    sea.addColorStop(0,'#4b9fac');sea.addColorStop(.85,'#163c5f')
    sea.addColorStop(.93,'#336c81');sea.addColorStop(1,'#10233000')
    dot(c,310,236,192,sea)
    if(globe?.naturalWidth){
      c.save();c.beginPath();c.arc(310,236,178,0,tau);c.clip()
      c.drawImage(globe,132,58,356,356)
      c.fillStyle='#05374728';c.fillRect(132,58,356,356);c.restore()
    }else{
    c.fillStyle='#b0b272'
    c.fill(americas,'evenodd')
    c.save()
    c.clip(americas,'evenodd')
    for(let i=0;i<5000;i++){
      const x=rand()*356+132,y=rand()*356+58
      dot(c,x,y,rand()*14,Math.abs(y-236)>132?'#fffee52b':Math.abs(y-236)<52?'#1f653e33':rand()>.42?'#635e2422':'#954e2033')
    }
    c.restore()
    line(c,americas,.7,'#e6efd4ad')
    }
    for(let i=1;i<=11;i++){
      c.beginPath();c.ellipse(310,236,178*Math.sin(i*tau/24),178,0,0,tau)
      c.lineWidth=.55;c.strokeStyle='#d2f6f218';c.stroke()
      const y=236+178*Math.cos(i*tau/24),dx=178*Math.sin(i*tau/24)
      line(c,'M'+(310-dx)+' '+y+'h'+2*dx,.7,'#d2f6f229')
    }
    const dusk=c.createRadialGradient(267,181,42,310,236,180)
    dusk.addColorStop(0,'#10213100');dusk.addColorStop(.73,'#06152933');dusk.addColorStop(.97,'#081a2c91');dusk.addColorStop(1,'#b2e9e660')
    dot(c,310,236,178,dusk,'#a7e2e476',1.3)
  }
  for(let i=0;i<14000;i++)dot(c,rand()*650,rand()*460,rand()*.74,rand()>.5?'#ffffce18':'#2015011c')
  const frame=c.createRadialGradient(325,232,134,325,232,401)
  frame.addColorStop(0,'#06181f00');frame.addColorStop(1,'#071817d1')
  c.fillStyle=frame;c.fillRect(0,0,650,460)
  art[level]=b
  return b
}

// At yard scale, a single shipment can disappear off either edge of the
// atlas. This schematic expands Fair Oaks alongside the statewide branches.
// Card positions trade geographic precision for space to read each leg.
const stations={
  home:[78,190],garden:[185,88],house:[185,292],creek:[292,190],
  forest:[478,88],coast:[478,292],desert:[568,190]
}
const choice=new WeakMap(),freight=new WeakMap()
const coral='#ff9e84', danger='#ff795e', sky='#9bdcef'
const cargoColor=kind=>kind==='protein'?coral:gold
const arrival=t=>Math.max(0,Math.ceil((1-t.progress)*t.duration))
const pathOf=t=>t.route??[t.from,t.to]
const owned=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const travelNames={reunite:'Reunion',exchange:'Kin sugar',kinReturn:'Kin protein',found:'Founding flight',red:'Red queen',theft:'Red raid',raid:'Raiding party',move:'Migrants',return:'Party returning'}

function report(n,w){
  const t=w.trips.filter(t=>t.to===n.id).sort((a,b)=>arrival(a)-arrival(b))
  const raid=t.find(t=>t.kind==='theft'||t.kind==='red')
  const reason=(tag,detail,priority=0)=>({tag,detail,priority})
  if(raid?.kind==='theft'){
    const {tag,clock}=raidSchedule(w,raid)
    return reason(tag,(raiding(w,raid)?'Defend the entrance':'Protect the workers')+' · '+clock,8)
  }
  if(raid)return reason(travelNames[raid.kind]+' · '+arrival(raid)+'s','Red is sending a queen here.',8)
  if(t.length&&!owned(n))return reason(travelNames[t[0].kind]||'In transit',n.detail,1)
  if(!owned(n))return reason(({red:'Red · '+n.defense+' defense',kin:'Independent kin',wild:'Open ground'})[n.owner]||'Abandoned',
    n.owner==='red'?'Raid from a neighboring nest to reopen this ground.':n.detail)
  const s=n.sim, p=s.pledge, e=s.ecology
  if(!s.sugar&&!s.lineage?.economy?.tray?.ripe)return reason('Out of sugar',sugarStatus(s)+'. Worker loss in '+Math.max(0,Math.ceil(starvationTime-(s.hungry||0)))+'s without food.',9)
  if(p?.state==='dry')return reason('Source empty','Choose another food source for the promised convoy.',6)
  if(p?.state==='blocked')return reason('Route cut','Restore control of a relay or choose another recipient.',6)
  const seconds=pantryTime(s,s.ants.filter(a=>!a.rival&&!a.visiting).length)
  if(seconds<=lowSugarTime&&!t.some(x=>x.kind==='supply'&&!x.interrupted&&x.cargo!=='protein'&&arrival(x)<seconds))
    return reason('Sugar · '+Math.ceil(seconds)+'s',s.sugar+' sugar in store. '+sugarStatus(s)+'.',5)
  if(s.sugar<=2)return reason('Low sugar · '+s.sugar,sugarStatus(s)+'. Check the foraging route.',5)
  if(s.larvae&&!s.protein)return reason('Needs protein','Larvae are waiting. Gather prey or send protein.',5)
  if(n.id==='creek'&&e?.phase==='Water rising'&&!e.secured)return reason('Rising water','Move stores to the high bank before the flood.',6)
  if(n.id==='coast'&&e?.phase==='High tide'&&!e.secured)return reason('High tide','Recall foragers to keep beach loads safe.',4)
  if(p){
    const tag={full:'Recipient full',reserve:'Holding reserve',busy:'Route busy',transit:'On the move',packing:washLabel(w,p)||'Packing '+p.packed+'/'+p.needed}
    return reason(tag[p.state]||'Packing',p.state==='reserve'?'Gather more locally before sending food.':'A standing promise draws on this nest’s foraging trail.',p.state==='busy'?3:1)
  }
  const inbound=t.find(t=>t.kind==='supply'||t.kinEndpoint)
  if(inbound)return reason((inbound.cargo==='protein'?'Protein':'Sugar')+' · '+arrival(inbound)+'s',n.detail,1)
  const loads=w.trips.filter(t=>(t.kind==='supply'||t.kinEndpoint)&&pathOf(t).slice(1,-1).includes(n.id)).length
  if(loads)return reason('Relay · '+loads+(loads===1?' load':' loads'),'Keep this nest to preserve the supply route.',3)
  const stock=s.sugar+' sugar · '+s.protein+' protein'
  return reason(e?.phase||'Well supplied',stock)
}

function atlasGround(){
  if(art[3])return art[3]
  const b=document.createElement('canvas')
  b.width=1300;b.height=920
  const c=b.getContext('2d')
  c.scale(2,2)
  c.drawImage(backdrop(0),0,0,346,396)
  c.save()
  c.beginPath();c.rect(334,0,316,396);c.clip()
  c.drawImage(backdrop(1),178,-4,643,400)
  c.restore()
  c.fillStyle='#081c1aa3';c.fillRect(0,0,650,460)
  c.fillStyle='#0c1d18';c.fillRect(0,398,650,62)
  c.setLineDash([3,7])
  line(c,'M334 45V338',1,'#ffe6bc83')
  c.setLineDash([])
  c.fillStyle='#071712ce';c.fillRect(0,0,650,43)
  text(c,60,22,'Fair Oaks',cream,17,'normal','Georgia')
  text(c,593,22,'California',cream,17,'normal','Georgia')
  for(const [x,color,title] of [[160,gold,'Sugar'],[244,coral,'Protein'],[334,sky,'Travel']]){
    dot(c,x,22,5,color)
    text(c,x+31,23,title,cream,13)
  }
  c.setLineDash([3,4]);line(c,'M414 22H438',2.5,cream);c.setLineDash([])
  text(c,473,23,'Planned',cream,13)
  art[3]=b
  return b
}

// Paint only the exposed part of a lane, so both an outbound load at 0%
// and an almost-arrived load at 99% stay clear of the station labels.
function lane(c,from,to,color,width,dash,progress,offset=0){
  const a=stations[from],b=stations[to]
  if(!a||!b||a===b)return
  const x=b[0]-a[0],y=b[1]-a[1],length=Math.hypot(x,y)
  // Offset the two directions independently and intersect the resulting
  // line with the padded station rectangle at each end.
  const dx=x/length,dy=y/length
  const trim=k=>Math.min((68+Math.sign(dx)*dy*k)/Math.abs(dx),(29-Math.sign(dy)*dx*k)/Math.abs(dy))
  const left=trim(offset),right=length-trim(-offset)
  let pin
  c.save()
  c.translate(...a);c.rotate(Math.atan2(y,x));c.translate(0,offset)
  const path='M'+left+' 0H'+right
  line(c,path,width+3,'#0b1b1ae3')
  c.setLineDash(dash);line(c,path,width,color);c.setLineDash([])
  if(progress!=null){
    const inset=10
    const p=left+inset+(right-left-2*inset)*progress
    pin={x:a[0]+p*dx-dy*offset,y:a[1]+p*dy+dx*offset}
    c.translate(p,0)
    dot(c,0,0,9,ink,color,1.5)
    c.fillStyle=color;c.fill(new Path2D('M-4 -5L6 0L-4 5L-2 0Z'))
  }
  c.restore()
  return pin
}

function closure(c,[x,y],[a,b]){
  c.save()
  c.translate((x+a)/2,(y+b)/2)
  dot(c,0,0,10,ink,danger,1)
  line(c,'M-4 -4L4 4M-4 4L4 -4',2.8,danger)
  c.restore()
}

function drawNetwork(c,ui,action){
  const {world:w,selected,onSelect}=ui
  const node=id=>w.nodes.find(n=>n.id===id)
  const name=id=>node(id)?.name||id
  const reports=new Map(w.nodes.map(n=>[n.id,report(n,w)]))
  const current=node(selected)??node(w.active)
  const info=reports.get(current.id)
  const plans=[]
  const active=w.trips.map(t=>({...t,trip:t,path:pathOf(t),
    broken:t.kinEndpoint?t.interrupted:t.kind==='supply'&&(t.interrupted||pathOf(t).slice(1).some((id,i)=>!owned(node(id))||t.stops?.[i]!=null&&t.stops[i]!==node(id).sim.seed))}))
  for(const [a,b] of freightLinks(w)){
    const on=owned(node(a))&&owned(node(b))
    if(sealed(w,a,b)){
      lane(c,a,b,danger,3,[4,4])
      closure(c,stations[a],stations[b])
    }else if(on&&sameEdge(a,b,w.bypass)){
      lane(c,a,b,mint,4,[])
    }else lane(c,a,b,on?'#b4cbb4a3':'#a4a9977a',on?2.5:1.4,on?[]:[2,6])
  }
  for(const n of w.nodes)if(owned(n)){
    const p=n.sim.pledge
    for(const to of new Set([p?.to,n.aid])){
      if(!to||active.some(t=>t.kind==='supply'&&t.from===n.id&&t.to===to))continue
      const kind=to===p?.to?p.kind:'sugar'
      const path=supplyRoute(w,n.id,to)
      plans.push({from:n.id,to,kind,path})
      if(path)for(let i=1;i<path.length;i++){
        lane(c,path[i-1],path[i],cargoColor(kind),2.5,[4,5],.5)
      }
    }
  }
  const concerned=t=>t.path?.includes(current.id)||t.from===current.id||t.to===current.id
  for(const t of active){
    const path=t.path
    const hostile=t.kind==='theft'||t.kind==='red'
    const color=t.broken||hostile?danger:t.kind==='supply'?cargoColor(t.cargo):sky
    const step=Math.max(0,Math.min(travelProgress(t)??0,1))*(path.length-1)
    const leg=Math.min(path.length-2,Math.floor(step))
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1]
      const counter=active.some(v=>v.path.some((id,k)=>id===b&&v.path[k+1]===a))
      const pin=lane(c,a,b,color,concerned(t)?4:3,t.broken?[3,4]:[],leg===i?step-leg:null,counter?11:0)
      if(pin){
        const title=(t.kind==='supply'?t.cargo||'sugar':travelNames[t.kind])+' · '+t.path.map(name).join(' → ')+' · '+tripClock(w,t)
        action(pin.x,pin.y,22,22,()=>{freight.set(w,t.trip);onSelect(t.to)},title)
      }
    }
  }
  const brief=[]
  for(const n of w.nodes){
    const xy=stations[n.id]
    if(!xy)continue
    const [x,y]=xy
    const r=reports.get(n.id)
    const chosen=n===current
    const here=n.id===w.active
    const color=n.owner==='us'?mint:n.owner==='red'?red:n.owner==='kin'?sky:cream
    const urgent=r.priority>=5
    const title=n.name+' · '+r.tag
    brief.push(title)
    if(chosen){
      c.beginPath();c.roundRect(x-70,y-31,140,62,14)
      c.fillStyle='#efba5355';c.fill()
      c.lineWidth=1.4;c.strokeStyle=gold;c.stroke()
    }
    c.beginPath();c.roundRect(x-66,y-27,132,54,11)
    c.fillStyle=urgent?'#3b211c':chosen?'#2d321c':'#0c201ef9';c.fill()
    c.lineWidth=chosen?2:1;c.strokeStyle=chosen?gold:urgent?danger:color+'b3';c.stroke()
    if(here)dot(c,x-56,y-23,5,gold,ink,1.4)
    text(c,x,y-9,n.name,color,14)
    text(c,x,y+11,r.tag,urgent?'#ffac8c':r.priority?gold:cream,13,'normal')
    action(x,y,135,56,()=>{freight.delete(w);onSelect(n.id)},title+' · '+r.detail)
  }
  let note=info.detail,primary=current.name
  const moving=active.filter(concerned).sort((a,b)=>Number(b.to===current.id)-Number(a.to===current.id)||arrival(a)-arrival(b))
  const trip=moving.find(t=>t.trip===freight.get(w)&&t.to===current.id)??moving[0]
  const plan=plans.find(p=>p.from===current.id)??plans.find(concerned)
  if(owned(current)){
    const s=current.sim
    const stock=s.sugar+' sugar · '+s.protein+' protein'
    primary+=' · '+stock
    if(note===stock)note=info.tag
  }
  if(trip){
    const load=trip.kind==='supply'?trip.cargo||'sugar':travelNames[trip.kind]
    note=load[0].toUpperCase()+load.slice(1)+' · '+tripClock(w,trip)+' · '+trip.path.map(name).join(' → ')
    if(trip.broken)note='Relay lost · '+note
    if(moving.length>1)primary+=' · '+moving.length+' trips'
  }else if(plan){
    const p=node(plan.from).sim.pledge
    const pledge=p?.to===plan.to
    const stage=pledge?({dry:'Source empty',reserve:'Local reserve',packing:p.packed+'/'+p.needed+' packed'+(p.washout?' · '+washLabel(w,p):''),busy:'Route busy',full:'Recipient full',blocked:'Route cut'})[p.state]:'Auto relief'
    note=(stage||'Planned')+' · '+plan.kind+' · '+name(plan.from)+' → '+name(plan.to)
    if(!plan.path&&stage!=='Route cut'&&stage!=='Route busy')note+=' · unavailable'
  }
  if(info.priority>=5){
    primary+=' · '+info.tag
    if(!trip||info.priority>=8)note=info.detail
    if(info.priority===9){
      const relief=moving.find(t=>t.to===current.id&&t.kind==='supply'&&t.cargo!=='protein'&&!t.broken)
      if(relief)note='Worker loss in '+Math.max(0,Math.ceil(120-(current.sim.hungry||0)))+'s without food · Sugar due in '+arrival(relief)+'s from '+name(relief.from)
    }
  }
  for(const [y,label,color,style] of [[355,primary,info.priority>=5?red:gold,'bold'],[379,note,cream,'normal']]){
    c.font=style+' 15px Arial'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.fillText(label?.replaceAll(' · ','  ·  ')||'',325,y,625)
  }
  const relay=currentRelay(w)
  if(relay)brief.push(linkName(w,relay.closed)+' closed to convoys')
  if(w.bypass)brief.push('Direct supply trail '+linkName(w,w.bypass))
  ui.canvas.setAttribute('aria-label','Supply schematic. '+brief.join('. ')+'. '+note+'. Arrows select sites. Enter confirms. S switches map views.')
}

// Zoom to the actual yard. All displayed coordinates come from the selected
// simulation. Hidden food and unseen rival workers are never hit targets.
const frame={x:325,y:198,h:396}
const magnify=[.162, .33, .72, 1.54, 3]
const workerName=a=>'Worker '+(a.number??a.id+1)
// A return visit should find the same individual, even when the colony has
// sent a different carrier out. Worker IDs can repeat after recolonization.
const tracked=new WeakMap()
function remembered(site){
  const a=tracked.get(site?.sim)
  return a&&site.sim.ants.includes(a)&&!a.rival?a:null
}
const validWorkers=s=>s.ants.filter(a=>!a.rival)
function detailReady(ui,layer){
  if(!ui.canvas.isConnected)return
  const active=ui.sun?ui.sun.ground:ui.history?ui.history.image:ui.ground?.layer
  if(active!==layer)return
  // A flight blends snapshots. Refresh the destination when it lands.
  if(ui.flying)ui.finer=true
  else draw(ui)
}
function groundLayer(s,ui){
  // The Lake Natoma descent reads this layer on every animation frame.
  // An open Atlas needs an explicit repaint when the terrain arrives.
  return yardLayer(s,c=>{
    drawBiome(c,s)
    drawShaft(c,s)
    if(s.ecology)drawHabitat(c,s,p=>p,1)
    for(const f of s.foods)if(f.seen&&f.amount&&!(s.habitat==='garden'&&f.id===3))drawFood(c,f,s.time)
  },layer=>{if(ui)detailReady(ui,layer)})
}
function workerSpot(s,a){
  return a?.inside||!a?s.home:a
}
function focusWorker(ui,a){
  const g=ui.ground
  const spot=workerSpot(g.site.sim,a)
  g.focus=a.id
  g.freePan=false
  tracked.set(g.site.sim,a)
  if(g.preview)return draw(ui)
  g.x=spot.x;g.y=spot.y
  g.step=Math.max(2,g.step)
  glide(ui)
}
function follow(ui){
  const g=ui.ground
  if(!g)return
  ui.onVisit?.(g.site.id,g.focus)
}
function siteTarget(ui){
  return ui.world.nodes.find(n=>n.id===ui.selected)
}
function openGround(ui,closeUp=false){
  const from=viewAnchor(ui)
  if(ui.ground){
    ui.ground=null
    fly(ui,from)
    return
  }
  const n=siteTarget(ui)
  if(!owned(n))return
  const s=n.sim,workers=validWorkers(s)
  const a=remembered(n)??workers.find(a=>a.load&&!a.inside&&a.source===s.pledge?.source)??
    workers.find(a=>a.load&&!a.inside)??workers.find(a=>a.id===s.player)??workers[0]
  if(a)tracked.set(s,a)
  const point=workerSpot(s,a)
  ui.ocean=null
  ui.ground={site:n,layer:groundLayer(s,ui),focus:a?.id,x:point.x,y:point.y,step:closeUp?2:0}
  fly(ui,from)
}
function groundZoom(ui,dir,at){
  const g=ui.ground
  if(dir>0&&!g.step)return openGround(ui)
  const step=Math.max(0,Math.min(magnify.length-1,g.step-dir))
  if(step===g.step)return
  const center=at||frame
  // A wide view clamps the camera near board edges. Recompute the exact
  // center at every step until the player deliberately pans away.
  if(at)g.freePan=true
  if(!g.freePan&&!g.preview){
    const s=g.site.sim
    const f=workerSpot(s,s.ants.find(a=>a.id===g.focus))
    g.x=f.x;g.y=f.y
  }else{
    const k=1/magnify[g.step]-1/magnify[step]
    g.x+=(center.x-frame.x)*k;g.y+=(center.y-frame.y)*k
  }
  g.step=step
  glide(ui)
}
function groundPose(g){
  const k=magnify[g.step]
  const clamp=(v,margin,max)=>margin*2>=max?max/2:Math.min(max-margin,Math.max(margin,v))
  g.x=clamp(g.x,frame.x/k,3200);g.y=clamp(g.y,frame.y/k,2200)
  return {k,tx:frame.x-k*g.x,ty:frame.y-k*g.y}
}

function glide(ui){
  const g=ui.ground,from=g.pose,to=groundPose(g)
  if(!from||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return draw(ui)
  const start=performance.now()
  function animate(now){
    if(!ui.canvas.isConnected||ui.ground!==g)return
    const t=Math.min(1,(now-start)/290)
    const mix=(a,b)=>a+(b-a)*t*t*(3-2*t)
    draw(ui,{k:mix(from.k,to.k),tx:mix(from.tx,to.tx),ty:mix(from.ty,to.ty)})
    if(t<1)ui.flight=requestAnimationFrame(animate)
  }
  animate(start)
}

function crossing(ui){
  const g=ui.ground,s=g.site.sim
  const lake=s.mode==='natoma',park=s.mode==='park'
  if(!lake&&!park&&g.site.id!=='creek')return
  if(g.preview){
    g.preview=null
    Object.assign(g,g.before)
  }else{
    const local=g.site.id===ui.world.active
    const plan=park?patchPlan(s,local?g.focus:undefined):lake?shorePlan(s):riverPlan(s)
    if(!plan)return
    g.before={x:g.x,y:g.y,step:g.step}
    g.preview=plan
    if(park)Object.assign(g,{x:1350,y:(plan.bridge.waypoints[0].y+s.home.y)/2,step:2})
    else Object.assign(g,{x:lake?1310:1010,y:lake?985:1620,step:1})
  }
  glide(ui)
}
function inspectRoute(ui,bridge){
  const g=ui.ground,p=g.preview
  if(!p)return
  if(p.bridge){
    const route=bridge?p.bridge:p.direct
    const repeat=!!p.first&&p.first.id===g.focus
    ui.onVisit?.(g.site.id,null,{id:p.id,points:route.waypoints,repeat})
  }else if(p.scout){
    const a=validWorkers(g.site.sim).find(a=>a.id===g.focus)
    if(a&&!a.load&&!a.inside)ui.onVisit?.(g.site.id,a.id,{scout:p.scout})
  }
}
function entranceLabels(c,g,caption){
  const {home,shaft,foods}=g.site.sim
  const {k,tx,ty}=g.pose
  const x=tx+k*shaft.x,y=ty+k*shaft.y
  if(x<25||x>620||y<100||y>268)return
  c.save()
  c.lineCap='round'
  c.beginPath();c.moveTo(x,y);c.lineTo(tx+k*foods[0].x,ty+k*foods[0].y)
  c.lineWidth=6;c.strokeStyle=ink;c.stroke()
  c.setLineDash([2,5]);c.lineWidth=3;c.strokeStyle=cream;c.stroke();c.setLineDash([])
  dot(c,x,y,10,ink,cream,2)
  const m=tx+k*home.x,n=ty+k*home.y
  if(m>90&&n>100&&n<268){
    plate(c,m-81,n-13,56,26,ink+'ec')
    text(c,m-53,n,'Main',cream,14)
  }
  const left=x>490?x-151:x+19
  plate(c,left,y-8,132,26,ink+'ee')
  text(c,left+66,y+5,caption,cream,14)
  c.restore()
}
function crossingControls(ui,c,action,focus){
  const g=ui.ground,p=g.preview
  const lake=g.site.sim.mode==='natoma',park=g.site.sim.mode==='park'
  const title=p?'Close crossing · R':park?'Peach routes · R':lake?'Mud crossing · R':'River crossing · R'
  plate(c,250,10,155,34,p?gold:ink+'ef',gold)
  text(c,327,28,title,p?ink:gold,14)
  action(327,27,155,35,()=>crossing(ui),title)
  if(!p)return park?'R compares peach routes in the current light.':lake?'R previews the mud crossing.':'R previews the river crossing.'
  plate(c,13,49,205,29,ink+'ec')
  text(c,115,64,lake||park?p.phase:'Peak water · '+p.phase,'#a4ecff',14)
  if(park){
    plate(c,228,49,256,29,ink+'ec')
    text(c,356,64,p.scent,'#ffe694',14)
  }
  const {k,tx,ty}=g.pose
  const east=park&&p.east&&p.east.id===g.focus?'East shaft · ~'+p.east.seconds+'s':null
  if(east)entranceLabels(c,g,east)
  const x=tx+k*(lake?1650:910),y=ty+k*(lake?805:1410)
  if(!park&&x>124&&x<636&&y>100&&y<284){
    plate(c,x-118,y-13,97,26,ink+'ee')
    text(c,x-70,y,lake?'East tip  ›':'Dry log  ›',mint,14)
  }
  const label=(x,y,width,caption,active,cb)=>{
    plate(c,x,y,width,36,active?gold:ink+'f5',gold)
    text(c,x+width/2,y+19,caption,active?ink:gold,14)
    action(x+width/2,y+18,width,36,cb,caption)
  }
  c.fillStyle=ink+'f4';c.beginPath();c.roundRect(11,293,628,54,13);c.fill()
  const carrier=[p.first,p.next,east&&p.east].find(v=>v&&v.id===g.focus)
  const note=carrier?'Worker '+carrier.number+(east?' · Repeat':carrier.load?' · load '+carrier.load:' · first load'):park?'If this light holds':p.bridge?p.food+' · review a trail':p.scout?(lake?'Explore the north bank':'Explore the south bank'):'Far bank depleted'
  const detail=park?carrier?.hint||p.hint:lake?(p.bridge?'Mud slows loaded ants. Compare the dashed shortcut with the longer dry trail.':
    p.scout?'Scout with a free worker. Return to this map to plan a dry trail around the east tip.':
    'Look for fruit on dry ground. The green dot marks the eastern tip of the mudflat.'):p.bridge?'Flood · dashed trail slows recruiting. Return over the log for +1 sugar.':
    p.scout?'Scout with a free worker. A loaded return over the log during flood earns +1 sugar.':
    'Return over the log with a load during the flood to earn +1 sugar.'
  text(c,111,309,note,cream,14)
  text(c,325,332,detail,cream,14,'normal')
  if(p.bridge){
    const direct='1  Direct · ~'+(carrier?.direct??p.direct.seconds)+'s'
    const bridge=(park?'2  '+p.label+' · ~':lake?'2  East tip · ~':'2  Log · ~')+(carrier?.bridge??p.bridge.seconds)+'s'
    // A seed comparison can favor either line. Its caption names the
    // current mark separately. Without a forecast, neither wins by default.
    const seed=park&&g.site.sim.lineage?.species==='seed'
    label(216,284,197,direct,carrier?.grain?.direct===true,()=>inspectRoute(ui,false))
    label(423,284,204,bridge,!seed||carrier?.grain?.direct===false,()=>inspectRoute(ui,true))
    return [p.phase,p.scent,note,direct,bridge,east,detail].filter(Boolean).join('. ')
  }
  if(p.scout&&focus&&!focus.inside&&!focus.load){
    const caption='1  Scout far bank · '+workerName(focus)
    label(335,284,295,caption,true,()=>inspectRoute(ui,false))
    return [p.phase,note,detail,caption].join('. ')
  }
  if(p.scout)text(c,429,309,'Pick a free worker · ‹  ›',gold,14)
  return [p.phase,note,detail].join('. ')
}

function groundView(ui,c,action,pose){
  const g=ui.ground,s=g.site.sim
  g.pose=pose||groundPose(g)
  const {k,tx,ty}=g.pose
  c.fillStyle='#0b1715';c.fillRect(0,0,650,460)
  c.save()
  c.beginPath();c.rect(0,0,650,frame.h);c.clip()
  c.translate(tx,ty);c.scale(k,k)
  c.drawImage(g.layer,0,0)
  const workers=validWorkers(s)
  const focus=workers.find(a=>a.id===g.focus)
  const source=focus?.load?focus.source:s.pledge?.source??s.focus
  c.lineCap=c.lineJoin='round'
  for(const f of s.foods){
    if(!f.seen||!f.amount)continue
    const drawn=f.planned?.placed>=(f.fell||0)
    const route=drawn?f.planned.path:learnedWalk(s,f)
    if(route?.length){
      const bold=f.id===source
      const origin=drawn?s.home:route[0]
      c.beginPath();c.moveTo(origin.x,origin.y)
      for(const p of route)c.lineTo(p.x,p.y)
      c.lineTo(f.x,f.y)
      c.strokeStyle='#0b120eb0';c.lineWidth=(bold?6:3.5)/k;c.stroke()
      c.strokeStyle=cargoColor(f.kind);c.lineWidth=(bold?3:1.8)/k
      if(!drawn)c.setLineDash([5/k,4/k])
      c.stroke();c.setLineDash([])
    }
    if(g.step<2)dot(c,f.x,f.y,8/k,null,cargoColor(f.kind),1.6/k)
  }
  if(g.preview)(s.mode==='park'?patchOverlay:s.mode==='natoma'?shoreOverlay:riverOverlay)(c,g.preview,k)
  if(g.step<2){
    dot(c,s.home.x,s.home.y,11/k,null,mint,2/k)
    if(s.shaft)dot(c,s.shaft.x,s.shaft.y,8/k,null,mint,2/k)
  }
  for(const a of s.ants){
    if(a.inside||a.rival&&!a.visible)continue
    if(k<.5)dot(c,a.x,a.y,4/k,a.rival?red:a.load?cargoColor(a.load):mint,ink,1.4/k)
    else drawAnt(c,a,s.time+.00001,a,s.lineage?.species)
  }
  const spot=workerSpot(s,focus)
  const radius=Math.max(12/k,25)
  dot(c,spot.x,spot.y,radius,null,ink,4/k)
  dot(c,spot.x,spot.y,radius,null,gold,2/k)
  c.restore()
  const note=focus?(focus.inside?'Underground':focus.load?'Carrying '+focus.load:focus.reason||focus.task):'No worker available'
  const status=focus?workerName(focus)+' · '+note:note
  plate(c,11,10,231,30,ink+'ee')
  const pin=s.mode==='park'&&landmark(s.seed)
  text(c,126,26,(pin?'Hazel Ave · '+pin.short:g.site.name)+' · '+(g.step?Math.round(k/magnify[0])+'×':'Whole yard'),cream,14)
  for(const [x,dir] of [[570,1],[615,-1]]){
    plate(c,x-19,10,38,34,ink+'ee',gold)
    text(c,x,28,dir===1?'−':'+',gold,22)
    action(x,27,40,38,()=>groundZoom(ui,dir),dir===1?'Zoom out':'Zoom in')
  }
  plate(c,13,352,423,37,ink+'f2')
  c.font='bold 14px Arial';c.fillStyle=cream
  c.fillText(status,224,371,401)
  if(focus&&ui.onVisit){
    plate(c,445,352,192,37,gold)
    text(c,541,371,'Follow '+workerName(focus),ink,15)
    action(541,370,194,40,()=>follow(ui),'Visit '+g.site.name+' · '+status)
  }
  const handles=workers.filter(a=>!a.inside).map(a=>({a,x:tx+k*a.x,y:ty+k*a.y}))
  const max=Math.max(14,17*k)
  g.nearest=(x,y)=>{
    if(y>=frame.h)return
    let best=max,found
    for(const h of handles){
      const d=Math.hypot(x-h.x,y-h.y)
      if(d<best){best=d;found=h.a}
    }
    return found
  }
  const under=workers.filter(a=>a.inside)
  if(under.length){
    const x=tx+k*s.home.x,y=ty+k*s.home.y
    if(y>44&&y<338&&x>32&&x<616){
      plate(c,x-35,y+17,70,23,ink+'e5')
      text(c,x,y+29,under.length+' inside',mint,12)
      action(x,y+29,72,24,()=>focusWorker(ui,under[(under.indexOf(focus)+1)%under.length]),'Cycle underground workers')
    }
  }
  const canCompare=g.site.id==='creek'||s.mode==='natoma'||originalPeach(s,s.foods[0])&&s.foods[0].amount
  const hint=canCompare&&ui.onVisit?crossingControls(ui,c,action,focus):''
  if(s.sunrise&&!g.preview){
    plate(c,413,10,126,34,ink+'ef',gold)
    text(c,476,28,'Sunrise · U',gold,15)
    action(476,27,126,36,()=>sunTravel(ui,0),'Follow the American River to Sunrise')
  }
  ui.canvas.setAttribute('aria-label',g.site.name+' ground. '+(pin?'Hazel Avenue at '+pin.name+'. ':'')+status+'. Select a worker or use left and right. Enter follows. Drag to pan. Plus and minus zoom. G returns to the atlas. '+hint)
}

// Carry a single sightline through each transition. Never scale the
// button labels with the landscape. Ground coordinates are registered only
// at sites with source geography. Other yards converge on their site pin.
// Journey indices are local to replayList. They stay stable while the atlas
// is paused, including pinned exports and journeys after a colony falls.
function historyStrip(ui){
  ui.strip?.remove()
  ui.history=null
  ui.riverAlert=null
  if(!ui.onReplay)return
  const rows=[]
  for(const n of ui.world.nodes){
    replayList(n).forEach((r,index)=>{
      if(!r.path?.length)return
      const prior=n.lineBreak?.prior
      const broken=!n.lineBreak?.restored&&prior?.seed===r.seed&&prior.end===r.end&&prior.worker===r.worker
      const earlier=n.sim?.over||n.sim?.seed!==r.seed
      const water=r.rise!=null&&r.fate==='Delivered'&&n.sim?.sunrise?retrace(n,r)?.water:null
      const urgent=water&&water.left<lowSugarTime
      const label=broken?'Last supply run':r.roadReturn?'Living road · '+roadLabel(r):earlier?'Earlier settlement':water?'Sunrise · '+r.fate:r.fate
      const rank=broken?7:urgent?water.old.ledge?6:5:r.roadReturn?4.5:n.id===ui.selected?4:earlier?3:r.fate.endsWith('lost')?2:1
      const age=earlier?'Earlier settlement':n.sim.lineage?.generation>r.generation?'Earlier model generation':'Current settlement'
      const detail=broken?'Supply halted · '+n.lineBreak.cause:age+' · '+r.fate
      rows.push({n,r,index,label,rank,detail,broken,water,urgent})
    })
  }
  if(!rows.length)return
  rows.sort((a,b)=>b.rank-a.rank||b.r.end-a.r.end)
  const select=ui.strip=document.createElement('select')
  select.className='earth-records'
  select.setAttribute('aria-label','Locate a saved journey')
  const losses=rows.filter(({r})=>r.fate.endsWith('lost')).length
  const issue=rows.some(row=>row.broken)?' · supply halted':losses?' · '+losses+' lost':''
  select.add(new Option(rows[0].urgent?'Willow · '+rows[0].water.left+'s sugar':'Trail memories · '+rows.length+issue))
  for(const {n,r,label} of rows){
    const when=Math.floor(r.start/60)+':'+String(Math.floor(r.start%60)).padStart(2,'0')
    select.add(new Option(n.name+' · '+carriers(r)+' · '+r.name+' · '+label+' · Model Gen '+r.generation+' · '+when))
  }
  const canvas=ui.canvas,tabs=canvas.previousElementSibling
  if(tabs?.classList.contains('mapTabs'))tabs.append(select)
  else canvas.before(select)
  select.onchange=()=>{
    if(!select.selectedIndex)return ui.history&&exitHistory(ui)
    const row=rows[select.selectedIndex-1]
    const from=viewAnchor(ui)
    const level=ui.history?.level??(ui.ground?-1:ui.supply||ui.ocean?1:ui.level)
    ui.sun=null
    ui.history={...row,level:level===2?1:local[row.n.id]?0:1}
    canvas.focus({preventScroll:true})
    canvas.scrollIntoView({block:'nearest'})
    fly(ui,from)
  }
  const alert=rows.findIndex(row=>row.urgent)
  if(alert>=0)ui.riverAlert={
    status:'Willow Creek · '+rows[alert].water.left+'s sugar',
    action:'Trace Worker '+rows[alert].r.worker+'  ›',
    open:()=>{select.selectedIndex=alert+1;select.onchange()}
  }
}
function exitHistory(ui){
  const from=viewAnchor(ui)
  ui.history=null
  ui.strip.selectedIndex=0
  fly(ui,from)
}
function historyZoom(ui,dir){
  const h=ui.history
  if(h.level===-1&&dir<0)return ui.onReplay(h.n.id,h.index)
  const from=viewAnchor(ui)
  h.level=Math.min(2,h.level+dir)
  if(!local[h.n.id]&&h.level===0)h.level+=dir
  fly(ui,from)
}
function historicalAnchor(ui){
  const h=ui.history,{n,r,level}=h,id=n.id
  const map=r.mode==='natoma'?lakeFrame:id==='creek'?fairOaks:null
  const p=r.path[0]
  if(level===-1){
    h.image??=snapshot(r,layer=>detailReady(ui,layer))
    const xx=r.path.map(p=>p.x),yy=r.path.map(p=>p.y)
    const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...yy),bottom=Math.max(...yy)
    const k=Math.max(.21,Math.min(1.6,540/(right-left+90),(h.water?215:245)/(bottom-top+90)))
    const tx=Math.min(0,Math.max(650-3200*k,325-(left+right)*k/2))
    const ty=Math.min(0,Math.max(460-2200*k,(h.water?177:198)-(top+bottom)*k/2))
    return {level,image:h.image,x:tx+p.x*k,y:ty+p.y*k,left:tx,top:ty,w:3200*k,h:2200*k,k}
  }
  const [x,y]=level===2?globePoint(id):level===1?regional[id]||regional.creek:
    r.mode==='park'?parkAnchor(p.x,p.y,r.seed):map?[map.x+p.x*map.scale,map.y+p.y*map.scale]:
    localSites(ui.world)[id]
  return {level,x,y,image:backdrop(level),left:0,top:0,w:650,h:460,k:level===0?map?.scale:null}
}
// Match the archived return to the public river projection. Only draw
// today's direct option after this settlement has seen the same source.
function drawRecordedPath(c,r,water,point,width){
  const path=points=>{
    const d=new Path2D()
    for(const p of points)d.lineTo(...point(p))
    return d
  }
  c.save()
  c.lineJoin=c.lineCap='round'
  if(water){
    const direct=path(water.direct)
    c.setLineDash([6,7])
    line(c,direct,width+4,ink)
    line(c,direct,width,water.cut.risk?red:cream)
    c.setLineDash([])
  }
  const saved=path(r.path)
  line(c,saved,width+4,ink+'d9')
  line(c,saved,width,r.cargo==='sugar'?gold:red)
  for(const risk of [water?.old.risk,water?.cut.risk])if(risk){
    const [x,y]=point(risk.at)
    dot(c,x,y,11,ink,red,2)
    text(c,x,y+1,'!',red,16)
  }
  c.restore()
}

function historyMap(ui,c,action){
  const {n,r,level,detail,water}=ui.history
  const {image,x,y,left,top,w,h,k}=historicalAnchor(ui)
  c.drawImage(image,left,top,w,h)
  const color=r.cargo==='sugar'?gold:red
  const step=level<0?'Replay':level===0||!local[n.id]?'See trail':level===1?'Fair Oaks':'California'
  const next=()=>historyZoom(ui,-1)
  const label=n.name+' · '+carriers(r)+' · Model Gen '+r.generation
  if(level<0){
    drawRecordedPath(c,r,water,p=>[left+p.x*k,top+p.y*k],5)
    const last=r.path.at(-1),tx=left+last.x*k,ty=top+last.y*k
    dot(c,tx,ty,12,ink,color,3)
    if(r.fate.endsWith('lost'))line(c,'M'+(tx-5)+' '+(ty-5)+'l10 10m0 -10l-10 10',3,red)
    else dot(c,tx,ty,5,cream)
    const q=r.path[1]||r.path[0]
    c.save();c.translate(x,y);c.scale(2,2)
    drawCarriers(c,r,ui.world.species,0,0,Math.atan2(q.y-r.path[0].y,q.x-r.path[0].x),false,0,2)
    c.restore()
  }else{
    const river=level===0&&n.id==='creek'&&r.rise!=null
    if(river){
      drawRecordedPath(c,r,water,p=>projected(p.x,p.y),3.5)
      dot(c,...projected(r.path.at(-1).x,r.path.at(-1).y),7,cream,ink,2)
    }
    dot(c,x,y,river?11:19,ink+'ad',color,3)
    dot(c,x,y,7,color,ink,2)
    const cx=river?460:Math.min(524,Math.max(126,x)),cy=river?214:y>255?y-50:y+50
    plate(c,cx-121,cy-20,242,40,ink,color)
    text(c,cx,cy+1,(river&&r.source.x===sunriseBerry.x&&r.source.y===sunriseBerry.y?'Sunrise crossing':n.name)+'  ›',color,21)
    action(cx,cy,242,46,next,step)
  }
  action(x,y,62,62,next,step)
  plate(c,83,12,484,43,ink+'f2',color)
  text(c,325,35,label,cream,21)
  const then=r.rise>=1?'flood':r.rise>0?'rising water':'low water'
  const context=water?'Then · '+then+'    /    Now · '+water.phase+' · '+water.left+'s sugar':''
  if(water)plate(c,32,314,586,69,ink+'ef')
  else plate(c,32,335,586,48,ink+'ef')
  c.save()
  c.font='bold 20px Arial';c.textAlign='center';c.fillStyle=color
  if(water){
    c.fillText(water.choice,325,361,553)
    text(c,325,334,context,cream,16)
  }else c.fillText(r.name+' · '+detail,325,360,553)
  c.restore()
  const chip=(x,w,t,f,bright)=>{
    plate(c,x,392,w,56,bright?gold:ink+'f4',gold)
    text(c,x+w/2,421,t,bright?ink:gold,21)
    action(x+w/2,420,w,58,f,t)
  }
  chip(15,172,'Live atlas',()=>exitHistory(ui))
  if(level<2)chip(199,194,'Zoom out',()=>historyZoom(ui,1))
  chip(405,230,step+'  ›',next,true)
  const compare=water?' Sunrise crossing. '+context+'. '+water.choice+'.':''
  ui.canvas.setAttribute('aria-label','Trail memories · '+['Saved route','Fair Oaks','California','Earth'][level+1]+' · '+label+' · '+r.name+' · '+detail+'.'+compare+' Enter to '+step+'. Minus zooms out. G returns to live atlas.')
}

function sunWorker(ui){
  const site=ui.world.nodes.find(n=>n.id==='creek')
  if(!owned(site)||!site.sim.sunrise)return {}
  const s=site.sim,workers=validWorkers(s)
  return workers.length?{s,a:remembered(site)??workers.find(a=>a.id===s.player)??workers[0]}:{}
}
function sunView(ui){
  const z=ui.sun
  if(!z.ground)return sunPose(z.p)
  const tx=-196,ty=-144,k=.29
  return {image:z.ground,left:tx,top:ty,tx,ty,k,w:3200*k,h:2200*k,x:tx+spanPoint.x*k,y:ty+spanPoint.y*k,level:-4}
}
// Start the route planner on a worker who has actually found the fruit.
// This only changes the paused map. The order still needs an explicit choice.
export function returnSunrise(canvas,worker){
  const ui=cache.get(canvas)
  if(!ui||!ui.onVisit)return
  const n=siteTarget(ui)
  if(!owned(n)||!n.sim.sunrise||!validWorkers(n.sim).includes(worker))return
  tracked.set(n.sim,worker)
  ui.sun={p:1,ground:groundLayer(n.sim,ui)}
  draw(ui)
  canvas.focus({preventScroll:true})
}

function sunTravel(ui,to){
  const from=viewAnchor(ui)
  if(to<0){
    ui.sun=null
    fly(ui,from)
    return
  }
  const {s,a}=sunWorker(ui)
  if(a)tracked.set(s,a)
  if(!ui.sun){
    // A local map jump uses the park pin rather than the active nest.
    if(from.level===0)[from.x,from.y]=parkAnchor()
    ui.sun={p:0}
    fly(ui,from)
    return
  }
  const z=ui.sun
  if(to===2){
    if(!s)return ui.onSelect('creek')
    z.ground=groundLayer(s,ui)
    return fly(ui,from)
  }
  if(z.ground){
    z.ground=null
    return fly(ui,from)
  }
  const start=performance.now(),initial=z.p
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(now){
    if(!ui.canvas.isConnected||ui.sun!==z)return
    const t=still?1:Math.min(1,(now-start)/1250)
    z.p=initial+(to-initial)*t*t*(3-2*t)
    draw(ui)
    if(t<1)ui.flight=requestAnimationFrame(frame)
  }
  frame(start)
}
function sunMap(ui,c,action){
  const {s,a}=sunWorker(ui),z=ui.sun
  const {image,left,top,w,h,k,tx,ty}=sunView(ui)
  const worker=a?'Willow · '+workerName(a):'Willow Creek'
  c.drawImage(image,left,top,w,h)
  function tag(x,y,w,t,bright=false,bg=ink+'ed'){
    plate(c,x-w/2,y-20,w,40,bright?gold:bg,bright?ink:gold)
    text(c,x,y+1,t,bright?ink:cream,19)
  }
  function button(x,w,t,go,bright=false){
    plate(c,x-w/2,394,w,55,bright?gold:ink+'f7',gold)
    text(c,x,422,t,bright?ink:gold,20)
    action(x,421,w,58,go,t)
  }
  const follow=()=>ui.onVisit('creek',a.id)
  const cross=()=>sunTravel(ui,z.p===1?2:1)
  const back=()=>sunTravel(ui,z.ground?1:z.p>0?0:-1)
  button(85,148,'‹  Back',back)
  const drawLine=(points,color,dash)=>{
    c.beginPath()
    for(const p of points)c.lineTo(tx+k*p.x,ty+k*p.y)
    c.lineCap=c.lineJoin='round'
    c.strokeStyle=ink+'bc';c.lineWidth=8;c.stroke()
    c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=4;c.stroke();c.setLineDash([])
  }
  let title
  if(!z.ground){
    const moving=z.p>0&&z.p<1
    const end=z.p===1
    const name=end?'Sunrise Blvd · crossing':z.p===0?'Fair Oaks Park':'Summer vegetation · 90 m'
    const label=end?s?'See trail':'Find Willow':'Look south ↓'
    if(!moving){
      const pos=end?spanPoint:parkNorth
      dot(c,tx+pos.x*k,ty+pos.y*k,14,ink+'a8',gold,3)
      dot(c,tx+pos.x*k,ty+pos.y*k,5,gold)
      const px=tx+pos.x*k,py=ty+pos.y*k
      tag(px,py+46,288,name)
      action(px,py+46,288,44,cross,label)
      action(px,py,46,46,cross,label)
    }
    tag(325,34,565,'Fair Oaks Park   ·   3 km south   ·   American River')
    tag(325,351,576,end?'Mapped bridge site · ant crossing inferred':'Camera only · schematic links between nests')
    if(s){
      const p=workerSpot(s,a),x=tx+p.x*k,y=ty+p.y*k
      if(x>55&&x<585&&y>79&&y<307){
        dot(c,x,y,11,ink,mint,3)
        const cx=Math.max(116,Math.min(534,x))
        if(y>114){
          tag(cx,y-38,215,worker)
          action(cx,y-38,215,44,follow,worker)
        }
        action(x,y,40,40,follow,worker)
      }
      button(289,227,'Follow '+workerName(a),follow)
    }
    button(527,223,label,cross,true)
    title=name+' · '+worker+' · '+label+'. This moves the camera only.'
  }else{
    const {detail,direct,shelter,fruit}=sunriseOptions(s)
    const p=workerSpot(s,a)
    const watch=()=>{if(a)follow()}
    if(fruit){
      drawLine(direct.path,red,[6,6])
      drawLine(shelter.path,mint,[])
    }
    const x=tx+p.x*k,y=ty+p.y*k
    if(x>12&&x<638&&y>50&&y<335){
      dot(c,x,y,16,ink+'cf',gold,2.5)
      c.save();c.translate(x,y);drawAnt(c,{...a,species:s.lineage?.species,x:0,y:0},s.time);c.restore()
    }
    tag(164,33,306,worker);action(164,33,306,48,watch,worker)
    tag(479,33,316,detail)
    tag(363,110,185,'Sunrise ledge  ›')
    const send=points=>ui.onVisit('creek',a.id,{crossing:true,id:fruit?.id,points,point:sunriseBerry})
    const spent=s.foods[12].seen&&!fruit
    const desc=a.load?'Finish this trip first.':spent?'Fruit depleted · choose another patch':
      fruit?'Set trail and gather. Flood takes loads on dashed path.':
      'Scout south. Return to this map to choose a trail.'
    tag(325,352,601,desc)
    if(a.load||spent)button(507,256,'Follow worker',watch,true)
    else if(!fruit)button(507,256,'Scout south',()=>send(null),true)
    else{
      button(286,221,'Direct · ~'+direct.seconds+'s',()=>send([]))
      button(524,223,'Ledge · ~'+shelter.seconds+'s',()=>send(shelter.waypoints))
    }
    title=worker+' · '+detail+' · '+desc+(a.load||spent?'':fruit?' 1 sends direct. 2 sends over the ledge.':' 1 scouts south.')
  }
  ui.canvas.setAttribute('aria-label','Sunrise · '+title)
}

function viewAnchor(ui){
  if(ui.sun)return sunView(ui)
  if(ui.history)return historicalAnchor(ui)
  if(ui.ocean)return ui.ocean
  const n=siteTarget(ui)
  const g=ui.ground,a=remembered(n)
  const spot=n?.sim&&workerSpot(n.sim,a)
  const map=n?.sim?.mode==='natoma'?lakeFrame:n?.id==='creek'?fairOaks:null
  if(g){
    const {tx,ty,k}=g.pose
    return {level:-1,x:tx+spot.x*k,y:ty+spot.y*k,image:g.layer,left:tx,top:ty,w:3200*k,h:2200*k,k}
  }
  const {level,selected,supply}=ui
  let point
  if(supply)point=stations[selected]||[325,210]
  else if(level===2)point=globePoint(selected)
  else if(level===1)point=regional[selected]||regional.creek
  else if(n?.sim?.mode==='park'&&spot)point=parkAnchor(spot.x,spot.y,n.sim.seed)
  else if(map&&spot)point=[map.x+spot.x*map.scale,map.y+spot.y*map.scale]
  else point=localSites(ui.world)[selected]||[325,210]
  return {level:supply?3:level,x:point[0],y:point[1],image:supply?atlasGround():backdrop(level),
    left:0,top:0,w:650,h:460,k:!supply&&level===0?map?.scale:null}
}

// Invert the state crop, then apply the same orthographic projection
// as the offline globe. Regional pins are approximate site locations.
function globePoint(id){
  const [x,y]=regional[id]||regional.creek
  const lat=(38.64-(y-181)/36.8)*Math.PI/180
  const lon=(-121.27+(x-264)/29+90)*Math.PI/180
  return [310+178*Math.cos(lat)*Math.sin(lon),236-178*Math.sin(lat)]
}

// The smaller map grows around the current site. Dissolve its outer
// margin into the wider landscape to hide the tile boundary.
function softenMap(image){
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,1300/image.width,920/image.height)
  const w=canvas.width=Math.round(image.width*ratio)
  const h=canvas.height=Math.round(image.height*ratio)
  const c=canvas.getContext('2d')
  c.drawImage(image,0,0,w,h)
  c.globalCompositeOperation='destination-in'
  for(const [u,v] of [[w,0],[0,h]]){
    const g=c.createLinearGradient(0,0,u,v)
    for(const t of [0,.035,.09,.17,.22,.78,.83,.91,.965,1]){
      const a=Math.min(t,1-t)/.22
      g.addColorStop(t,'rgba(0,0,0,'+a*a*(3-2*a)+')')
    }
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  }
  return canvas
}
function fly(ui,from){
  cancelAnimationFrame(ui.flight)
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return draw(ui)
  const snap=()=>{
    const copy=document.createElement('canvas')
    copy.width=1300;copy.height=920
    copy.getContext('2d').drawImage(ui.canvas,0,0)
    return copy
  }
  const first=snap()
  draw(ui)
  const to=viewAnchor(ui)
  if(from.step&&to.level===2)Object.assign(to,oceanPin(from))
  if(from.level===to.level)return
  const last=snap(),c=ui.canvas.getContext('2d')
  const factor=from.k&&to.k?to.k/from.k:from.level>to.level?4:.25
  const closer=factor>=1?to:from
  const soft=softenMap(closer.image)
  const start=performance.now()
  const duration=420+Math.min(200,Math.abs(Math.log(factor))*40)
  ui.flying=true
  function frameAt(now){
    if(!ui.canvas.isConnected)return
    const ratio=Math.max(0,Math.min(1,(now-start)/duration))
    const t=ratio*ratio*(3-2*ratio)
    const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t
    c.save()
    c.setTransform(2,0,0,2,0,0)
    c.fillStyle=ink;c.fillRect(0,0,650,460)
    function terrain(view,scale,opacity){
      c.globalAlpha=opacity
      c.drawImage(view===closer?soft:view.image,x+scale*(view.left-view.x),y+scale*(view.top-view.y),view.w*scale,view.h*scale)
    }
    if(factor>=1){
      terrain(from,factor**t,1)
      terrain(to,factor**(t-1),t)
    }else{
      terrain(to,factor**(t-1),1)
      terrain(from,factor**t,1-t)
    }
    c.globalAlpha=1
    dot(c,x,y,14,null,ink,4)
    dot(c,x,y,14,null,gold,2)
    dot(c,x,y,3,gold,ink,1)
    c.globalAlpha=Math.max(0,1-3*Math.min(t,1-t))
    c.drawImage(t<.5?first:last,0,0,650,460)
    c.restore()
    if(ratio<1)ui.flight=requestAnimationFrame(frameAt)
    else{
      ui.flying=false
      if(ui.finer)draw(ui)
    }
  }
  frameAt(start)
}

function oceanZoom(ui,step,id=ui.ocean?.id||ui.world.pacific?.id||'hilo'){
  if(!ui.world.won)return
  if(!step)return switchScale(ui,2)
  if(step>oceanDepth(ui.world))return
  const to=oceanView(ui,id,step)
  const from=viewAnchor(ui)
  if(!ui.ocean&&ui.level===2&&!ui.ground&&!ui.supply)Object.assign(from,oceanPin(to))
  if(ui.ocean?.step===1)Object.assign(from,shorePin(to))
  ui.ocean=to
  ui.supply=false
  ui.ground=null
  ui.level=2
  fly(ui,from)
}

function oceanControls(ui,c,action){
  const {step,id,p,worker,x,y}=ui.ocean,watch=ui.world.pacific
  const last=oceanDepth(ui.world)
  const name=['','Hawaiian Islands',p.region,p.name][step]??p.region+' · '+workerName(worker)
  let detail
  if(step===1)detail=watch?p.name:'Choose shore'
  if(step===2)detail=p.name
  if(step===3){
    const plan=watch?.route==='beach'?'Strand':'Inland'
    const preview=watch?.month===5?'June':'November'
    detail=(watch?.route?plan:preview)+' · '+p.mm+' mm'
    if(watch?.phase==='lost')detail='Colony lost'
  }
  if(step===4)detail=worker.inside?'At the nest':worker.load?'Carrying '+worker.load:'On the trail'
  function chip(x,y,w,t,cb,bright=false){
    plate(c,x-w/2,y-18,w,36,bright?gold:ink+'ee',gold)
    text(c,x,y+1,t,bright?ink:gold,15)
    if(cb)action(x,y,w,39,cb,t)
  }
  chip(98,29,170,name)
  chip(550,29,166,watch?'Open watch ›':'Plan watch ›',()=>ui.onPacific?.(id))
  const mainland=siteTarget(ui),tracked=remembered(mainland)
  if(tracked)chip(326,29,235,mainland.name+' · '+workerName(tracked)+' ›',()=>openGround(ui,true))
  if(step===1){
    for(const key of watch?[id]:['hilo','honolulu']){
      const q=layout(key,10),r=shorePin(q)
      dot(c,r.x,r.y,7,gold,ink,2)
      const go=()=>oceanZoom(ui,2,key)
      chip(r.x-62,r.y-34,145,q.name+' ›',go)
      action(r.x,r.y,50,42,go,q.name)
    }
  }else{
    dot(c,x,y,step===4?56:15,null,ink,3)
    dot(c,x,y,step===4?56:15,null,gold,1.6)
    if(step===2)dot(c,x,y,4,gold)
    const go=step===last?()=>ui.onPacific?.(id):()=>oceanZoom(ui,step+1)
    action(x,y,100,85,go,'Inspect '+name)
    chip(Math.max(101,Math.min(549,x)),y<112?y+42:y-(step===4?86:39),190,detail,go)
  }
  chip(64,429,98,'‹ Earth',()=>switchScale(ui,2))
  const scales=['Islands','Coast','Trail','Worker']
  scales.slice(0,last).forEach((t,i)=>chip(176+i*111,429,106,t,()=>oceanZoom(ui,i+1),i+1===step))
  chip(598,429,75,step===last?'−':'＋',()=>oceanZoom(ui,step===last?step-1:step+1))
  ui.canvas.setAttribute('aria-label','Pacific atlas. '+name+'. '+detail+'. '+(tracked?'Recall '+mainland.name+' '+workerName(tracked)+'. ':'')+'Use plus and minus to zoom. G returns to the mainland. Enter opens the watch.')
}

function draw(ui,pose){
  const [spanX,spanY]=projected(spanPoint.x,spanPoint.y)
  cancelAnimationFrame(ui.flight)
  ui.flying=ui.finer=false
  const {canvas,level,world,selected,onSelect}=ui
  const c=canvas.getContext('2d')
  if(canvas.width!==1300||canvas.height!==920){canvas.width=1300;canvas.height=920}
  c.setTransform(1,0,0,1,0,0)
  if(!ui.sun&&!ui.history&&!ui.ground)c.drawImage(ui.supply?atlasGround():backdrop(level),0,0)
  c.scale(2,2)
  const targets=ui.targets=[]
  function action(x,y,w,h,click,hint){
    targets.push({x,y,w,h,click,hint})
  }
  if(ui.sun)return sunMap(ui,c,action)
  if(ui.history)return historyMap(ui,c,action)
  if(ui.ocean){c.drawImage(ui.ocean.image,0,0,650,460);return oceanControls(ui,c,action)}
  const zoom=step=>()=>switchScale(ui,step)
  const names=['Fair Oaks','California','Earth']
  const sites=level===0?localSites(world):regional
  const node=id=>world.nodes.find(n=>n.id===id)
  const tint=n=>n?.owner==='us'?mint:n?.owner==='red'?red:cream
  const region=id=>level===1&&local[id]?'creek':id
  let routeHint=''
  if(ui.ground)groundView(ui,c,action,pose)
  else if(ui.supply)drawNetwork(c,ui,action)
  else if(level!==2){
    const active=node(world.active),target=node(selected)
    if(level===0&&isWindow(world.seed))riverBand(c)
    const short=level===0&&previewWalk(active,target)
    const walkers=[]
    for(const [from,to] of freightLinks(world)){
      if(!sites[from]||!sites[to]||!node(from)||!node(to))continue
      const [x,y]=sites[from], [u,v]=sites[to]
      const path='M'+x+' '+y+'L'+u+' '+v
      const bright=region(selected)===from||region(selected)===to
      const closed=sealed(world,from,to),direct=sameEdge(from,to,world.bypass)
      // A dotted freight connection is schematic. Keep it distinct from
      // both walking trails, especially where the river forces a detour.
      if(short&&!closed&&!direct){line(c,path,1.3,'#fff7cf5a');continue}
      line(c,path,5,'#11221796')
      c.setLineDash([6,6])
      line(c,path,closed||direct?3:bright?2.5:1.6,closed?danger:direct?mint:bright?gold:'#fff7cfb0')
      c.setLineDash([])
      if(closed)closure(c,sites[from],sites[to])
    }
    if(short){
      const cover=migrationWalk(active,target,'carrier')
      drawWalk(c,cover.route,false)
      drawWalk(c,short.route,true)
      routeHint=target.owner==='wild'?'After founding, the shortest walk is '+short.route.km.toFixed(1)+' km. ':
        'Scout · short '+short.seconds+'s. Carrier · cover '+cover.seconds+'s. '
      if(cover.route.bridge||short.route.bridge){
        for(const u of [spanX-7,spanX+7]){
          line(c,'M'+u+' '+(spanY-10)+'v20',4,ink)
          line(c,'M'+u+' '+(spanY-10)+'v20',2,cream)
        }
        routeHint+='Sunrise crossing. '
      }
    }
    for(const t of world.trips||[]){
      const path=t.route||[t.from,t.to]
      const progress=Math.max(0,Math.min(travelProgress(t),1))*(path.length-1)
      const leg=Math.min(path.length-2,Math.floor(progress)),p=progress-leg
      const a=sites[region(path[leg])],b=sites[region(path[leg+1])]
      if(!a||!b||a===b||!Number.isFinite(p))continue
      const walk=level===0&&t.kind==='move'&&t.sourceSeed===node(t.from)?.sim?.seed&&
        t.destSeed===node(t.to)?.sim?.seed&&migrationWalk(node(t.from),node(t.to),t.named?t.party[0].role:undefined,t.start)
      const mapped=walk&&walk.seconds===t.duration
      if(mapped)drawWalk(c,walk.route,!walk.covered)
      const [x,y,bearing]=mapped?walkPosition(walk.route,t.start,t.duration*p):
        [a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,Math.atan2(b[1]-a[1],b[0]-a[0])]
      if(mapped)walkers.push([x,y,bearing,walk.covered?mint:gold])
      else drawWalker(c,x,y,bearing,gold)
    }
    const atSpan=level===0&&Math.hypot(sites.home[0]-spanX,sites.home[1]-spanY)<20
    let homeLabel
    for(const [id,position] of Object.entries(sites)){
      const n=node(id)
      if(!n)continue
      const hub=level===1&&id==='creek'
      const chosen=region(selected)===id
      const active=region(world.active)===id
      const color=tint(n)
      const [x,y]=level===0&&(atSpan||isWindow(world.seed))?offsetPin(c,id,sites.home,...position,color,atSpan,spanY):position
      const label=hub?'Fair Oaks':n.name
      const select=hub?zoom(0):()=>onSelect(id)
      const title=hub?'Zoom to the neighborhood':id==='home'&&placeName(world.seed)?n.name+' · '+placeName(world.seed):n.name
      const w=Math.max(110,label.length*8.3+30)
      const park=level===0&&world.seed===parkSeed&&id==='home'
      const north=id==='creek'||id==='garden'&&short&&sites.home[1]>y
      const [cx,cy]=park?[x-99,y+23]:atSpan&&id==='home'?[x+93,y]:level===0?[x,north?y-41:y+41]:({
        creek:[171,171],coast:[155,265],forest:[391,153],desert:[500,295]
      })[id]
      if(chosen)dot(c,x,y,22,'#ffcc592e',gold,2.4)
      dot(c,x,y,15,ink,color,2.2)
      if(hub){
        line(c,'M256 181h16M264 173v16',2.2,cream)
      }else if(n.owner==='red'){
        c.save();c.translate(x,y);c.rotate(tau/8);c.fillStyle=red;c.fillRect(-6,-6,12,12);c.restore()
      }else if(n.owner==='us'){
        line(c,'M'+(x-9)+' '+(y+4)+'q9 -18 18 0',3,color)
        dot(c,x,y+3,2,color)
      }else dot(c,x,y,5,null,cream,1.8)
      if(active)dot(c,x-11,y-12,5,gold,ink,2)
      plate(c,cx-w/2,cy-14,w,28,chosen?gold:ink+'f5',chosen?ink:color+'b8')
      text(c,cx,cy+1,label,chosen?ink:color,15)
      action(x,y,48,46,select,title)
      action(cx,cy,w,32,select,title)
      if(id==='home'){
        homeLabel=[cx,cy+(park?29:28)]
        if(atSpan)action(...position,40,40,select,title)
      }
    }
    for(const marker of walkers)drawWalker(c,...marker)
    if(level===0){
      const name=placeName(world.seed)
      const pin=landmark(world.seed)
      if(pin){
        const label='Hazel Ave · '+pin.short
        const d=Math.hypot(pin.x-442,pin.y-170)
        const leader='M'+(pin.x+(442-pin.x)*24/d)+' '+(pin.y+(170-pin.y)*24/d)+'L442 170H390'
        line(c,leader,4,ink)
        line(c,leader,1.7,'#8fe7ff')
        plate(c,307,154,166,32,ink+'f5','#8fe7ff')
        text(c,390,171,label,'#bcf3ff',16)
        routeHint+='Hazel Avenue at '+pin.name+'. Blue marks simulated river cooling. '
      }else if(name&&homeLabel)text(c,...homeLabel,name,cream,14)
      if(!world.localOnly){
      plate(c,460,31,175,32,ink+'df',gold)
      text(c,547,48,'Beyond the creek',gold,15)
      action(547,47,175,36,zoom(1),'View regional sites')
      }
    }
  }else{
    const [gx,gy]=globePoint(selected)
    dot(c,gx,gy,17,'#ffd56438',gold,1.2)
    dot(c,gx,gy,6,gold,ink,2)
    line(c,'M'+(gx-6)+' '+(gy-5)+'L202 91H169',1.5,gold)
    plate(c,34,74,150,34,ink,gold)
    text(c,109,92,'California',gold,16)
    action(109,91,160,44,zoom(1),'Zoom to California')
    if(ui.riverAlert){
      const alert=ui.riverAlert
      plate(c,15,124,190,62,ink,red)
      text(c,110,143,alert.status,cream,15)
      text(c,110,167,alert.action,gold,17)
      action(110,155,190,62,alert.open,alert.action)
      routeHint=alert.status+'. Use Trail memories to trace her journey. '
    }
    if(ui.pacificReady){
      const point=oceanPin(layout(world.pacific?.id||'hilo',10))
      dot(c,point.x,point.y,7,mint,ink,2)
      line(c,'M'+point.x+' '+point.y+'L100 212',1.5,mint)
      plate(c,16,211,160,38,ink,mint)
      text(c,96,231,'Hawaiʻi · P',mint,16)
      const show=()=>oceanZoom(ui,1)
      action(96,231,160,42,show,'Explore the Hawaiian Islands')
      action(point.x,point.y,44,44,show,'Explore the Hawaiian Islands')
    }
    action(310,236,356,356,zoom(1),'Zoom to California')
  }

  if(world.seed===parkSeed&&ui.onVisit&&!ui.ground&&!ui.supply&&ui.level===0){
    plate(c,420,344,214,46,ink+'f3',gold)
    text(c,527,368,'Sunrise crossing',gold,19)
    action(527,367,214,46,()=>sunTravel(ui,0),'Fly over Fair Oaks Park to the American River')
  }
  if(!ui.supply&&!ui.ground)plate(c,15,14,level===0?192:165,28,ink+'d8')
  if(!ui.supply&&!ui.ground)text(c,level===0?111:97,29,['Landsat · June 2021','Regional routes','The Americas'][level],cream,16,'normal','Georgia')
  const ground=!!ui.ground, showing=ui.supply&&!ground
  const destination=siteTarget(ui),allowed=owned(destination)
  const a=allowed&&remembered(destination)
  const returning=a&&!ground&&!ui.supply
  if(returning){
    const parkView=level===0&&world.seed===parkSeed
    const returnY=parkView?370:29,returnX=parkView?140:330
    const label=destination.name+' · '+workerName(a)
    plate(c,returnX-117,returnY-18,234,36,ink+'f0',gold)
    text(c,returnX,returnY+1,label+'  ›',gold,15)
    action(returnX,returnY,234,36,()=>openGround(ui,true),'Locate '+label)
  }
  plate(c,15,406,121,42,ground?gold:ink+'ea',allowed?gold:ink)
  text(c,75,428,ground?'Back · G':'Ground · G',ground?ink:allowed?gold:'#a6a790',15)
  if(allowed)action(75,427,121,42,()=>openGround(ui),ground?'Back to atlas':'Inspect '+siteTarget(ui).name+' and follow a worker')
  if(world.localOnly){
    if(!ground)canvas.setAttribute('aria-label','Fair Oaks atlas. Arrows select a site. Enter to confirm. G inspects ground.')
    return
  }
  plate(c,146,406,358,42,ink+'ea','#fff4bf4a')
  names.forEach((name,i)=>{
    const x=210+115*i
    if(!ground&&!ui.supply&&level===i)plate(c,x-56,411,112,32,gold)
    text(c,x,428,name,!ground&&!ui.supply&&i===level?ink:cream,15)
    action(x,427,114,42,zoom(i),name)
  })
  plate(c,513,406,119,42,showing?gold:ink+'ea',gold)
  text(c,573,428,'Supply · S',showing?ink:gold,15)
  action(573,427,119,42,()=>toggleSupply(ui),'View all seven sites and supply routes')
  if(!ui.supply&&!ui.ground)canvas.setAttribute('aria-label',names[level]+' atlas. '+routeHint+(returning?'Tracking '+destination.name+' · '+workerName(a)+'. ':'')+(world.seed===parkSeed?'U opens the Sunrise crossing. ':'')+'Use plus or minus to zoom, arrows to select sites, Enter to confirm. G inspects ground. S shows supply routes.'+(ui.pacificReady?' P shows the Hawaiian Islands.':''))
}

function switchScale(ui,level){
  if(ui.world.localOnly&&level)return
  const from=viewAnchor(ui)
  ui.ocean=null
  ui.ground=null
  ui.supply=false
  ui.level=level
  choice.set(ui.world,false)
  fly(ui,from)
}

function toggleSupply(ui){
  if(ui.world.localOnly)return
  ui.ocean=null
  ui.supply=!!ui.ground||!ui.supply
  ui.ground=null
  choice.set(ui.world,ui.supply)
  draw(ui)
}

export function drawEarth(canvas,world,selectedId,onSelect,onVisit,onPacific,onReplay){
  let ui=cache.get(canvas)
  if(!ui){
    const suggest=world.nodes.filter(owned).length>=3||world.nodes.some(n=>owned(n)&&n.sim.pledge)
    ui={canvas,level:local[selectedId]?0:1,supply:choice.get(world)??suggest}
    cache.set(canvas,ui)
    canvas.classList.add('earth-atlas')
    canvas.tabIndex=0
    const locate=e=>{
      const r=canvas.getBoundingClientRect()
      return {x:(e.clientX-r.left)*650/r.width,y:(e.clientY-r.top)*460/r.height}
    }
    const target=e=>{
      const {x,y}=locate(e)
      const button=ui.targets.find(t=>Math.abs(t.x-x)<=t.w/2&&Math.abs(t.y-y)<=t.h/2)
      if(button)return button
      if(ui.history||ui.sun)return
      const a=ui.ground?.nearest(x,y)
      if(a)return {hint:workerName(a)+' · '+(a.load||a.task),
        click:()=>!ui.ground.preview&&ui.ground.focus===a.id&&ui.ground.step>=2?follow(ui):focusWorker(ui,a)}
    }
    canvas.onpointerdown=e=>{
      ui.moved=false
      if(ui.sun||ui.history||!ui.ground||e.button||target(e))return
      const start=locate(e)
      if(start.y>=frame.h)return
      canvas.setPointerCapture(e.pointerId)
      ui.drag={start,x:ui.ground.x,y:ui.ground.y}
    }
    canvas.onpointermove=e=>{
      if(ui.drag&&ui.ground){
        const {x,y}=locate(e)
        const dx=x-ui.drag.start.x,dy=y-ui.drag.start.y
        if(Math.hypot(dx,dy)<3&&!ui.moved)return
        ui.moved=true
        ui.ground.freePan=true
        ui.ground.x=ui.drag.x-dx/magnify[ui.ground.step]
        ui.ground.y=ui.drag.y-dy/magnify[ui.ground.step]
        draw(ui)
        return
      }
      const t=target(e)
      canvas.style.cursor=t?'pointer':ui.ground?'grab':'default'
      canvas.title=t?.hint||(ui.ground?'Drag to pan · select a worker':'Scroll to zoom')
    }
    canvas.onlostpointercapture=canvas.onpointercancel=()=>{ui.drag=null}
    canvas.onclick=e=>{if(!ui.moved)target(e)?.click()}
    const change=(delta,point)=>{
      if(ui.sun)return ui.sun.ground&&delta<0?null:sunTravel(ui,delta<0?ui.sun.p===1?2:1:ui.sun.ground?1:0)
      if(ui.history)return historyZoom(ui,delta)
      if(ui.ocean)return oceanZoom(ui,ui.ocean.step-delta)
      if(ui.pacificReady&&!ui.ground&&!ui.supply&&ui.level===2&&delta<0&&point&&point.x<180&&point.y>146&&point.y<260)return oceanZoom(ui,1)
      if(ui.ground)return groundZoom(ui,delta,point)
      if(delta<0&&owned(siteTarget(ui))&&(ui.supply||ui.level===0||(ui.level===1&&!local[ui.selected])))return openGround(ui)
      switchScale(ui,Math.min(2,Math.max(0,ui.level+delta)))
    }
    canvas.onwheel=e=>{
      if(e.ctrlKey||!e.deltaY)return
      const dir=Math.sign(e.deltaY)
      if(ui.sun&&(dir<0&&ui.sun.ground||dir>0&&!ui.sun.p))return
      if(ui.history&&(dir<0&&ui.history.level===-1||dir>0&&ui.history.level===2))return
      if(!ui.sun&&!ui.history&&!ui.ocean&&!ui.supply&&!ui.ground&&((ui.level===0&&dir<0&&!owned(siteTarget(ui)))||(ui.level===2&&dir>0)))return
      e.preventDefault()
      if(e.timeStamp-(ui.lastZoom??-500)>200){change(dir,locate(e));ui.lastZoom=e.timeStamp}
    }
    canvas.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(ui.sun){
        if(['Enter','+','='].includes(e.key)&&!ui.sun.ground)sunTravel(ui,ui.sun.p===1?2:1)
        else if(e.key==='-')sunTravel(ui,ui.sun.ground?1:ui.sun.p>0?0:-1)
        else if(e.key.toLowerCase()==='u')sunTravel(ui,-1)
        else if(ui.sun.ground&&['1','2'].includes(e.key)){
          const {s,a}=sunWorker(ui),p=sunriseOptions(s)
          if(!a.load&&p.fruit)ui.onVisit('creek',a.id,{crossing:true,id:p.fruit.id,points:e.key==='1'?[]:p.shelter.waypoints})
          else if(!a.load&&e.key==='1'&&!s.foods[12].seen)ui.onVisit('creek',a.id,{crossing:true,point:sunriseBerry})
        }
        else return
      }else if(!ui.history&&ui.onVisit&&e.key.toLowerCase()==='u'&&world.seed===parkSeed)sunTravel(ui,0)
      else if(ui.history){
        if(['Enter','+','='].includes(e.key))historyZoom(ui,-1)
        else if(e.key==='-')historyZoom(ui,1)
        else if(e.key.toLowerCase()==='g')exitHistory(ui)
        else return
      }else if(e.key.toLowerCase()==='p'&&ui.pacificReady)oceanZoom(ui,1)
      else if(e.key==='Enter'&&ui.ocean)ui.onPacific?.(ui.ocean.id)
      else if(ui.ocean&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowRight'?-1:1)
      else if(e.key.toLowerCase()==='s')toggleSupply(ui)
      else if(e.key.toLowerCase()==='g')openGround(ui)
      else if(ui.ground&&e.key.toLowerCase()==='r')crossing(ui)
      else if(ui.ground?.preview&&(e.key==='1'||e.key==='2'&&ui.ground.preview.bridge))inspectRoute(ui,e.key==='2')
      else if(e.key==='+'||e.key==='=')change(-1)
      else if(e.key==='-')change(1)
      else if(e.key==='Enter')ui.ground?follow(ui):ui.onSelect(ui.selected)
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){
        if(ui.ground){
          const workers=validWorkers(ui.ground.site.sim)
          const index=workers.findIndex(a=>a.id===ui.ground.focus)
          const next=workers[(index+(e.key==='ArrowLeft'?-1:1)+workers.length)%workers.length]
          if(next)focusWorker(ui,next)
          e.preventDefault();e.stopPropagation()
          return
        }
        const ns=ui.world.nodes
        const i=ns.findIndex(n=>n.id===ui.selected)
        ui.selected=ns[(i+(e.key==='ArrowLeft'?-1:1)+ns.length)%ns.length].id
        ui.level=local[ui.selected]?0:1
        draw(ui)
      }else return
      e.preventDefault()
      e.stopPropagation()
    }
    loadRelief(ui)
    if(world.won)pacificReady().then(()=>{
      if(!canvas.isConnected)return
      ui.pacificReady=true
      if(!ui.ground&&!ui.supply&&ui.level===2)draw(ui)
    }).catch(()=>{ /* Keep the mainland usable if the image fails. */ })
  }else if(ui.selected!==selectedId||ui.world!==world){
    ui.sun=null
    ui.ocean=null
    ui.level=local[selectedId]?0:1
    ui.ground=null
  }
  Object.assign(ui,{world,selected:selectedId,onSelect,onVisit,onPacific,onReplay})
  historyStrip(ui)
  draw(ui)
}

function geography(){
  return {
    americas:new Path2D(paths.americas),
    california:new Path2D(paths.california),
    rivers:new Path2D(paths.rivers)
  }
}

// A short, interruptible descent from the public hydrograph to the live
// nest. The intermediate vector layer shares every point with the mudflat.
export function descendNatoma(s,screen,scale){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.id='lake-arrival'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='position:fixed;inset:0;pointer-events:none;width:100vw;height:100dvh;z-index:1000'
  const w=canvas.width=innerWidth,h=canvas.height=innerHeight
  const map=backdrop(0),lake=new Path2D(lakeNatoma),layer=groundLayer(s)
  const events=new AbortController()
  const end=()=>{events.abort();canvas.remove()}
  for(const name of ['resize','pointerdown','keydown','wheel'])
    window.addEventListener(name,end,{capture:true,signal:events.signal})
  let start
  function frame(now){
    if(events.signal.aborted)return
    start??=performance.now()
    const t=Math.max(0,Math.min(1,(now-start)/2400)),p=t*t*(3-2*t)
    if(t===1)return end()
    const center=screen(s.home),a0=Math.min(w/650,h/460)
    const a=a0*(scale()/lakeFrame.scale/a0)**p,z=a*lakeFrame.scale
    const x=w/2+(lakeAnchor[0]-325)*a0*(1-p)+(center.x-w/2)*p
    const y=h/2+(lakeAnchor[1]-230)*a0*(1-p)+(center.y-h/2)*p
    c.fillStyle=ink;c.fillRect(0,0,w,h)
    c.save()
    c.translate(x,y);c.scale(a,a);c.translate(-lakeAnchor[0],-lakeAnchor[1])
    if(a<12)c.drawImage(map,0,0,650,460)
    c.globalAlpha=Math.min(1,Math.max(0,(a-3)/9))
    c.fillStyle='#8c824f';c.fillRect(0,0,650,460)
    c.fillStyle='#3e817c';c.fill(lake,'evenodd')
    c.strokeStyle='#e7d898';c.lineWidth=2/a;c.stroke(lake)
    c.restore()
    c.globalAlpha=Math.min(1,Math.max(0,(a-12)/33))
    c.drawImage(layer,x-s.home.x*z,y-s.home.y*z,3200*z,2200*z)
    c.globalAlpha=1
    dot(c,x,y,5,gold,ink,2)
    plate(c,w/2-148,h-96,296,66,ink)
    text(c,w/2,h-75,'Lake Natoma · California',cream,18,'bold','Georgia')
    text(c,w/2,h-51,'Mapped shore · imagined mudflat',mint,13)
    canvas.style.opacity=Math.min(1,(1-t)*6)
    requestAnimationFrame(frame)
  }
  document.body.append(canvas)
  requestAnimationFrame(frame)
}
