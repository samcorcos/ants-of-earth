// Three scales, one selection. Local geography is a fictional field sketch.
// Regional and global outlines are derived from Natural Earth (research/atlas.md).
const cream='#fff4d4', gold='#ffda7f', mint='#b7edaa', red='#ff9676', ink='#0d201a'
const tau=Math.PI*2
const local={home:[116,251],garden:[278,135],house:[320,318],creek:[509,194]}
const regional={creek:[264,181],coast:[246,250],forest:[313,179],desert:[423,308]}
const edges=[['home','garden'],['home','house'],['garden','house'],['garden','creek'],['house','creek'],['creek','coast'],['creek','forest'],['creek','desert']]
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
function tree(c,x,y,r){
  dot(c,x+4,y+5,r*1.12,'#091e1c7e')
  const g=c.createRadialGradient(x-r*.52,y-r*.47,0,x,y,r)
  g.addColorStop(0,'#95ab56');g.addColorStop(.69,'#4c743f');g.addColorStop(1,'#274729')
  dot(c,x,y,r,g)
}
function grounds(c,rand){
  c.fillStyle='#958358'
  c.fillRect(0,0,650,460)
  for(let i=0;i<1300;i++){
    dot(c,rand()*650,rand()*460,rand()*31,rand()>.53?'#fece6e10':'#274f3012')
  }
  const water='M558 -10C448 65 603 103 532 169S463 308 623 473'
  line(c,water,108,'#4b6039')
  line(c,water,82,'#263f2b')
  line(c,water,61,'#799d8c')
  line(c,water,56,'#2b6066')
  line(c,water,45,'#22505b')
  c.setLineDash([26,14,4,7])
  line(c,water,1.4,'#adcfbf70')
  c.setLineDash([])
  const path='M-8 108Q196 164 358 239L476 240Q603 246 664 373'
  line(c,path,31,'#655943')
  line(c,path,27,'#b9ad86')
  line(c,'M454 243L535 251',38,'#633b25')
  c.setLineDash([4,2])
  line(c,'M454 243L535 251',35,'#ae7c4e')
  c.setLineDash([])
  // Clay roof, fence posts and a rose border.
  c.save()
  c.translate(320,318)
  c.rotate(.18)
  c.fillStyle='#402c1f8f';c.fillRect(-69,-31,155,106)
  c.fillStyle='#a46a45';c.fillRect(-76,-51,153,100)
  c.fillStyle='#65432e';c.fillRect(-76,0,153,49)
  for(let i=-75;i<76;i+=6)line(c,'M'+i+' -51v100',1,'#1b110f40')
  line(c,'M-76 0h153',5,'#ce8956')
  c.restore()
  line(c,'M209 403V70H404V182',6,'#54412b')
  c.setLineDash([1,11])
  line(c,'M209 403V70H404V182',7,'#ecd08e')
  c.setLineDash([])
  for(let i=0;i<4;i++){
    for(let j=0;j<11;j++){
      const x=239+j*13,y=89+i*20
      tree(c,x,y,10)
      dot(c,x+rand()*7,y+rand()*7,4,rand()>.5?'#ec947c':'#ce5358')
    }
  }
  for(const [cx,cy,size] of [[49,41,176],[86,226,86],[70,407,119],[379,18,99],[607,171,79],[153,324,50],[464,120,64],[641,308,94],[411,396,77]]){
    for(let i=0;i<190;i++){
      const a=rand()*tau,r=rand()*size
      tree(c,cx+r*Math.cos(a),cy+r*Math.sin(a),rand()*17+3)
    }
  }
  text(c,126,173,'Oak canopy','#fff0bfce',16,'italic','Georgia')
  text(c,556,288,'Ford','#fff0bfce',16,'italic','Georgia')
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
  if(level===0)grounds(c,rand)
  else if(level===1){
    c.fillStyle='#1b434b'
    c.fillRect(0,0,650,460)
    const g=c.createLinearGradient(180,39,436,396)
    g.addColorStop(0,'#527c53');g.addColorStop(.38,'#93a264');g.addColorStop(.8,'#cf9a59');g.addColorStop(1,'#daac72')
    for(let r=38;r>=4;r-=9)line(c,california,r,'#8cb4a518')
    c.fillStyle=g;c.fill(california)
    c.save()
    c.clip(california)
    for(let i=0;i<860;i++){
      const x=rand()*350+140, y=rand()*382+35
      dot(c,x,y,rand()*14,rand()>.5?'#eed77f15':'#12351d12')
    }
    for(let i=0;i<186;i++){
      const y=rand()*245+55,x=286+(y-130)*.54+43*(rand()-.5)
      const r=rand()*7+1
      c.fillStyle='#43503395'
      c.fill(new Path2D('M'+x+' '+y+'l'+r+' -'+r+'l'+r+' '+r+'Z'))
      line(c,'M'+x+' '+y+'l'+r+' -'+r,1.1,'#ecdea18a')
    }
    line(c,rivers,1.3,'#225a67')
    c.restore()
    line(c,california,1.15,'#fdeeafbb')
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
    for(let i=1;i<=11;i++){
      c.beginPath();c.ellipse(310,236,178*Math.sin(i*tau/24),178,0,0,tau)
      c.lineWidth=.55;c.strokeStyle='#d2f6f218';c.stroke()
      const y=236+178*Math.cos(i*tau/24),dx=178*Math.sin(i*tau/24)
      line(c,'M'+(310-dx)+' '+y+'h'+2*dx,.7,'#d2f6f229')
    }
    const dusk=c.createRadialGradient(249,159,60,310,236,181)
    dusk.addColorStop(0,'#10213100');dusk.addColorStop(.84,'#06152973');dusk.addColorStop(1,'#081a2cce')
    dot(c,310,236,178,dusk,'#a7e2e476',1.3)
  }
  for(let i=0;i<64000;i++)dot(c,rand()*650,rand()*460,rand()*.74,rand()>.5?'#ffffce18':'#2015011c')
  const frame=c.createRadialGradient(325,232,134,325,232,401)
  frame.addColorStop(0,'#06181f00');frame.addColorStop(1,'#071817d1')
  c.fillStyle=frame;c.fillRect(0,0,650,460)
  art[level]=b
  return b
}

