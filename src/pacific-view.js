import {pacificPace} from './pacific-pace.js'
import {drawAnt,drawFood} from './art.js'
import {board} from './pacific-board.js'
import {ready,earth,islandGroup,island,globePoint} from './pacific-world.js'
import {habitats,layout,prepare} from './pacific-site.js'
import {launchPacific,choosePacific,target,portReason,watchPort,trailName,monthName,duration} from './pacific.js'

const button=(key,label,selected=false,sub='',row=false)=>'<button data-sea="'+key+'" class="'+(row?'':'pc-wide')+(selected?' on':'')+'">'+label+(sub?'<span>'+sub+'</span>':'')+'</button>'
const row=(keys,selected,name)=>'<div class="pc-row">'+keys.map(k=>button(k,name(k),k===selected,'',true)).join('')+'</div>'
const routes=choice=>row(['beach','road','auto'],choice,trailName)
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
function normals(place,month){
  return '<div class="pc-rain">'+place.rain.map((v,i)=>'<i class="'+(i===month?'on':'')+'" style="height:'+Math.max(4,100*v/390)+'%" title="'+months[i]+': '+v+' mm"></i>').join('')+'</div>'+
    '<small>'+place.rain[month]+' mm · '+monthName(month)+' normal</small>'
}

export function openPacific(w,api,chosen){
  if(!w.won||document.getElementById('pacific'))return
  const root=document.createElement('dialog')
  root.id='pacific'
  root.setAttribute('aria-label','Two Shores · Pacific watch')
  root.innerHTML='<div class="pc-top"><strong>Two Shores</strong><button data-sea="pause"></button><button data-sea="speed"></button><button data-sea="exit">Back</button></div>'+
    '<div class="pc-frame"><canvas width="1352" height="988" aria-label="Pacific, island and trail view"></canvas><div class="pc-panel"></div></div>'+
    '<div class="pc-foot">Private solo watch · Made with Natural Earth · WMO 1991–2020 · NOAA NCEI</div>'+
    '<details><summary>Real places, simulated ecology</summary><p>The islands and coasts follow Natural Earth at 1:10 million. Station monthly precipitation normals come from Hilo and Honolulu international airports. Wind, tides, trail speeds, fruit and refuges are invented. The shoreline is compressed into a walkable trail.</p>'+
    '<p>This is an imagined accidental biological invasion. The ants here are introduced. There is no claim that this lineage is native or present at the selected place. Refuge losses and costs are game rules, not field predictions.</p>'+
    '<p>WMO Member Nations (2023). WMO Climatological Standard Normals for 1991–2020. NOAA National Centers for Environmental Information, accession 0253808, v5.5. doi:10.25921/800j-vn07. Two stations extracted from github.com/datasets/world-precipitation-normals, CC BY 4.0. creativecommons.org/licenses/by/4.0/</p></details>'
  document.body.append(root)
  root.showModal()
  const canvas=root.querySelector('canvas'),c=canvas.getContext('2d'),panel=root.querySelector('.pc-panel')
  const pause=root.querySelector('[data-sea=pause]'),speed=root.querySelector('[data-sea=speed]')
  const resume=!w.pacific&&!api.paused()
  if(resume)api.action('pause')
  let scene='globe',angle=-134,month=10,choice='auto',preview,terrain,drag,targets=[]
  let follow=!!w.pacific?.sim&&chosen===w.pacific.id
  let last='',flight=-Infinity,cache,loaded=false,paint=true,stamp,notice='',traveling=false
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  function leave(){
    if(!root.isConnected)return
    root.close();root.remove()
    if(resume&&!w.pacific&&api.paused()&&!api.interrupted())api.action('pause')
    api.save()
  }
  function save(){
    if(!api.save())notice='Save unavailable. Keep this session open.'
  }
  function travel(){
    traveling=!reduce
    flight=reduce?-Infinity:performance.now()
    paint=true
  }
  function issue(id){
    if(!id)return
    const p=w.pacific
    if(id==='exit')return leave()
    if(id==='pause'||id==='speed'){
      if(p)api.action(id)
      return
    }
    if(!loaded)return
    if(id==='follow')follow=!follow
    if(['auto','road','beach'].includes(id)){
      if(p){choosePacific(w,id);save()}
      else choice=id
    }
    if(!p){
      if(id==='islands')scene=id
      if(id==='random'){id=Math.random()<.5?'hilo':'honolulu';month=Math.random()<.5?10:5}
      if(Object.hasOwn(habitats,id)){preview=prepare(id,month);scene='site';travel()}
      if(id==='5'||id==='10'){
        month=Number(id)
        preview=prepare(preview.place.id,month)
      }
      if(id==='launch'&&preview){
        notice=launchPacific(w,preview.place.id,month,choice)
        if(!notice){
          angle=-139
          save()
          if(api.paused())api.action('pause')
        }
      }
    }
    last='';paint=true
  }
  root.onclick=e=>issue(e.target.closest('[data-sea]')?.dataset.sea)
  root.oncancel=e=>{e.preventDefault();leave()}
  root.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    if(e.key==='Escape'){e.preventDefault();leave()}
    if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();issue('pause')}
    if((w.pacific||preview)&&['1','2','3'].includes(e.key))issue(['beach','road','auto'][+e.key-1])
  }

  function renderPanel(){
    const p=w.pacific
    if(!p&&scene!=='site'){
      panel.innerHTML='<small>Pacific watch · After victory</small><h2>An accidental arrival</h2><p>A queen from Monterey travels unnoticed in cargo. Trace the introduced colony and protect food for resident invertebrates.</p>'+
        (scene==='globe'?button('islands','Hawaiian Islands ›',true,'Explore the Pacific'):'')+
        button('hilo','Hilo Bay · Hawaiʻi',false,'Windward · 3,058 mm a year')+
        button('honolulu','Honolulu · Oʻahu',false,'South shore · 416 mm a year')+
        button('random','Random shore & season')+
        '<p class="pc-foot">Choose a fictional incident. Your campaign is paused until you commit. No location data is used.</p>'
      return
    }
    const id=p?.id??preview.place.id
    const site=habitats[id]
    let body='<small>'+site.region+' · Pacific</small><h2>'+site.name+'</h2>'
    if(!p){
      const reason=portReason(w)
      const distance=path=>path.reduce((sum,q,i)=>i?sum+Math.hypot(q.x-path[i-1].x,q.y-path[i-1].y):0,0)
      const {place}=preview
      const extra=Math.round((distance(place.road)/distance(place.beach)-1)*100)
      const pace=Math.round(100*pacificPace(place,{...place.beach[0],load:true}))
      body+=row([5,10],month,k=>months[k])+normals(preview.place,month)+
        '<p>Return twice in '+target(id,month)+'s. On the blue strand, loaded ants keep <b>'+pace+'% speed</b>. Inland is '+extra+'% longer but mostly dry.</p>'+
        routes(choice)+'<p class="pc-foot">Delegate starts on the strand and learns by season. A late run costs a refuge and 3 Monterey sugar.</p>'+
        (reason?'<strong>'+reason+'</strong>':button('launch','Fund watch · 8 sugar + 1 protein',true,'Spend at Monterey · resume play'))+
        '<p class="pc-foot">The first timely run earns one tide of cover at Monterey. Late ants compete for food with resident invertebrates.</p>'+button('islands','‹ Other shore')
    }else if(p.phase==='voyage'){
      body+='<b class="pc-motion"></b><p>The queen is already at sea. The monitoring crew follows the cargo from Monterey.</p>'+
        '<small>'+monthName(p.month)+' · first trail</small>'+routes(p.choice)+
        '<p>One worker will run your route. She repeats it on Auto. Return to the mainland whenever you like. Both clocks advance together.</p>'
    }else{
      const watch=watchPort(w)
      const rest=p.phase==='rest',m=rest?p.month:(p.month===5?10:5)
      const plan=p.choice==='auto'?p.learned[m]||'beach':p.choice
      body+='<small>'+p.residents+' of 3 refuges intact · Model Gen '+p.sim.lineage.generation+'</small><b class="pc-motion"></b>'
      if(!rest&&p.phase!=='lost')body+='<p>'+monthName(p.month)+' · '+p.sim.pacific.mm+' mm · '+trailName(p.route)+'<br>'+(p.first?'Automatic return · first drop at '+p.first.toFixed(1)+'s':'First run · teaching the route')+'</p>'
      if(p.phase!=='lost')body+=button('follow',follow?'Whole trail':'Follow the worker')+
        '<small>Next · '+monthName(m)+' · '+layout(id,m).mm+' mm</small>'+routes(p.choice)+
        '<p class="pc-foot">'+(p.choice==='auto'?'Delegated · '+trailName(plan)+' next.':'One survey override.')+' Each season remembers the successful trail.</p>'
      const prev=p.history.at(-1)
      if(prev)body+='<p><strong>'+monthName(prev.month)+' · '+trailName(prev.route)+'</strong><br>'+prev.seconds.toFixed(1)+'s / '+prev.limit+'s · '+(prev.early?'Refuges spared':'Late · resident forage lost')+'</p>'
      body+='<p class="pc-foot">'+(watch?'Monterey · '+(watch.credit?'next tide covered':watch.secured?'one tide covered':'survey pending')+' · '+watch.debt+' sugar due, '+watch.paid+' paid.':'Original port unavailable. Local effects persist.')+'</p>'
    }
    panel.innerHTML=body+(notice?'<p>'+notice+'</p>':'')
  }

  function label(x,y,text,cmd){
    c.font='bold 21px system-ui';c.textAlign='center';c.textBaseline='middle'
    const w=c.measureText(text).width+40
    c.beginPath();c.roundRect(x-w/2,y-23,w,46,20)
    c.fillStyle='#0f221dee';c.fill()
    c.strokeStyle=cmd?'#ffdf96':'#bac39277';c.lineWidth=1.5;c.stroke()
    c.fillStyle=cmd?'#ffdf96':'#fff6ce';c.fillText(text,x,y)
    if(cmd)targets.push({x,y,w:w/2,h:27,cmd})
  }
  function pin(q,text,cmd){
    if(!q)return
    c.beginPath();c.arc(q.x,q.y,10,0,Math.PI*2);c.fillStyle='#ffdc91';c.fill()
    c.strokeStyle='#132519';c.lineWidth=4;c.stroke()
    if(cmd)targets.push({...q,w:24,h:24,cmd})
    if(text)label(q.x,q.y-43,text,cmd)
  }
  function draw(now){
    c.setTransform(1.3,0,0,1.3,0,0)
    targets=[]
    const watch=w.pacific
    if(watch?.phase==='voyage'){
      earth(c,-139)
      const a=globePoint(-139,-121.9,36.6),b=globePoint(-139,...layout(watch.id,watch.month).station)
      const t=1-(watch.landAt-w.tick)/(duration*30)
      c.strokeStyle='#ffe89c';c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
      pin({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)})
      label(a.x+30,a.y-32,'Monterey')
      label(b.x-42,b.y+42,habitats[watch.id].name)
      return
    }
    if(!watch&&scene==='globe'){
      pin(earth(c,angle),'Hawaiian Islands ›','islands')
      label(520,713,'Drag to rotate')
      return
    }
    if(!watch&&scene==='islands'){
      const pins=islandGroup(c)
      for(const [id,q] of Object.entries(pins))pin(q,habitats[id].name+' ›',id)
      label(520,708,'Hawaiian Islands · north up')
      return
    }
    const s=watch?.sim||preview.s,a=s.ants.find(a=>a.id===s.player)||s.ants[0]
    if(cache?.s!==s){
      cache={s,place:watch?layout(watch.id,watch.month):preview.place}
      terrain=board(cache)
      if(watch)travel()
    }
    const p=cache.place
    const t=Math.max(0,Math.min(1,(now-flight)/1750)),k=t*t*(3-2*t)
    traveling=t<1
    const whole=p.id==='hilo'?[-2492,2714,.044]:[300,-770,.132]
    const goal=follow&&a?[a.inside?s.home.x:a.x,a.inside?s.home.y:a.y,2.5]:[1450,p.id==='hilo'?1250:1230,.83]
    const scale=whole[2]*(goal[2]/whole[2])**k
    const x0=520+(s.home.x-whole[0])*whole[2]*(1-k)+(s.home.x-goal[0])*goal[2]*k-s.home.x*scale
    const y0=380+(s.home.y-whole[1])*whole[2]*(1-k)+(s.home.y-goal[1])*goal[2]*k-s.home.y*scale
    c.save();c.translate(x0,y0);c.scale(scale,scale)
    if(k<1)island(c,p)
    c.globalAlpha=Math.min(1,Math.max(0,(scale-.22)/.42));c.drawImage(terrain,0,0);c.globalAlpha=1
    for(const key of ['beach','road']){
      if(watch?.phase==='survey'&&key!==watch.route)continue
      c.beginPath()
      for(const q of p[key])c.lineTo(q.x,q.y)
      c.lineJoin='round'
      c.strokeStyle='#12221fbf';c.lineWidth=8/scale;c.stroke()
      if(key==='road')c.setLineDash([14/scale,8/scale])
      c.strokeStyle=key==='road'?'#cbf58d':'#ffd66a';c.lineWidth=4/scale;c.stroke();c.setLineDash([])
    }
    if(s.foods[0].amount)drawFood(c,s.foods[0],s.time)
    for(const ant of s.ants)if(!ant.inside&&!ant.rival)drawAnt(c,ant,s.time,ant,s.lineage?.species)
    c.restore()
    const loc=q=>({x:x0+q.x*scale,y:y0+q.y*scale})
    if(t<1){
      const m=loc(s.home)
      label(m.x,m.y-43,p.name+' · mapped shore')
    }else if(!watch||watch.phase==='rest'&&!follow){
      const beach=loc(p.beach[1]),road=loc(p.road[1])
      label(beach.x,beach.y-43*p.sign,'1 · Strand','beach')
      label(road.x+100,road.y+38*p.sign,'2 · Inland','road')
    }else if(!follow&&a){
      const q=loc(a.inside?s.home:a)
      c.beginPath();c.arc(q.x,q.y,26,0,Math.PI*2);c.strokeStyle='#ffe38b';c.lineWidth=2;c.stroke()
    }
    if(follow&&a?.inside)label(520,255,a.load?'Inside · carrying to the pantry':'At the pantry')
    if(!follow&&t===1){
      const f=loc(p.far),h=loc(s.home)
      label(h.x-66,h.y-59,'Nest')
      label(f.x+61,f.y-62,s.foods[0].amount?'Fruit':'Fall site')
    }
  }
  function point(e){
    const box=canvas.getBoundingClientRect()
    return {x:(e.clientX-box.left)*1040/box.width,y:(e.clientY-box.top)*760/box.height}
  }
  canvas.onpointerdown=e=>{drag={x:point(e).x,angle};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!drag||scene!=='globe'||w.pacific)return
    angle=drag.angle-(point(e).x-drag.x)/4;paint=true
  }
  canvas.onpointerup=e=>{
    const p=point(e),target=targets.find(q=>Math.abs(q.x-p.x)<q.w&&Math.abs(q.y-p.y)<q.h)
    if(drag&&Math.abs(p.x-drag.x)<6&&target)issue(target.cmd)
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  function frame(now){
    if(!root.isConnected)return
    if(api.interrupted())return leave()
    const p=w.pacific
    const state=[scene,p?.phase,p?.first,p?.round,p?.choice,watchPort(w)?.paid,watchPort(w)?.credit].join('/')
    if(last!==state){
      renderPanel();last=state;paint=true
      if(p)save()
    }
    pause.disabled=speed.disabled=!p
    const playing=api.paused()?'Resume':'Pause',rate=api.speed()+'×'
    if(pause.textContent!==playing)pause.textContent=playing
    if(speed.textContent!==rate)speed.textContent=rate
    if(loaded&&(paint||traveling||p&&stamp!==w.tick)){
      if(p){
        const clock=panel.querySelector('.pc-motion')
        if(clock){
          const elapsed=(p.sim?.tick-p.start)/30
          const a=p.sim?.ants.find(a=>a.id===p.sim.player)
          const pace=a&&!a.inside?pacificPace(p.sim.pacific,a):1
          clock.textContent=p.phase==='voyage'?Math.ceil((p.landAt-w.tick)/30)+'s to land':
            p.phase==='lost'?'Colony lost':p.phase==='rest'?'Next fruit in '+Math.ceil(150-elapsed)+'s':
            Math.floor(elapsed)+'s / '+p.limit+'s · '+(p.sim.stats.delivered-p.base)+' of 2'+(pace<1?' · Wet '+Math.round(pace*100)+'%':'')
        }
      }
      draw(now);paint=false;stamp=w.tick
    }
    requestAnimationFrame(frame)
  }
  ready().then(()=>{loaded=true;paint=true;if(!w.pacific&&Object.hasOwn(habitats,chosen))issue(chosen)}).catch(()=>{panel.textContent='Map unavailable. Use Back to continue.'})
  requestAnimationFrame(frame)
}

export default {screen:openPacific}
