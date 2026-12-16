// A full soil raster takes about 27 MiB. Keep the last two so a visit to
// a daughter and back doesn't redraw every pebble. Live ants, excavations,
// weather and discoveries never belong in these bitmaps.
const outlines=new WeakMap()
export function groundKey(s){
  // Terrain creation and site preparation replace whole obstacle arrays.
  // Use their geometry so a reloaded copy can reuse its original ground.
  let layout=outlines.get(s.obstacles)
  if(layout==null){
    layout=s.obstacles.map(o=>o.x+','+o.y+','+o.r).join('|')
    outlines.set(s.obstacles,layout)
  }
  const layer=s.mode==='park'?'park'+s.seed:s.mode==='natoma'?'natoma':'soil'
  return [s.groundSeed??s.seed,layer,s.home.x,s.home.y,!!s.relocated,layout].join('/')
}

export function recentGround(paint,discard){
  let key,canvas,prior,previous
  return s=>{
    const next=groundKey(s)
    if(next!==key){
      if(next!==prior&&previous)discard?.(previous)
      const image=next===prior?previous:paint(s)
      prior=key
      previous=canvas
      key=next
      canvas=image
    }
    return canvas
  }
}