function draw(ui){
  const {canvas,level,world,selected,onSelect}=ui
  const c=canvas.getContext('2d')
  if(canvas.width!==1300||canvas.height!==920){canvas.width=1300;canvas.height=920}
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(backdrop(level),0,0)
  c.scale(2,2)
  const targets=ui.targets=[]
  function action(x,y,w,h,click,hint){
    targets.push({x,y,w,h,click,hint})
  }
  const zoom=step=>()=>{ui.level=step;draw(ui)}
  const names=['Fair Oaks','California','Earth']
  const sites=level===0?local:regional
  const node=id=>world.nodes.find(n=>n.id===id)
  const tint=n=>n?.owner==='us'?mint:n?.owner==='red'?red:cream
  const region=id=>level===1&&local[id]?'creek':id
  if(level!==2){
    for(const [from,to] of edges){
      if(!sites[from]||!sites[to])continue
      const [x,y]=sites[from], [u,v]=sites[to]
      const path='M'+x+' '+y+'L'+u+' '+v
      const bright=region(selected)===from||region(selected)===to
      line(c,path,5,'#11221796')
      c.setLineDash([6,6])
      line(c,path,bright?2.5:1.6,bright?gold:'#fff7cfb0')
      c.setLineDash([])
    }
    for(const t of world.trips||[]){
      const path=t.route||[t.from,t.to]
      const progress=Math.max(0,Math.min(t.progress,1))*(path.length-1)
      const leg=Math.min(path.length-2,Math.floor(progress)),p=progress-leg
      const a=sites[region(path[leg])],b=sites[region(path[leg+1])]
      if(!a||!b||a===b||!Number.isFinite(p))continue
      const x=a[0]+(b[0]-a[0])*p,y=a[1]+(b[1]-a[1])*p
      c.save();c.translate(x,y);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
      dot(c,0,0,10,ink,gold,1.5)
      c.fillStyle=gold;c.fill(new Path2D('M-5 -6L7 0L-5 6L-2 0Z'))
      c.restore()
    }
    for(const [id,[x,y]] of Object.entries(sites)){
      const n=node(id)
      if(!n)continue
      const hub=level===1&&id==='creek'
      const chosen=region(selected)===id
      const active=region(world.active)===id
      const color=tint(n)
      const label=hub?'Fair Oaks':n.name
      const select=hub?zoom(0):()=>onSelect(id)
      const title=hub?'Zoom to the neighborhood':n.name
      const w=Math.max(110,label.length*8.3+30)
      const [cx,cy]=level===0?[x,y+41]:({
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
    }
    if(level===0){
      plate(c,460,31,175,32,ink+'df',gold)
      text(c,547,48,'Beyond the creek',gold,15)
      action(547,47,175,36,zoom(1),'View regional sites')
    }
  }else{
    dot(c,237,125,17,'#ffd56438',gold,1.2)
    dot(c,237,125,6,gold,ink,2)
    line(c,'M231 120L202 91H169',1.5,gold)
    plate(c,34,74,150,34,ink,gold)
    text(c,109,92,'California',gold,16)
    action(109,91,160,44,zoom(1),'Zoom to California')
    action(310,236,356,356,zoom(1),'Zoom to California')
  }

  plate(c,15,14,level===0?192:165,28,ink+'d8')
  text(c,level===0?111:97,29,['Fair Oaks · field sketch','Regional routes','The Americas'][level],cream,16,'normal','Georgia')
  plate(c,146,406,358,42,ink+'ea','#fff4bf4a')
  names.forEach((name,i)=>{
    const x=210+115*i
    if(level===i)plate(c,x-56,411,112,32,gold)
    text(c,x,428,name,i===level?ink:cream,15)
    action(x,427,114,42,zoom(i),name)
  })
  canvas.setAttribute('aria-label',names[level]+' atlas. Use plus or minus to zoom, arrows to select sites, Enter to confirm.')
}

export function drawEarth(canvas,world,selectedId,onSelect){
  let ui=cache.get(canvas)
  if(!ui){
    ui={canvas,level:local[selectedId]?0:1}
    cache.set(canvas,ui)
    canvas.classList.add('earth-atlas')
    canvas.tabIndex=0
    const target=e=>{
      const r=canvas.getBoundingClientRect()
      const x=(e.clientX-r.left)*650/r.width, y=(e.clientY-r.top)*460/r.height
      return ui.targets.find(t=>Math.abs(t.x-x)<=t.w/2&&Math.abs(t.y-y)<=t.h/2)
    }
    canvas.onmousemove=e=>{
      const t=target(e)
      canvas.style.cursor=t?'pointer':'default'
      canvas.title=t?.hint||'Scroll to zoom'
    }
    canvas.onclick=e=>target(e)?.click()
    const change=delta=>{
      ui.level=Math.min(2,Math.max(0,ui.level+delta))
      draw(ui)
    }
    canvas.onwheel=e=>{
      if(e.ctrlKey||!e.deltaY)return
      const dir=Math.sign(e.deltaY)
      if((ui.level===0&&dir<0)||(ui.level===2&&dir>0))return
      e.preventDefault()
      if(e.timeStamp-(ui.lastZoom??-500)>340){change(dir);ui.lastZoom=e.timeStamp}
    }
    canvas.onkeydown=e=>{
      if(e.key==='+'||e.key==='=')change(-1)
      else if(e.key==='-')change(1)
      else if(e.key==='Enter')ui.onSelect(ui.selected)
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){
        const ns=ui.world.nodes
        const i=ns.findIndex(n=>n.id===ui.selected)
        ui.selected=ns[(i+(e.key==='ArrowLeft'?-1:1)+ns.length)%ns.length].id
        ui.level=local[ui.selected]?0:1
        draw(ui)
      }else return
      e.preventDefault()
      e.stopPropagation()
    }
  }else if(ui.selected!==selectedId)ui.level=local[selectedId]?0:1
  Object.assign(ui,{world,selected:selectedId,onSelect})
  draw(ui)
}

// Natural Earth public domain paths. Coordinates projected, simplified,
// and rounded offline. See research/atlas.md for original layers.
function geography(){
const americas=new Path2D('M157,175 158,177 157,178 157,176ZM240,99 244,99 245,103 242,102ZM238,95 239,92 241,92ZM226,86 224,87 222,87 223,86ZM246,70 233,76 236,74 238,73 237,74 235,75 240,72ZM285,66 295,66 296,68 298,69 296,70 282,70 287,68 282,68ZM282,65 288,65 284,66 281,67 278,68 277,67ZM298,63 291,65 293,64 289,64ZM287,63 291,62 293,62 291,63ZM353,395 338,401 338,404 334,407 319,409 320,410 317,411 321,413 336,411 368,404 344,411 321,414 310,414 305,414 294,413 291,413 298,413 285,412 287,412 284,411 279,411 272,409 276,410 273,408 276,407 302,408 297,406 329,406 331,405 337,400 345,397ZM313,72 315,69 320,70 320,72 315,73 314,75 304,80 303,84 305,84 306,87 324,90 325,93 330,97 331,95 328,91 333,88 328,84 330,82 327,78 333,78 340,80 342,83 346,85 348,81 357,88 366,91 372,95 367,99 356,99 349,106 356,101 359,101 361,102 360,104 363,107 366,109 369,108 370,106 372,108 364,113 361,111 364,109 359,110 354,113 353,116 356,118 348,119 352,119 347,120 346,124 344,123 346,125 344,128 343,124 343,126 342,126 343,127 346,133 333,143 337,156 337,160 335,160 333,158 329,149 326,147 323,148 320,146 312,146 311,147 312,149 310,149 300,148 290,153 287,168 293,179 297,181 306,178 308,177 309,172 319,171 319,173 316,180 315,180 315,185 313,187 325,187 330,189 330,192 329,202 334,208 336,209 342,206 350,209 353,207 354,203 355,202 360,201 364,198 366,199 364,201 365,208 367,206 366,202 369,201 370,198 375,203 381,203 384,205 386,203 392,203 390,204 391,205 396,207 396,209 401,211 406,217 414,218 421,223 423,230 424,231 423,235 428,237 428,240 430,238 436,241 437,244 439,243 446,245 455,253 454,264 445,276 441,291 435,302 432,305 426,307 419,311 413,321 397,337 391,338 387,335 389,342 385,346 374,348 373,352 366,353 366,355 368,355 369,356 364,359 362,362 358,363 357,365 360,367 358,369 350,374 350,377 348,377 345,378 344,380 338,377 339,370 343,366 340,365 344,360 347,361 349,356 348,355 346,358 345,358 350,349 350,344 358,331 367,296 367,292 364,289 352,281 343,262 341,258 337,255 338,254 336,251 342,244 341,243 340,244 338,243 338,239 341,234 344,232 346,228 350,224 348,223 348,215 346,213 346,210 342,208 339,211 341,213 338,214 337,212 330,210 325,205 325,206 323,205 323,202 317,196 318,195 306,193 296,186 290,188 271,180 265,175 266,171 265,169 251,150 250,144 247,142 246,147 251,156 253,163 256,165 254,167 249,162 249,158 243,153 246,151 243,148 242,139 240,136 235,135 233,124 233,121 242,103 245,104 245,106 246,103 247,102 244,99 242,98 243,95 242,94 243,89 245,85 242,85 241,83 237,80 230,83 235,80 210,91 225,84 222,84 228,80 238,75 236,75 238,74 258,67 257,68 264,70 273,68 274,69 276,69 275,69 278,69 283,71 281,71 288,72 292,70 297,71 301,70 303,71 303,72 305,70 303,69 305,67ZM337,166 355,175 346,176 347,174 344,173 342,170 332,168 333,167 324,170 329,166ZM345,164 343,162 343,160 344,160ZM346,158 345,156 344,155 346,156ZM340,156 343,156 344,156 341,157ZM315,74 324,76 314,77ZM301,69 304,70 299,69ZM303,67 301,67 298,66 304,65ZM305,65 310,65 305,67ZM295,65 297,65 296,66ZM318,65 320,65 322,66 320,66ZM306,64 307,64 305,64ZM305,63 318,64 310,64ZM303,64 301,63 304,63ZM301,62 304,61 304,62ZM309,62 306,61 312,61ZM332,411 327,412 336,410ZM331,405 324,405 332,402ZM347,383 343,382 338,378 344,380 349,377 350,380 353,381ZM363,377 368,375 369,375ZM395,205 392,205 393,203 395,202ZM348,180 350,181 348,182 344,180ZM379,180 379,181 376,181 375,180ZM370,177 372,179 371,180 366,180 364,182 361,180 355,180 361,179 358,175ZM487,220 486,222 474,191 473,181 468,170 463,149 454,131 467,151 476,173 483,196 487,221ZM447,122 453,132 437,113 439,114 425,100 438,113ZM363,106 364,107 368,107 366,108ZM379,101 383,107 380,104 379,106 377,104 371,105 371,97 373,97 373,100ZM365,101 362,101 359,100 363,100ZM411,90 416,94 419,96 413,92ZM413,91 419,95 423,98 424,100 415,92 402,84ZM385,77 381,75 376,73 379,73ZM327,71 326,72 325,71ZM321,66 343,72 343,75 337,73 345,78 338,76 344,79 330,75 326,76 326,74 330,74 330,72 322,69 311,68 310,66 314,65 314,66 317,65 319,67ZM326,59 348,63 366,69 368,73 367,74 374,82 366,80 351,72 349,69 344,68 347,68 333,64 320,62 323,61 321,61 322,60 328,60ZM321,60 317,61 319,62 317,63 310,63 313,62 311,62 313,61 312,61 314,60 309,60Z')
const california=new Path2D('M457,315 457,318 459,323 463,330 464,334 471,340 471,341 463,350 460,355 460,366 457,371 454,373 454,382 456,386 461,389 461,392 460,397 458,398 450,399 384,406 384,401 383,400 381,401 380,391 379,385 374,378 356,362 351,361 350,362 347,361 347,357 344,351 335,351 326,348 323,346 322,342 312,336 309,337 299,334 287,334 282,330 283,322 282,317 282,312 282,310 276,307 275,305 276,302 275,299 271,297 268,293 264,290 262,286 259,283 253,272 246,266 245,257 249,251 248,247 246,244 238,242 231,234 231,228 228,221 228,213 230,212 232,212 232,217 234,220 238,223 241,224 232,206 234,204 240,203 251,203 253,202 257,202 254,201 246,202 242,200 238,202 231,199 229,201 229,211 228,211 216,203 214,205 214,196 217,200 216,197 212,193 210,188 205,185 193,171 193,164 190,154 191,149 190,139 182,127 175,122 174,117 174,113 177,104 178,105 179,103 178,102 181,95 181,88 183,80 181,71 180,68 178,65 179,61 178,57 301,57 301,168 355,216 398,256ZM304,349 310,351 313,350 314,351 314,352 306,353 304,352 303,349ZM292,351 290,351 288,351 290,349ZM300,355 296,355 294,351 299,351 301,353ZM349,374 350,377 346,377 345,373 343,373 342,371ZM317,381 314,380 313,378 316,378ZM349,395 345,394 342,388 343,387Z')
const rivers=new Path2D('M464,333 464,334 465,335M468,337 471,339M457,315 457,319 458,320M459,323 459,324M463,329 464,331M470,342 470,343M466,346 463,348 463,350M462,351 460,353 460,355M460,356 460,359M460,363 459,367M459,368 457,371M454,373 454,374M454,376 454,377M455,383 455,385 455,387 459,387M461,395 460,396 460,397M457,398 455,398 454,399M231,100 232,103 231,104M231,85 232,82 235,84 236,85 233,91 231,93 231,95 232,97 231,100M231,104 230,105 230,108 232,109 233,112 236,114 238,115 238,118 237,119 239,119 237,121 238,122 237,124 239,125 241,132 240,134 242,135 242,138 245,141 244,143 242,155 243,159 244,160 245,160 245,163 248,166 249,168 248,169 249,171 249,172 251,173 252,176 254,176M254,176 255,176 254,179 255,180M255,180 256,182 258,182 257,185 256,186 258,188 257,188 257,191 256,192 255,193 257,196 256,196 255,199 253,198 252,199M310,241 312,239M266,217 265,216 265,215 264,215 263,206 261,204 259,204M337,238 335,234 332,232 331,229 327,228 324,224 321,228 319,235 317,235 316,236 314,236 314,238 312,239M310,241 306,246 303,248 299,248 293,250 292,249 291,249 288,246 288,244 285,238 282,236 280,236 279,235 279,234 278,233 277,231 274,229 273,226 266,217M263,145 258,147M263,145 264,144 263,143 265,141 266,140 268,138 271,138 273,136 280,135 284,140 286,138 288,137 290,137 291,138 293,138 294,138 296,137M254,176 254,173 254,172 255,170 255,167 254,165 255,162 253,153 254,153 254,151 256,148 258,147')
return {americas,california,rivers}
}
