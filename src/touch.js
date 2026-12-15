// The yard normally issues orders immediately on mouse-down. On a touchscreen
// wait until lift-off to distinguish taps from panning or zoom gestures. Reuse
// the ordinary hit test so food, ants and tunnels still have identical rules.
export function attachTouch(canvas,move){
  const tap=canvas.onpointerdown
  const points=new Map()
  let moved=false,start
  const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const point=e=>({x:e.clientX,y:e.clientY})
  canvas.onpointerdown=e=>{
    if(e.pointerType!=='touch')return tap(e)
    if(!points.size){
      moved=false
      start=point(e)
    }else moved=true
    points.set(e.pointerId,point(e))
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.addEventListener('pointermove',e=>{
    const prev=points.get(e.pointerId)
    if(!prev)return
    const next=point(e)
    const other=Array.from(points.values()).find(p=>p!==prev)
    points.set(e.pointerId,next)
    if(!moved&&span(next,start)<9)return
    const from=moved?prev:start
    moved=true
    const factor=other?Math.max(30,span(next,other))/Math.max(30,span(from,other)):1
    const scale=other?.5:1
    move((next.x-from.x)*scale,(next.y-from.y)*scale,factor)
  })
  function lift(e){
    if(!points.delete(e.pointerId))return
    if(e.type==='pointerup'&&!moved&&span(start,point(e))<9)tap(e)
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,lift)
}
