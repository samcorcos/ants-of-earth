// A shallow depth-of-field pass for nature watching. The scene is sampled once
// at reduced resolution, then feathered away around the animal. Skip per-pixel
// readback and full-resolution CSS blur, including on high-DPI displays.
let lens
export function drawMacro(ctx,s,w,h,focus) {
  if(!w || !h)return
  if(!lens)lens=document.createElement('canvas').getContext('2d')
  const layer=lens.canvas
  const width=Math.ceil(w/5),height=Math.ceil(h/5)
  if(layer.width!==width||layer.height!==height){
    layer.width=width
    layer.height=height
  }
  const time=s.time
  // Gentle changes in the field of focus as if the camera were handheld.
  const radius=Math.max(190,Math.min(w,h)*(.81+.035*Math.sin(time*.63)))
  const x=focus?.x??w/2, y=focus?.y??h/2
  lens.save()
  lens.scale(width/w,height/h)
  lens.imageSmoothingQuality='low'
  lens.drawImage(ctx.canvas,0,0,w,h)
  lens.globalCompositeOperation='destination-in'
  const aperture=lens.createRadialGradient(x,y,0,x,y,radius)
  aperture.addColorStop(.2,'#0000')
  aperture.addColorStop(.35,'#0001')
  aperture.addColorStop(.67,'#0009')
  aperture.addColorStop(1,'#000e')
  lens.fillStyle=aperture
  lens.fillRect(0,0,w,h)
  lens.globalCompositeOperation='source-over'
  const sun=lens.createRadialGradient(x-.11*radius,y-.12*radius,0,x,y,1.2*radius)
  sun.addColorStop(0,'#fff4af09')
  sun.addColorStop(.36,'#fff4af00')
  sun.addColorStop(.95,'#091f162a')
  lens.fillStyle=sun
  lens.fillRect(0,0,w,h)
  lens.restore()
  ctx.save()
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='low'
  ctx.drawImage(layer,0,0,w,h)
  ctx.restore()
}
