// Render only this game's own canvases and controls. The browser's chrome,
// other tabs, desktop and system audio are outside the recording.
const allowed='header,#goal,#trip,#birth,#routeTitle,#routeTools,#toast,#pauseLabel,#status,#dock,#radar,#opening,#distress,#shade,#documentary,#welcome,#frontier,#pacific,#frontierAlarm'
function controls(width,height){
  const layer=document.createElement('body')
  layer.className=document.body.className
  const styles=document.querySelector('head style').cloneNode(true)
  styles.textContent+='body{background:transparent!important} *{transition:none!important;animation:none!important}'
  layer.append(styles)
  const modal=document.querySelector('dialog[open]:is(#frontier,#pacific)')
  for(const el of modal?[modal]:document.body.children){
    if(!el.matches(allowed)||el.hidden||!el.getClientRects().length)continue
    const copy=el.cloneNode(true)
    layer.append(copy)
    const originals=el.querySelectorAll('canvas')
    copy.querySelectorAll('canvas').forEach((canvas,i)=>{
      const src=originals[i]
      if(!src.clientWidth||!src.clientHeight)return
      try{
        const image=document.createElement('img')
        image.src=src.toDataURL('image/webp',.74)
        image.id=src.id
        image.className=src.className
        image.style.cssText=src.style.cssText
        image.style.width=src.clientWidth+'px'
        image.style.height=src.clientHeight+'px'
        canvas.replaceWith(image)
      }catch{ /* Keep the rest of the view. */ }
    })
    // A cloned scroll container starts at the top. Preserve what was
    // actually visible in long panels, including the Atlas and worker list.
    const scrollers=[el,...el.querySelectorAll('section,div,main,aside,nav,ul')]
    const twins=[copy,...copy.querySelectorAll('section,div,main,aside,nav,ul')]
    for(let i=0;i<scrollers.length;i++){
      const top=scrollers[i].scrollTop
      if(!top)continue
      const target=twins[i]
      const contents=document.createElement('div')
      contents.style.transform='translateY(-'+top+'px)'
      contents.append(...target.childNodes)
      target.append(contents)
    }
  }
  layer.querySelectorAll('[hidden],#voiceChip,script,iframe,object,embed,link,input,textarea,[contenteditable]').forEach(el=>el.remove())
  const markup=new XMLSerializer().serializeToString(layer)
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>'
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}

// Rasterize controls at a lower cadence than the moving ants. Copy WebGL
// after the game draws, before the browser releases the back buffer.
export function gamePicture(){
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1440/innerWidth,900/innerHeight)
  canvas.width=2*Math.round(innerWidth*scale/2)
  canvas.height=2*Math.round(innerHeight*scale/2)
  const ctx=canvas.getContext('2d',{alpha:false})
  const game=document.getElementById('game'),macro=document.getElementById('field3d')
  let ui,loading=false,refresh=0,next=0,disabled=false,closed=false,pointer,pressed=-Infinity
  const dirty=()=>{refresh=0}
  function cursor(e){
    pointer={x:e.clientX,y:e.clientY}
    if(e.type==='pointerdown'){pressed=performance.now();dirty()}
  }
  function paint(time){
    if(closed||time<next)return
    next=time+160
    const width=innerWidth,height=innerHeight
    const ratio=Math.min(canvas.width/width,canvas.height/height)
    if(!disabled&&!loading&&time>=refresh){
      loading=true
      refresh=time+650
      const image=new Image()
      try{
        image.src=controls(width,height)
        image.decode().then(()=>{
          // Safari and older engines may reject HTML in SVG or taint the
          // destination. Probe offscreen before touching the live stream.
          const probe=document.createElement('canvas').getContext('2d')
          probe.drawImage(image,0,0)
          probe.getImageData(0,0,1,1)
          ui=image
        }).catch(()=>{disabled=true;ui=null}).finally(()=>{loading=false})
      }catch{disabled=true;loading=false}
    }
    ctx.fillStyle='#101712'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.save()
    ctx.translate((canvas.width-width*ratio)/2,(canvas.height-height*ratio)/2)
    ctx.scale(ratio,ratio)
    try{
      ctx.drawImage(macro.hidden?game:macro,0,0,width,height)
      if(ui)ctx.drawImage(ui,0,0,width,height)
      if(disabled){
        const panel=document.getElementById('panel')
        const caption=(panel?.innerText||document.getElementById('goal').innerText).replace(/\s+/g,' ').slice(0,150)
        ctx.fillStyle='#101712e8'
        ctx.fillRect(0,0,width,42)
        ctx.font='16px sans-serif'
        ctx.fillStyle='#fff5dd'
        ctx.fillText(caption,12,26,width-24)
      }
      if(pointer){
        ctx.beginPath()
        ctx.arc(pointer.x,pointer.y,time-pressed<500?14:5,0,Math.PI*2)
        ctx.strokeStyle='#161d1b';ctx.lineWidth=5;ctx.stroke()
        ctx.strokeStyle='#ffdc83';ctx.lineWidth=2.5;ctx.stroke()
      }
    }finally{ctx.restore()}
  }
  paint(performance.now())
  const track=canvas.captureStream(7).getVideoTracks()[0]
  if(!track)throw Error('Game video unavailable')
  const listeners={pointerdown:cursor,pointermove:cursor,scroll:dirty,keydown:dirty,resize:dirty}
  for(const [event,fn] of Object.entries(listeners))window.addEventListener(event,fn,true)
  return {track,paint,close(){
    closed=true
    track.stop()
    for(const [event,fn] of Object.entries(listeners))window.removeEventListener(event,fn,true)
  }}
}
